// Sessions at a place and free-style sessions (D-010; ui/places.md, ui/free-style.md "Free-style workout").
import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../../app/js/log.js";
import { loadJSON } from "./helpers.mjs";

const p = loadJSON("contract/fixtures/plan.places.json"); // A: goblet 3x8-12 r90, bench 3x6-8 r150, plank 2x20-40s r60
const ALL = p.equipmentItems.map((i) => i.id);
const full = { id: "full", name: "Full gym", ticked: null, seen: null, overrides: {} };
const none = { id: "none", name: "No equipment", ticked: [], seen: ALL, overrides: {} };
const T0 = Date.parse("2026-12-09T10:00:00Z");

test("newSession at a place: resolved exercises, how chosen, substitute prescription, place snapshot", () => {
  const s = L.newSession(p, "A", { now: T0, place: none });
  assert.equal(s.kind, "plan");
  assert.equal(s.placeId, "none");
  assert.equal(s.placeName, "No equipment");
  assert.deepEqual(s.entries.map((e) => [e.plannedId, e.exerciseId, e.how]),
    [["goblet-squat", "split-squat", "place"], ["barbell-bench-press", "push-up", "place"], ["plank", "plank", "planned"]]);
  const rx = L.slotOf(p, s, 0);
  assert.deepEqual([rx.sets, rx.type, rx.reps, rx.restSeconds, rx.perSide, rx.start], [3, "reps", [8, 12], 90, true, "Bodyweight"]);
  assert.equal(L.slotOf(p, s, 2).exerciseId, "plank", "planned rows use the workout slot");
  assert.equal(L.plannedSets(p, s, 1), 3);
});

test("applyPlace mid-workout: untouched todo entries re-resolve, logged or skipped ones stay", () => {
  let s = L.goTo(L.newSession(p, "A", { now: T0, place: full }), 0);
  s = L.logSet(p, s, { weight: 20, reps: 10 }, T0 + 1000).session;
  s = L.skipEntry(L.goTo(s, 2), 2);
  const t = L.applyPlace(p, s, none);
  assert.deepEqual(t.entries.map((e) => [e.exerciseId, e.how]), [["goblet-squat", "planned"], ["push-up", "place"], ["plank", "planned"]]);
  assert.equal(t.placeId, "none");
  assert.equal(t.entries[0].sets.length, 1);
  assert.equal(L.applyPlace(p, t, full).entries[1].exerciseId, "barbell-bench-press");
});

test("pickExercise: an override in a plan session (how override, substitute prescription)", () => {
  let s = L.newSession(p, "A", { now: T0, place: full });
  s = L.pickExercise(p, s, 1, "incline-push-up");
  assert.equal(s.entries[1].exerciseId, "incline-push-up");
  assert.equal(s.entries[1].how, "override");
  assert.deepEqual(L.slotOf(p, s, 1).reps, [6, 8]);
});

test("swapExercise (easier/harder) marks how swap and keeps sets and rest from the slot", () => {
  const s = L.swapExercise(p, L.newSession(p, "A", { now: T0, place: full }), 1, "push-up");
  assert.equal(s.entries[1].how, "swap");
  assert.equal(L.slotOf(p, s, 1).restSeconds, 150);
});

test("newFreeSession: no moves yet, starts on the Choose step, place snapshot", () => {
  const s = L.newFreeSession(p, { now: T0, place: none, id: "f1" });
  assert.deepEqual([s.kind, s.workoutId, s.placeName, s.entries.length, s.live.step], ["free", null, "No equipment", 0, "choose"]);
  assert.equal(L.isEmptyFree(s), true);
});

test("chooseMove appends the move with its defaults; last set -> Choose with rest running; One more set", () => {
  let s = L.chooseMove(p, L.newFreeSession(p, { now: T0, place: full }), "plank");
  assert.deepEqual([s.live.step, s.entries[0].how, L.slotOf(p, s, 0).type, L.plannedSets(p, s, 0)], [0, "free", "time", 2]);
  assert.equal(L.isEmptyFree(s), false);
  s = L.logSet(p, s, { seconds: 30 }, T0 + 1000).session;
  const r = L.logSet(p, s, { seconds: 30 }, T0 + 5000);
  assert.equal(r.next, "choose");
  assert.equal(r.session.live.step, "choose");
  assert.equal(r.session.live.restEndsAt, T0 + 5000 + 60000, "the move's rest runs over the Choose step");
  assert.equal("oneMore" in r.session.live, false, "no stored one-more-set target (D-014)");
  const m = L.oneMoreSet(p, r.session, 0);
  assert.deepEqual([m.live.step, L.plannedSets(p, m, 0), m.entries[0].status, m.live.restEndsAt], [0, 3, "todo", T0 + 65000]);
  const c = L.chooseMove(p, r.session, "push-up");
  assert.deepEqual([c.live.step, c.live.restEndsAt], [1, T0 + 65000], "choosing during rest keeps it running");
  const again = L.chooseMove(p, c, "plank");
  assert.equal(again.entries.length, 3, "choosing a done move again adds a new entry");
});

test("doneWithMove: ends the move with its sets, no rest, back to Choose; removeEntry -> Choose", () => {
  let s = L.chooseMove(p, L.newFreeSession(p, { now: T0, place: full }), "push-up");
  s = L.logSet(p, s, { weight: null, reps: 10 }, T0 + 1000).session;
  const d = L.doneWithMove(s, 0);
  assert.deepEqual([d.entries[0].status, d.live.step, d.live.restEndsAt], ["done", "choose", null]);
  const r = L.removeEntry(L.chooseMove(p, d, "plank"), 1);
  assert.deepEqual([r.entries.length, r.live.step], [1, "choose"]);
  assert.deepEqual(L.finishCheck(r), { kind: "ok" });
  assert.deepEqual(L.finishCheck(L.chooseMove(p, r, "dead-bug")), { kind: "ok" }, "free style never asks about unfinished moves");
  const f = L.finish(L.chooseMove(p, r, "dead-bug"), T0 + 600000);
  assert.deepEqual(f.entries.map((e) => [e.exerciseId, e.status]), [["push-up", "done"]], "0-set moves dropped, short moves kept as logged");
});

test("free: the last set of a move goes to Choose even when an earlier move is unfinished", () => {
  let s = L.chooseMove(p, L.newFreeSession(p, { now: T0, place: full }), "plank");
  s = L.chooseMove(p, L.goTo(s, "choose"), "dead-bug");
  for (let k = 0; k < 3; k++) s = L.skipRest(L.logSet(p, s, { weight: null, reps: 8 }, T0 + 1000 * (k + 1)).session);
  assert.equal(s.live.step, "choose");
});

// D-014: every done-list row has its own [+] "one more set"; logging it returns to Choose.
test("oneMoreSet(s, i): any done move gets exactly one more set, then back to Choose", () => {
  let s = L.chooseMove(p, L.newFreeSession(p, { now: T0, place: full }), "plank");
  s = L.logSet(p, s, { seconds: 30 }, T0 + 1000).session;
  s = L.logSet(p, s, { seconds: 30 }, T0 + 5000).session; // plank done (2 sets), rest running
  s = L.chooseMove(p, s, "push-up");
  s = L.logSet(p, s, { weight: null, reps: 10 }, T0 + 10000).session;
  s = L.doneWithMove(s, 1); // push-up ended early: 1 of 3
  const a = L.oneMoreSet(p, s, 0);
  assert.deepEqual([a.live.step, L.plannedSets(p, a, 0), a.entries[0].status], [0, 3, "todo"], "an older move, not just the last");
  const ra = L.logSet(p, a, { seconds: 35 }, T0 + 20000);
  assert.deepEqual([ra.next, ra.session.live.step, ra.session.entries[0].sets.length], ["choose", "choose", 3]);
  const b = L.oneMoreSet(p, s, 1);
  assert.equal(L.plannedSets(p, b, 1), 2, "a move ended early: one more than logged, not the rest of its defaults");
  const rb = L.logSet(p, b, { weight: null, reps: 8 }, T0 + 20000);
  assert.deepEqual([rb.next, rb.session.entries[1].sets.length, rb.session.entries[1].status], ["choose", 2, "done"]);
  const empty = L.chooseMove(p, s, "dead-bug");
  assert.equal(L.oneMoreSet(p, empty, 2), empty, "0 sets: not a done move, nothing to add to");
});

test("done list expanded flag is session state, off by default", () => {
  const s = L.newFreeSession(p, { now: T0, place: full });
  assert.equal(s.live.doneOpen, false);
  const o = L.setDoneOpen(s, true);
  assert.equal(o.live.doneOpen, true);
  assert.equal(s.live.doneOpen, false, "pure");
  assert.equal(L.chooseMove(p, o, "plank").live.doneOpen, true, "a new move never changes it");
});
