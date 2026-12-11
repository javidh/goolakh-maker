// Places (D-010, D-011, contract/PLAN.md "Places and free style", ui/places.md): availability, fits, slot
// resolution, substitute prescription, fit line. Pure, against contract/fixtures/plan.places.json.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import * as P from "../../app/js/places.js";
import { exerciseById } from "../../app/js/plan.js";
import { loadJSON, ROOT, fixture } from "./helpers.mjs";

const plan = () => loadJSON("contract/fixtures/plan.places.json");
const ALL = ["dumbbells", "kettlebells", "barbell", "squat-rack", "bench", "adjustable-bench", "leg-press"];
const place = (ticked, extra = {}) => ({ id: "p", name: "Home", ticked, seen: ALL.slice(), overrides: {}, ...extra });
const full = () => ({ id: "full", name: "Full gym", ticked: null, seen: null, overrides: {} });
const none = () => place([]);

test("available: ticked + implies + alwaysPresent + never-seen ids; ticked null = every item", () => {
  const p = plan();
  assert.deepEqual([...P.available(p, full())].sort(), ALL.slice().sort());
  assert.deepEqual([...P.available(p, none())], []);
  assert.deepEqual([...P.available(p, place(["adjustable-bench"]))].sort(), ["adjustable-bench", "bench"]);
  const unseen = place([], { seen: ALL.filter((x) => x !== "leg-press") });
  assert.deepEqual([...P.available(p, unseen)], ["leg-press"], "an item the place never saw counts as available");
  p.equipmentItems.find((i) => i.id === "bench").alwaysPresent = true;
  assert.ok(P.available(p, none()).has("bench"), "alwaysPresent");
});

test("fits / missing: all-of, any-of inner arrays, bodyweight fits everywhere", () => {
  const p = plan();
  const ex = (id) => exerciseById(p, id);
  const kb = P.available(p, place(["kettlebells"]));
  assert.equal(P.fits(ex("goblet-squat"), kb), true, "any-of: kettlebells is enough");
  const nothing = P.available(p, none());
  assert.equal(P.fits(ex("goblet-squat"), nothing), false);
  assert.deepEqual(P.missing(ex("goblet-squat"), nothing), ["dumbbells"], "an unmet any-of shows its first item");
  assert.deepEqual(P.missing(ex("barbell-bench-press"), P.available(p, place(["barbell"]))), ["bench", "squat-rack"]);
  assert.equal(P.fits(ex("barbell-bench-press"), P.available(p, place(["barbell", "squat-rack", "adjustable-bench"]))), true, "implies");
  assert.equal(P.fits(ex("push-up"), nothing), true);
  assert.equal(P.fits({ id: "old" }, nothing), true, "a minor-0 exercise (no needs) fits");
});

test("resolveSlot: planned if it fits, else first fitting alternative, no chaining", () => {
  const p = plan();
  assert.deepEqual(P.resolveSlot(p, full(), "goblet-squat"), { plannedId: "goblet-squat", exerciseId: "goblet-squat", how: "planned", missing: [], fits: true });
  const r = P.resolveSlot(p, none(), "goblet-squat");
  assert.equal(r.exerciseId, "split-squat", "leg-press (2nd) doesn't fit, split-squat does");
  assert.equal(r.how, "place");
  assert.deepEqual(r.missing, ["dumbbells"]);
  assert.equal(P.resolveSlot(p, none(), "barbell-bench-press").exerciseId, "push-up");
  assert.equal(P.resolveSlot(p, none(), "plank").how, "planned");
  const lp = place([], { seen: ALL.filter((x) => x !== "leg-press") });
  assert.equal(P.resolveSlot(p, lp, "goblet-squat").exerciseId, "leg-press");
  // no chaining: an alternative's own alternatives are never searched
  const q = plan();
  exerciseById(q, "barbell-bench-press").alternatives = ["leg-press", "ghost"]; // leg-press's own list ends in a bodyweight move
  const nf = P.resolveSlot(q, none(), "barbell-bench-press");
  assert.equal(nf.how, "nofit");
  assert.equal(nf.exerciseId, "barbell-bench-press");
  assert.deepEqual(nf.missing, ["barbell", "bench", "squat-rack"]);
});

test("resolveSlot: the place's override wins, even when it doesn't fit", () => {
  const p = plan();
  const o = P.resolveSlot(p, place([], { overrides: { "goblet-squat": "leg-press" } }), "goblet-squat");
  assert.equal(o.exerciseId, "leg-press");
  assert.equal(o.how, "override");
  assert.equal(o.fits, false);
  const f = P.resolveSlot(p, { ...full(), overrides: { "barbell-bench-press": "incline-push-up" } }, "barbell-bench-press");
  assert.equal(f.how, "override");
  assert.equal(f.fits, true);
  assert.equal(P.resolveSlot(p, { ...full(), overrides: { "goblet-squat": "ghost" } }, "goblet-squat").how, "planned", "unknown override ignored");
});

test("a place with nothing ticked resolves every slot to a bodyweight exercise (fixture)", () => {
  const p = plan();
  for (const w of p.workouts) for (const x of w.exercises) {
    const r = P.resolveSlot(p, none(), x.exerciseId);
    assert.notEqual(r.how, "nofit", x.exerciseId);
    assert.deepEqual(exerciseById(p, r.exerciseId).needs, [], `${x.exerciseId} -> ${r.exerciseId}`);
  }
});

test("a place with nothing ticked resolves every slot of the real plan to a bodyweight exercise", { skip: !existsSync(join(ROOT, "plan/plan.json")) }, () => {
  const p = loadJSON("plan/plan.json");
  const empty = { id: "x", name: "No equipment", ticked: [], seen: p.equipmentItems.map((i) => i.id), overrides: {} };
  let n = 0;
  for (const w of p.workouts) for (const x of w.exercises) {
    const r = P.resolveSlot(p, empty, x.exerciseId);
    assert.notEqual(r.how, "nofit", x.exerciseId);
    assert.deepEqual(exerciseById(p, r.exerciseId).needs, [], `${w.id} ${x.exerciseId} -> ${r.exerciseId}`);
    n++;
  }
  assert.ok(n > 10);
  const fullGym = { id: "f", name: "Full gym", ticked: null, seen: null, overrides: {} };
  for (const w of p.workouts) for (const x of w.exercises) assert.equal(P.resolveSlot(p, fullGym, x.exerciseId).how, "planned", "Full gym changes nothing");
});

test("prescription of a substitute: sets/rest from the slot; type/reps/perSide from the slot only if they match", () => {
  const p = plan();
  const slot = p.workouts[0].exercises[0]; // goblet 3 x 8-12, rest 90, reps
  assert.deepEqual(P.prescription(slot, exerciseById(p, "split-squat")), { exerciseId: "split-squat", sets: 3, type: "reps", reps: [8, 12], restSeconds: 90, perSide: true, start: "Bodyweight" });
  const bench = p.workouts[0].exercises[1]; // 3 x 6-8, rest 150
  assert.deepEqual(P.prescription(bench, exerciseById(p, "push-up")), { exerciseId: "push-up", sets: 3, type: "reps", reps: [6, 8], restSeconds: 150, perSide: false, start: "Bodyweight" });
  const plankSlot = p.workouts[0].exercises[2]; // time
  const dead = P.prescription(plankSlot, exerciseById(p, "dead-bug"));
  assert.deepEqual([dead.type, dead.reps, dead.perSide, dead.sets, dead.restSeconds], ["reps", [6, 10], true, 2, 60]);
  assert.equal(P.prescription(slot, { id: "old" }), null, "no defaults (minor 0): keep the slot");
});

test("resolveWorkout: rows with rx for substitutes; swapCount counts rows not as planned", () => {
  const p = plan();
  const rows = P.resolveWorkout(p, none(), p.workouts[0]);
  assert.deepEqual(rows.map((r) => [r.exerciseId, r.how]), [["split-squat", "place"], ["push-up", "place"], ["plank", "planned"]]);
  assert.equal(rows[0].rx.perSide, true);
  assert.equal(rows[2].rx, null);
  assert.equal(P.swapCount(rows), 2);
  assert.equal(P.swapCount(P.resolveWorkout(p, full(), p.workouts[0])), 0);
});

test("fitSummary: distinct exercises of the current phase's workouts", () => {
  const p = plan();
  assert.deepEqual(P.fitSummary(p, none(), ["A"]), { total: 3, planned: 1, swapped: 2, noFit: 0 });
  assert.deepEqual(P.fitSummary(p, full(), ["A", "A"]), { total: 3, planned: 3, swapped: 0, noFit: 0 });
});

test("unseen items and equipment icons for a place row", () => {
  const p = plan();
  assert.deepEqual(P.unseen(p, place([], { seen: ALL.filter((x) => x !== "leg-press") })), ["leg-press"]);
  assert.deepEqual(P.unseen(p, full()), []);
  assert.deepEqual(P.placeIcons(p, place(["dumbbells", "barbell", "squat-rack"])), ["dumbbell", "barbell"], "distinct icons");
  assert.deepEqual(P.placeIcons(p, none()), [], "nothing ticked");
  assert.equal(P.tickedIds(p, full()).length, ALL.length);
  assert.equal(P.isAll(p, full()), true);
  assert.equal(P.isAll(p, place(ALL.slice())), true);
  assert.equal(P.isAll(p, none()), false);
});

test("newPlace, validName, presetName", () => {
  const pl = P.newPlace({ name: "  Home ", ticked: ["bench"], seen: ALL, now: Date.parse("2026-12-09T10:00:00Z"), id: "h" });
  assert.equal(pl.name, "Home");
  assert.deepEqual(pl.overrides, {});
  assert.equal(pl.createdAt, "2026-12-09T10:00:00.000Z");
  const places = [pl, { id: "f", name: "Full gym" }];
  assert.equal(P.nameProblem(places, "home", null), "duplicate");
  assert.equal(P.nameProblem(places, "home", "h"), null, "own name is fine");
  assert.equal(P.nameProblem(places, "   ", null), "empty");
  assert.equal(P.nameProblem(places, "x".repeat(25), null), "long");
  assert.equal(P.presetName(places, "No equipment"), "No equipment");
  assert.equal(P.presetName([...places, { id: "n", name: "No equipment" }], "No equipment"), "No equipment 2");
});

test("minor-0 plan: nothing to tick, everything fits, nothing swaps", () => {
  const p = fixture();
  assert.equal(P.resolveSlot(p, { id: "x", name: "x", ticked: [], seen: [], overrides: {} }, "goblet-squat").how, "planned");
});
