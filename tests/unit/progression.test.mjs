// ui/logic-for-ui.md "Suggested weight".
import test from "node:test";
import assert from "node:assert/strict";
import { suggest, prefill, lastPerformances } from "../../app/js/progression.js";
import { fixture, done } from "./helpers.mjs";

const p = fixture();
const squat = p.workouts[0].exercises[0]; // 3 x 8-12, dumbbell, increment 5 lb
const plank = p.workouts[0].exercises[1]; // 2 x 20-40 s, increment 0
const sq = (...reps) => reps.map((r) => (Array.isArray(r) ? { weight: r[0], reps: r[1] } : { weight: 10, reps: r }));
const at = (d) => `2026-01-${String(d).padStart(2, "0")}T10:00:00Z`;

test("1. first time: no number, start text", () => {
  const s = suggest(p, squat, []);
  assert.equal(s.status, "first");
  assert.equal(s.weight, null);
  assert.equal(s.start, "15 lb dumbbell");
  assert.equal(s.delta, null);
  assert.deepEqual(s.target, [8, 12]);
});

test("2. all planned sets at the top -> last top weight + increment", () => {
  const s = suggest(p, squat, [done("1", "A", at(5), [sq(12, 12, 13)])]);
  assert.equal(s.status, "up");
  assert.equal(s.weight, 15);
  assert.equal(s.lastWeight, 10);
  assert.deepEqual(s.delta, { kind: "up", lb: 5 });
  assert.deepEqual(s.lastValues, [12, 12, 13]);
});

test("3. otherwise same weight as last time's heaviest set", () => {
  const s = suggest(p, squat, [done("1", "A", at(5), [sq([10, 12], [12, 9], [12, 8])])]);
  assert.equal(s.status, "same");
  assert.equal(s.weight, 12);
  assert.deepEqual(s.delta, { kind: "same" });
  assert.equal(suggest(p, squat, [done("1", "A", at(5), [sq(12, 12)])]).status, "same", "fewer sets than planned");
});

test("4. two sessions in a row with no set reaching reps[0] -> x0.9 rounded down to the stepper step (5 lb, barbell 2.5)", () => {
  const pl = fixture();
  const h = [done("1", "A", at(5), [sq([95, 7], [95, 6], [95, 5])]), done("2", "A", at(7), [sq([95, 7], [95, 7], [95, 6])])];
  const s = suggest(pl, squat, h);
  assert.equal(s.status, "deload");
  assert.equal(s.weight, 85); // 95 * .9 = 85.5 -> 85 (dumbbell step 5)
  assert.deepEqual(s.delta, { kind: "down", pct: 10 });
  pl.exercises[0].equipment = "barbell";
  assert.equal(suggest(pl, squat, h).weight, 85, "85.5 -> 85 with 2.5 steps");
  const h2 = [done("1", "A", at(5), [sq([110, 7], [110, 6], [110, 5])]), done("2", "A", at(7), [sq([110, 7], [110, 7], [110, 6])])];
  assert.equal(suggest(pl, squat, h2).weight, 97.5, "99 -> 97.5 (barbell 2.5 steps, not the 5 lb increment)");
  pl.exercises[0].equipment = "dumbbell";
  const one = suggest(pl, squat, [h[1]]);
  assert.equal(one.status, "same", "one bad session is not enough");
  const reached = [done("1", "A", at(5), [sq([42, 8], [42, 6], [42, 5])]), h[1]];
  assert.equal(suggest(pl, squat, reached).status, "same", "a set at reps[0] in the older session blocks the deload");
});

test("time type uses seconds; increment 0 keeps weight null", () => {
  const s = suggest(p, plank, [done("1", "A", at(5), [[], [{ seconds: 40 }, { seconds: 45 }]])]);
  assert.equal(s.status, "up");
  assert.equal(s.weight, null);
  assert.equal(suggest(p, plank, [done("1", "A", at(5), [[], [{ seconds: 40 }, { seconds: 30 }]])]).status, "same");
});

test("uses the last completed session containing the exercise; excludes the current one; float-safe", () => {
  const h = [done("2", "A", at(7), [[], [{ seconds: 30 }]]), done("1", "A", at(5), [sq(9, 9, 9)])];
  assert.equal(lastPerformances(h, "goblet-squat")[0].session.id, "1");
  assert.equal(suggest(p, squat, h, { excludeId: "1" }).status, "first");
  const pl = fixture();
  pl.exercises[0].increment = 0.1;
  assert.equal(suggest(pl, squat, [done("1", "A", at(5), [sq([0.2, 12], [0.2, 12], [0.2, 12])])]).weight, 0.3);
});

test("prefill: weight = previous set this session, else suggestion (0 first time); value = last time's same set, else min", () => {
  const first = suggest(p, squat, []);
  assert.deepEqual(prefill(first, [], 0), { weight: 0, value: 8 });
  const s = suggest(p, squat, [done("1", "A", at(5), [sq(12, 11, 10)])]);
  assert.deepEqual(prefill(s, [], 0), { weight: 10, value: 12 });
  assert.deepEqual(prefill(s, [{ weight: 15, reps: 12 }], 1), { weight: 15, value: 11 });
  assert.deepEqual(prefill(s, [], 5), { weight: 10, value: 8 }, "no same set last time");
  const t = suggest(p, plank, []);
  assert.deepEqual(prefill(t, [], 0), { weight: null, value: 20 });
});
