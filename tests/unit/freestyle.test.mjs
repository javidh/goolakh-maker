// Free style (D-010, D-011; contract/PLAN.md "Suggested muscle group", "Exercise list for a group", search;
// ui/free-style.md). Pure, against contract/fixtures/plan.places.json.
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "../../app/js/freestyle.js";
import { exerciseById } from "../../app/js/plan.js";
import { loadJSON } from "./helpers.mjs";

const plan = () => loadJSON("contract/fixtures/plan.places.json");
const ALL = ["dumbbells", "kettlebells", "barbell", "squat-rack", "bench", "adjustable-bench", "leg-press"];
const full = { id: "f", name: "Full gym", ticked: null, seen: null, overrides: {} };
const none = { id: "n", name: "No equipment", ticked: [], seen: ALL, overrides: {} };
const NOW = Date.parse("2026-12-09T12:00:00Z");
const H = 3600000;

/** A completed session ending `hoursAgo` before NOW: [[exerciseId, sets]], kind plan unless given. */
function sess(id, hoursAgo, list, kind = "plan") {
  const end = new Date(NOW - hoursAgo * H).toISOString();
  return {
    id, kind, workoutId: kind === "free" ? null : "A", startedAt: new Date(NOW - hoursAgo * H - 45 * 60000).toISOString(), endedAt: end, note: "",
    entries: list.map(([ex, n], slot) => ({ slot, plannedId: ex, exerciseId: ex, status: "done", extra: 0, note: "",
      sets: Array.from({ length: n }, () => ({ weight: 10, reps: 10, seconds: null, loggedAt: end })) })),
  };
}

test("suggestGroup: no history -> every group ready at fill 0, never trained -> muscleGroups order", () => {
  const r = F.suggestGroup(plan(), full, [], NOW);
  assert.equal(r.id, "lower");
  assert.deepEqual(r.order, ["lower", "upper", "core"]);
  assert.equal(r.allRecovering, false);
});

test("suggestGroup: a group trained within its recovery hours is not ready; secondary gives half credit, no last hit", () => {
  const p = plan();
  // goblet 3 sets 1 h ago: legs not ready (72 h); core gets 1.5 secondary sets (abs) and stays ready; upper fill 0
  const r = F.suggestGroup(p, full, [sess("1", 1, [["goblet-squat", 3]])], NOW);
  assert.deepEqual(r.order, ["upper", "core", "lower"]);
  const c = F.credits(p, [sess("1", 1, [["goblet-squat", 3]])], NOW);
  assert.equal(c.get("core").sets7, 1.5);
  assert.equal(c.get("core").last, null);
  assert.equal(c.get("lower").sets7, 3);
});

test("suggestGroup: ready groups by lowest fill, then oldest last hit (never = oldest), then file order", () => {
  const p = plan();
  const sessions = [sess("1", 96, [["goblet-squat", 6]]), sess("2", 72, [["push-up", 3]], "free")];
  // lower fill 6/12 = .5 (ready after 72 h); core 3/6 = .5 via abs (never a primary hit); upper 3/12 = .25 (free style counts)
  assert.deepEqual(F.suggestGroup(p, full, sessions, NOW).order, ["upper", "core", "lower"]);
  // sets older than 7 days don't fill, but the last hit still orders ties: never-trained beats 8 days ago
  const old = [sess("1", 8 * 24, [["goblet-squat", 10]])];
  assert.deepEqual(F.suggestGroup(p, full, old, NOW).order.slice(0, 2), ["upper", "core"]);
  assert.equal(F.credits(p, old, NOW).get("lower").sets7, 0);
});

test("suggestGroup: everything recovering -> soonest ready first, flagged allRecovering", () => {
  const p = plan();
  const s = [sess("1", 1, [["goblet-squat", 3], ["push-up", 3], ["plank", 2]])];
  const r = F.suggestGroup(p, full, s, NOW);
  assert.equal(r.allRecovering, true);
  assert.deepEqual(r.order, ["core", "upper", "lower"]);
  assert.equal(r.id, "core");
});

test("suggestGroup ignores unfinished sessions and entries without sets", () => {
  const p = plan();
  const open = { ...sess("1", 1, [["goblet-squat", 3]]), endedAt: null };
  assert.equal(F.suggestGroup(p, full, [open], NOW).id, "lower");
});

test("groupExercises: fitting exercises with a primary in the group; phase level, compound, level, file order", () => {
  const p = plan();
  assert.deepEqual(F.groupExercises(p, full, "lower", 1), ["goblet-squat", "leg-press", "bodyweight-squat", "split-squat"]);
  assert.deepEqual(F.groupExercises(p, none, "lower", 1), ["bodyweight-squat", "split-squat"]);
  exerciseById(p, "goblet-squat").level = 2;
  exerciseById(p, "leg-press").kind = "isolation";
  assert.deepEqual(F.groupExercises(p, full, "lower", 1), ["bodyweight-squat", "split-squat", "leg-press", "goblet-squat"], "above the phase goes last");
  assert.deepEqual(F.groupExercises(p, full, "lower", 2), ["bodyweight-squat", "split-squat", "goblet-squat", "leg-press"], "compound before isolation, then level");
});

test("groups(): every group with a fitting exercise, in plan order; at No equipment still all three", () => {
  assert.deepEqual(F.groups(plan(), none), ["lower", "upper", "core"]);
});

test("search: word-start, every word, case/accent-insensitive; ranking name, primary, secondary, group/equipment", () => {
  const p = plan();
  assert.deepEqual(F.search(p, full, "pre").fits, ["leg-press", "barbell-bench-press"]);
  assert.deepEqual(F.search(p, full, "leg pr").fits, ["leg-press"]);
  assert.deepEqual(F.search(p, full, "PRÉSS").fits, ["leg-press", "barbell-bench-press"]);
  assert.deepEqual(F.search(p, full, "ress").fits, [], "not a word start");
  assert.deepEqual(F.search(p, full, "squat").fits, ["goblet-squat", "bodyweight-squat", "split-squat", "barbell-bench-press"], "name before equipment (squat rack)");
  assert.deepEqual(F.search(p, full, "inner thighs").fits, ["goblet-squat", "leg-press", "bodyweight-squat"], "muscle display names");
  assert.deepEqual(F.search(p, full, "core").fits, ["plank", "dead-bug"], "group names");
  assert.deepEqual(F.search(p, full, "  ").fits, []);
  exerciseById(p, "plank").aliases = ["hold"];
  assert.deepEqual(F.search(p, full, "hold").fits, ["plank"], "aliases");
});

test("search splits fitting and other matches by the place", () => {
  const r = F.search(plan(), none, "chest");
  assert.deepEqual(r.fits, ["push-up", "incline-push-up"]);
  assert.deepEqual(r.other, ["barbell-bench-press"]);
  const t = F.search(plan(), full, "triceps");
  assert.deepEqual(t.fits, ["barbell-bench-press", "push-up", "incline-push-up"]);
});

test("pickFor: ALTERNATIVES = planned + its alternatives (fit flags); SAME MUSCLES = other fitting exercises sharing a primary", () => {
  const r = F.pickFor(plan(), none, "leg-press");
  assert.deepEqual(r.alternatives.map((a) => [a.id, a.fits]), [["leg-press", false], ["goblet-squat", false], ["bodyweight-squat", true]]);
  assert.deepEqual(r.alternatives[0].missing, ["leg-press"]);
  assert.deepEqual(r.same, ["split-squat"]);
});

test("groupOfSession: the one group a free session's exercises share, else null", () => {
  const p = plan();
  assert.equal(F.sessionGroup(p, sess("1", 1, [["goblet-squat", 1], ["split-squat", 1]], "free")), "lower");
  assert.equal(F.sessionGroup(p, sess("1", 1, [["goblet-squat", 1], ["plank", 1]], "free")), null);
});

// D-013 next move (ui/logic-for-ui.md "Free-style next move"): the live session counts as if it ended now.
const live = (list) => ({ id: "live", kind: "free", workoutId: null, startedAt: new Date(NOW - 20 * 60000).toISOString(), endedAt: null, note: "",
  entries: list.map(([ex, n], slot) => ({ slot, plannedId: ex, exerciseId: ex, status: n ? "done" : "todo", extra: 0, note: "",
    sets: Array.from({ length: n }, () => ({ weight: 10, reps: 10, seconds: null, loggedAt: new Date(NOW).toISOString() })) })) });

test("nextMove: no history, empty session -> rank-1 group's first move", () => {
  const r = F.nextMove(plan(), full, [], live([]), NOW, 1);
  assert.deepEqual([r.exerciseId, r.groupId, r.allRecovering], ["goblet-squat", "lower", false]);
});

test("nextMove: a group trained in this session counts as hit now, so the suggestion moves on", () => {
  assert.equal(F.nextMove(plan(), full, [], live([["goblet-squat", 3]]), NOW, 1).exerciseId, "barbell-bench-press");
  assert.equal(F.nextMove(plan(), none, [], live([["split-squat", 3], ["push-up", 3]]), NOW, 1).exerciseId, "plank");
});

test("nextMove: excludes moves already in the session and falls through ranked groups", () => {
  assert.equal(F.nextMove(plan(), full, [], live([["goblet-squat", 0]]), NOW, 1).exerciseId, "leg-press", "0-set entry: not credited, but excluded");
  const lower = ["goblet-squat", "leg-press", "bodyweight-squat", "split-squat"].map((x) => [x, 0]);
  const r = F.nextMove(plan(), full, [], live(lower), NOW, 1);
  assert.deepEqual([r.exerciseId, r.groupId], ["barbell-bench-press", "upper"]);
});

test("nextMove: everything already in the session -> repeat the rank-1 group's first move", () => {
  const all = plan().exercises.map((e) => [e.id, 0]);
  assert.equal(F.nextMove(plan(), full, [], live(all), NOW, 1).exerciseId, "goblet-squat");
});

test("nextMove: allRecovering comes from completed sessions only", () => {
  const done = [sess("1", 1, [["goblet-squat", 3], ["push-up", 3], ["plank", 2]])];
  assert.equal(F.nextMove(plan(), full, done, live([]), NOW, 1).allRecovering, true);
  assert.equal(F.nextMove(plan(), full, [], live([["goblet-squat", 3], ["push-up", 3], ["plank", 2]]), NOW, 1).allRecovering, false);
});

test("movesByGroup: every fitting move once, under the group of its first primary muscle, contract order", () => {
  const p = plan();
  exerciseById(p, "plank").primary = ["abs", "glutes"]; // first primary is abs -> core only
  const g = F.movesByGroup(p, full, 1);
  assert.deepEqual(g.map((x) => x.id), ["lower", "upper", "core"]);
  assert.deepEqual(g[2].ids, ["plank", "dead-bug"]);
  assert.ok(!g[0].ids.includes("plank"));
  assert.deepEqual(F.movesByGroup(p, none, 1)[0].ids, ["bodyweight-squat", "split-squat"]);
});

// D-014 done list (ui/free-style.md §Done list): entries with >= 1 set, oldest -> newest; collapsed to the newest
// 3 (2 compact) with Show all / Show less.
test("doneList: logged entries in order chosen, collapsed to the newest max rows", () => {
  const e = (id, n) => ({ exerciseId: id, sets: Array.from({ length: n }, () => ({ weight: 10, reps: 10, seconds: null })) });
  const s = { entries: [e("a", 3), e("b", 0), e("c", 2), e("a", 1), e("d", 3), e("f", 1)], live: { doneOpen: false } };
  assert.deepEqual(F.doneList(s, { compact: false }), { rows: [3, 4, 5], total: 5, collapsible: true });
  assert.deepEqual(F.doneList(s, { compact: true }), { rows: [4, 5], total: 5, collapsible: true });
  assert.deepEqual(F.doneList({ ...s, live: { doneOpen: true } }, { compact: true }), { rows: [0, 2, 3, 4, 5], total: 5, collapsible: true });
  assert.deepEqual(F.doneList({ entries: s.entries.slice(0, 3), live: {} }, { compact: false }), { rows: [0, 2], total: 2, collapsible: false });
  assert.deepEqual(F.doneList({ entries: [e("b", 0)], live: {} }, {}), { rows: [], total: 0, collapsible: false });
});
