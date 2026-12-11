// Session model and workout flow (ui/workout.md, ui/logic-for-ui.md "Session and set").
import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../../app/js/log.js";
import { fixture } from "./helpers.mjs";

const p = fixture(); // A: goblet-squat 3 x 8-12 rest 90, plank 2 x 20-40 s rest 60
const T0 = Date.parse("2026-01-05T10:00:00Z");
const start = () => L.newSession(p, "A", { now: T0, id: "s1", week: 1 });
const log = (s, set, t) => L.logSet(p, s, set, t).session;

test("newSession: one todo entry per slot, warm-up step, the place's overrides applied", () => {
  const s = start();
  assert.equal(s.endedAt, null);
  assert.deepEqual(s.entries.map((e) => [e.exerciseId, e.status]), [["goblet-squat", "todo"], ["plank", "todo"]]);
  assert.equal(s.live.step, "warmup");
  assert.deepEqual(s.live.warmup, [false]);
  const pref = L.newSession(p, "A", { now: T0, place: { id: "g", name: "Gym", ticked: null, seen: null, overrides: { "goblet-squat": "plank" } } });
  assert.equal(pref.entries[0].exerciseId, "plank");
  assert.equal(pref.entries[0].how, "override");
  assert.equal(s.kind, "plan");
  assert.equal(pref.entries[0].plannedId, "goblet-squat");
  assert.throws(() => L.newSession(p, "Z"), /unknown workout/);
});

test("warm-up: toggle, start lifting -> first exercise; status from checks", () => {
  let s = L.toggleCheck(start(), "warmup", 0);
  assert.deepEqual(s.live.warmup, [true]);
  s = L.goTo(s, 0);
  assert.equal(s.live.step, 0);
});

test("logSet: records weight + reps, starts rest with the slot's restSeconds, ignores a double tap", () => {
  let s = L.goTo(start(), 0);
  const r = L.logSet(p, s, { weight: 10, reps: 12 }, T0 + 1000);
  assert.equal(r.next, "rest");
  s = r.session;
  assert.deepEqual(s.entries[0].sets, [{ weight: 10, reps: 12, seconds: null, loggedAt: new Date(T0 + 1000).toISOString() }]);
  assert.equal(s.live.restEndsAt, T0 + 1000 + 90000);
  const again = L.logSet(p, s, { weight: 10, reps: 12 }, T0 + 1500);
  assert.equal(again.next, "ignored");
  assert.equal(again.session.entries[0].sets.length, 1);
});

test("last set of an exercise advances to the next todo exercise and rests; last of the last -> cooldown, no rest", () => {
  let s = L.goTo(start(), 0);
  s = log(s, { weight: 10, reps: 12 }, T0 + 1000);
  s = log(s, { weight: 10, reps: 12 }, T0 + 2000);
  const r = L.logSet(p, s, { weight: 10, reps: 12 }, T0 + 3000);
  assert.equal(r.next, "advance");
  assert.equal(r.session.live.step, 1);
  assert.equal(r.session.entries[0].status, "done");
  assert.equal(r.session.live.restEndsAt, T0 + 3000 + 90000);
  s = log(r.session, { seconds: 30 }, T0 + 4000);
  const last = L.logSet(p, s, { seconds: 35 }, T0 + 5000);
  assert.equal(last.next, "cooldown");
  assert.equal(last.session.live.step, "cooldown");
  assert.equal(last.session.live.restEndsAt, null);
});

test("Skip rest re-arms Log set at once (the 600 ms guard is for double taps only)", () => {
  let s = L.goTo(start(), 0);
  s = log(s, { weight: 10, reps: 12 }, T0);
  s = L.skipRest(s);
  assert.equal(L.logSet(p, s, { weight: 10, reps: 12 }, T0 + 300).next, "rest");
});

test("bad sets are refused", () => {
  assert.throws(() => L.cleanSet({ weight: -1, reps: 5 }, "reps"), /weight/);
  assert.throws(() => L.cleanSet({ weight: 5, reps: 2.5 }, "reps"), /reps/);
  assert.throws(() => L.cleanSet({ weight: 5 }, "time"), /seconds/);
});

test("rest: adjust clamps to 0..10 min remaining; skip clears", () => {
  let s = L.goTo(start(), 0);
  s = log(s, { weight: 10, reps: 12 }, T0);
  assert.equal(L.adjustRest(s, -200, T0).live.restEndsAt, T0);
  assert.equal(L.adjustRest(s, 900, T0).live.restEndsAt, T0 + 600000);
  assert.equal(L.adjustRest(s, 15, T0).live.restEndsAt, T0 + 105000);
  assert.equal(L.skipRest(s).live.restEndsAt, null);
});

test("planned sets, add set and remove last set", () => {
  let s = L.goTo(start(), 0);
  assert.equal(L.plannedSets(p, s, 0), 3);
  s = L.addPlannedSet(s, 0);
  assert.equal(L.plannedSets(p, s, 0), 4);
  s = log(s, { weight: 10, reps: 8 }, T0);
  s = L.removeLastSet(s, 0);
  assert.equal(s.entries[0].sets.length, 0);
});

test("edit and delete a logged set (renumbers), never touching the rest timer", () => {
  let s = L.goTo(start(), 0);
  s = log(s, { weight: 10, reps: 8 }, T0);
  s = log(s, { weight: 10, reps: 9 }, T0 + 1000);
  const rest = s.live.restEndsAt;
  s = L.updateSet(p, s, 0, 1, { reps: 11 });
  assert.equal(s.entries[0].sets[1].reps, 11);
  assert.equal(s.live.restEndsAt, rest);
  s = L.deleteSet(s, 0, 0);
  assert.deepEqual(s.entries[0].sets.map((x) => x.reps), [11]);
});

test("swap with no sets replaces the exercise; with sets splits the entry (old sets stay)", () => {
  let s = L.goTo(start(), 0);
  const a = L.swapExercise(p, s, 0, "plank");
  assert.equal(a.entries.length, 2);
  assert.equal(a.entries[0].exerciseId, "plank");
  s = log(s, { weight: 10, reps: 8 }, T0);
  const b = L.swapExercise(p, s, 0, "plank");
  assert.deepEqual(b.entries.map((e) => [e.slot, e.exerciseId, e.status, e.sets.length]),
    [[0, "goblet-squat", "done", 1], [0, "plank", "todo", 0], [1, "plank", "todo", 0]]);
  assert.equal(b.live.step, 1);
  assert.equal(L.plannedSets(p, b, 1), 2, "remaining sets of the slot");
  assert.throws(() => L.swapExercise(p, s, 0, "ghost"), /unknown exercise/);
});

test("skip: 0 sets -> skipped; with sets -> done; both advance", () => {
  let s = L.goTo(start(), 0);
  const a = L.skipEntry(s, 0);
  assert.equal(a.entries[0].status, "skipped");
  assert.equal(a.live.step, 1);
  s = log(s, { weight: 10, reps: 8 }, T0);
  const b = L.skipEntry(s, 0);
  assert.equal(b.entries[0].status, "done");
});

test("finish: check, then todo entries become skipped (or done with sets); endedAt set", () => {
  let s = L.goTo(start(), 0);
  assert.deepEqual(L.finishCheck(s), { kind: "empty" });
  s = log(s, { weight: 10, reps: 8 }, T0);
  assert.deepEqual(L.finishCheck(s), { kind: "unfinished", count: 1 });
  const f = L.finish(s, T0 + 60000);
  assert.equal(f.endedAt, new Date(T0 + 60000).toISOString());
  assert.deepEqual(f.entries.map((e) => e.status), ["done", "skipped"]);
  assert.equal(f.live, undefined);
  assert.equal(L.setCount(f), 1);
});

test("notes", () => {
  let s = L.setNote(start(), null, "  felt good ");
  s = L.setNote(s, 1, "hips low");
  assert.equal(s.note, "felt good");
  assert.equal(s.entries[1].note, "hips low");
});

test("lastNote: newest note for an exercise from completed sessions", () => {
  const a = L.finish(L.setNote(log(L.goTo(start(), 0), { weight: 1, reps: 1 }, T0), 0, "seat 4"), T0 + 1);
  assert.equal(L.lastNote([a], "goblet-squat"), "seat 4");
  assert.equal(L.lastNote([a], "plank"), null);
});
