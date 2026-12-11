// ui/logic-for-ui.md "Next workout and week" + D-005 phase rotation.
import test from "node:test";
import assert from "node:assert/strict";
import { nextWorkoutId, rotationFor, position, completed, daysBetween, dayKey, phaseFor, doneOn } from "../../app/js/schedule.js";
import { fixture, phasesFixture, done, many, local } from "./helpers.mjs";

test("completed = ended with >= 1 set; sorted by start", () => {
  const a = done("a", "A", "2026-01-07T10:00:00Z", [[{ weight: 1, reps: 1 }]]);
  const b = done("b", "A", "2026-01-05T10:00:00Z", [[{ weight: 1, reps: 1 }]]);
  const open = { ...done("c", "A", "2026-01-09T10:00:00Z", [[{ weight: 1, reps: 1 }]]), endedAt: null };
  const empty = done("d", "A", "2026-01-10T10:00:00Z", []);
  assert.deepEqual(completed([a, b, open, empty]).map((s) => s.id), ["b", "a"]);
});

test("next workout = rotation[completedCount % length]", () => {
  const p = fixture();
  p.program.rotation = ["A", "B"];
  p.workouts.push({ ...p.workouts[0], id: "B" });
  assert.equal(nextWorkoutId(p, []), "A");
  assert.equal(nextWorkoutId(p, many(1)), "B");
  assert.equal(nextWorkoutId(p, many(2)), "A");
  assert.equal(nextWorkoutId(p, many(3, ["B"])), "B", "count-based, not last-workout-based");
});

test("week = min(floor(completed / daysPerWeek) + 1, weeks); phase from week; progress", () => {
  const p = phasesFixture(); // 3 days/week, 2 weeks
  assert.deepEqual(pick(position(p, [])), { completed: 0, week: 1, phase: "p1", progress: 0, finished: false });
  assert.deepEqual(pick(position(p, many(2))), { completed: 2, week: 1, phase: "p1", progress: 2 / 6, finished: false });
  assert.deepEqual(pick(position(p, many(3))), { completed: 3, week: 2, phase: "p2", progress: 0.5, finished: false });
  assert.deepEqual(pick(position(p, many(9))), { completed: 9, week: 2, phase: "p2", progress: 1, finished: true });
});
const pick = (x) => ({ completed: x.completed, week: x.week, phase: x.phase.id, progress: x.progress, finished: x.finished });

test("phase rotation (D-005): each phase uses its own rotation, starting at its first workout", () => {
  const p = phasesFixture(); // p1 (week 1): A, B; p2 (week 2): C
  assert.deepEqual(rotationFor(p, 1), ["A", "B"]);
  assert.deepEqual(rotationFor(p, 2), ["C"]);
  assert.equal(nextWorkoutId(p, many(1)), "B");
  assert.equal(nextWorkoutId(p, many(2)), "A");
  assert.equal(nextWorkoutId(p, many(3)), "C", "week 2 = phase 2 rotation");
  p.phases[1].rotation = ["C", "B"];
  assert.equal(nextWorkoutId(p, many(3)), "C", "a new phase starts at its first workout");
  assert.equal(nextWorkoutId(p, many(4)), "B");
});

test("real-plan-like phases: 4 weeks x 3 days then rotation of 3", () => {
  const p = phasesFixture();
  p.program.weeks = 3;
  p.phases = [
    { ...p.phases[0], fromWeek: 1, toWeek: 2, rotation: ["A", "B"] },
    { ...p.phases[1], fromWeek: 3, toWeek: 3, rotation: ["A", "B", "C"] },
  ];
  assert.equal(nextWorkoutId(p, many(5)), "B");
  assert.equal(nextWorkoutId(p, many(6)), "A", "phase 2 starts at its first");
  assert.equal(nextWorkoutId(p, many(8)), "C");
});

test("phase without rotation falls back to program.rotation", () => {
  const p = phasesFixture();
  delete p.phases[1].rotation;
  assert.deepEqual(rotationFor(p, 2), ["A", "B"]);
  assert.equal(nextWorkoutId(p, many(3)), "B", "program rotation: 3 % 2");
  assert.deepEqual(rotationFor(fixture(), 1), ["A"]);
  assert.equal(phaseFor(phasesFixture(), 99).id, "p2");
});

test("dates: daysBetween is DST-safe; dayKey is local; doneOn", () => {
  assert.equal(daysBetween("2026-03-28", "2026-03-30"), 2);
  assert.equal(daysBetween("2026-10-24", "2026-10-26"), 2);
  assert.equal(dayKey(new Date(2026, 0, 5, 23, 30)), "2026-01-05");
  const s = done("1", "A", local(2026, 1, 5), [[{ weight: 1, reps: 1 }]]);
  assert.deepEqual(doneOn([s], "2026-01-05").map((x) => x.id), ["1"]);
  assert.deepEqual(doneOn([s], "2026-01-06"), []);
});

// D-010: free-style sessions never count toward program week, phase or rotation; they do count as completed sessions.
test("free-style sessions don't advance the program (next workout, week, progress)", () => {
  const p = phasesFixture();
  const free = (i) => ({ ...done("f" + i, null, new Date(Date.UTC(2026, 1, 1 + i, 10)).toISOString(), [[{ weight: 10, reps: 8 }]]), kind: "free" });
  const sessions = [...many(2), free(1), free(2), free(3)];
  assert.equal(position(p, sessions).completed, 2);
  assert.equal(position(p, sessions).week, 1);
  assert.equal(nextWorkoutId(p, sessions), nextWorkoutId(p, many(2)));
  assert.equal(completed(sessions).length, 5, "they are still completed sessions (streak, dots, PRs)");
});
