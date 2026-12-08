// ui/logic-for-ui.md "Volume and PRs", "Streak and this week".
import test from "node:test";
import assert from "node:assert/strict";
import { sessionVolume, hasUnweighted, bestSet, sessionPRs, setIsPR, streak, weekDots, exerciseSeries, progressRows } from "../../app/js/stats.js";
import { done, local } from "./helpers.mjs";

const S = (id, day, squat = [], plank = []) => done(id, "A", local(2026, 1, day), [squat, plank]);

test("volume counts weighted reps sets only", () => {
  const s = S("1", 5, [{ weight: 10, reps: 12 }, { weight: 0, reps: 10 }, { weight: null, reps: 10 }], [{ seconds: 30 }]);
  assert.equal(sessionVolume(s), 120);
  assert.equal(hasUnweighted(s), true);
  assert.equal(hasUnweighted(S("2", 5, [{ weight: 10, reps: 1 }])), false);
});

test("best set: heaviest then most reps; bodyweight most reps; time longest", () => {
  assert.deepEqual(bestSet([{ weight: 10, reps: 12 }, { weight: 12, reps: 5 }, { weight: 12, reps: 8 }]), { weight: 12, reps: 8 });
  assert.deepEqual(bestSet([{ weight: null, reps: 8 }, { weight: null, reps: 11 }]), { weight: null, reps: 11 });
  assert.deepEqual(bestSet([{ seconds: 30 }, { seconds: 45 }]), { seconds: 45 });
  assert.equal(bestSet([]), null);
});

test("PRs: first session is never a PR", () => {
  const a = S("1", 5, [{ weight: 10, reps: 12 }], [{ seconds: 30 }]);
  assert.deepEqual(sessionPRs([a], a), []);
});

test("PRs: heaviest, then most reps at a weight, one line per exercise", () => {
  const a = S("1", 5, [{ weight: 10, reps: 12 }, { weight: 12, reps: 8 }]);
  const heavier = S("2", 7, [{ weight: 14, reps: 6 }, { weight: 12, reps: 10 }]);
  assert.deepEqual(sessionPRs([a, heavier], heavier).map((r) => [r.exerciseId, r.kind, r.set.weight, r.set.reps]), [["goblet-squat", "heaviest", 14, 6]]);
  const moreReps = S("3", 9, [{ weight: 12, reps: 9 }]);
  assert.deepEqual(sessionPRs([a, moreReps], moreReps).map((r) => [r.kind, r.set.weight, r.set.reps]), [["repsAt", 12, 9]]);
  const same = S("4", 9, [{ weight: 12, reps: 8 }]);
  assert.deepEqual(sessionPRs([a, same], same), [], "a tie is not a PR");
  const lighterMore = S("5", 9, [{ weight: 11, reps: 9 }]);
  assert.deepEqual(sessionPRs([a, lighterMore], lighterMore).map((r) => r.kind), ["repsAt"], "11 x 9 beats every earlier set >= 11 kg (12 x 8)");
  const lighter = S("6", 9, [{ weight: 10, reps: 12 }]);
  assert.deepEqual(sessionPRs([a, lighter], lighter), [], "10 x 12 ties the earlier 10 x 12");
});

test("PRs: bodyweight most reps; time longest hold; only against earlier sessions", () => {
  const a = S("1", 5, [{ weight: null, reps: 8 }], [{ seconds: 30 }]);
  const b = S("2", 7, [{ weight: null, reps: 10 }], [{ seconds: 35 }]);
  assert.deepEqual(sessionPRs([a, b], b).map((r) => [r.exerciseId, r.kind]), [["goblet-squat", "reps"], ["plank", "hold"]]);
  assert.deepEqual(sessionPRs([a, b], a), [], "a later session does not take an earlier PR away... nor give one");
});

test("live PR hint for one set", () => {
  const a = S("1", 5, [{ weight: 12, reps: 8 }]);
  const cur = { ...S("2", 7), endedAt: null };
  assert.equal(setIsPR([a], cur, "goblet-squat", { weight: 14, reps: 3 }), true);
  assert.equal(setIsPR([a], cur, "goblet-squat", { weight: 12, reps: 9 }), true);
  assert.equal(setIsPR([a], cur, "goblet-squat", { weight: 12, reps: 8 }), false);
  assert.equal(setIsPR([], cur, "goblet-squat", { weight: 99, reps: 1 }), false, "first time");
});

test("streak: hit week = >= min(2, daysPerWeek) sessions; current week only adds", () => {
  // Mondays: 2025-12-29, 2026-01-05, 2026-01-12, 2026-01-19
  const ss = [S("a", 5, [{ weight: 1, reps: 1 }]), S("b", 7, [{ weight: 1, reps: 1 }]), // week of 5 Jan: hit
    S("c", 12, [{ weight: 1, reps: 1 }]), S("d", 14, [{ weight: 1, reps: 1 }])]; // week of 12 Jan: hit
  assert.equal(streak(ss, 3, "2026-01-19"), 2, "two hit weeks ending last week");
  assert.equal(streak(ss, 3, "2026-01-15"), 2, "current week hit adds 1 to last week's 1");
  assert.equal(streak(ss.slice(0, 3), 3, "2026-01-13"), 1, "current week not hit yet: does not break");
  assert.equal(streak(ss, 3, "2026-01-26"), 0, "a missed week breaks it");
  assert.equal(streak([S("x", 5, [{ weight: 1, reps: 1 }])], 1, "2026-01-12"), 1, "daysPerWeek 1: one session hits");
});

test("this-week dots: daysPerWeek dots, extra sessions add dots, max 7", () => {
  const ss = [S("a", 5, [{ weight: 1, reps: 1 }]), S("b", 6, [{ weight: 1, reps: 1 }])];
  assert.deepEqual(weekDots(ss, 3, "2026-01-07"), { total: 3, filled: 2 });
  const lots = Array.from({ length: 9 }, (_, i) => S(String(i), 5 + (i % 7), [{ weight: 1, reps: 1 }]));
  assert.deepEqual(weekDots(lots, 3, "2026-01-07"), { total: 7, filled: 7 });
});

test("exercise series and progress rows with trend", () => {
  const a = S("1", 5, [{ weight: 10, reps: 12 }]);
  const b = S("2", 7, [{ weight: 12, reps: 8 }], [{ seconds: 30 }]);
  const ser = exerciseSeries([b, a], "goblet-squat");
  assert.deepEqual(ser.map((r) => [r.sessionId, r.best.weight]), [["1", 10], ["2", 12]]);
  const rows = progressRows([a, b]);
  const byId = Object.fromEntries(rows.map((r) => [r.exerciseId, [r.sessions, r.trend]]));
  assert.deepEqual(byId, { "goblet-squat": [2, "up"], plank: [1, null] });
  const c = S("3", 9, [{ weight: 11, reps: 8 }]);
  assert.equal(progressRows([a, b, c])[0].exerciseId, "goblet-squat", "most recently trained first");
  assert.equal(progressRows([a, b, c])[0].trend, "down");
});
