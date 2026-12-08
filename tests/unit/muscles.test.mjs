// D-008 body map data (ui/components.md "Body map") and the visual forms of numbers (rep bars, sparkline, activity
// grid, ring). Written before app/js/muscles.js and the stats additions (D-006).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MUSCLE_NAMES, exerciseMuscles, workoutMuscles, musclesLabel } from "../../app/js/muscles.js";
import { MUSCLES } from "../../app/js/plan.js";
import { repBars, sparkPoints, activityGrid, ringValue } from "../../app/js/stats.js";
import { fixture, done, local, ROOT } from "./helpers.mjs";

const p = fixture();

test("every MUSCLES id has a display name; inner thighs for adductors", () => {
  assert.deepEqual(Object.keys(MUSCLE_NAMES).sort(), [...MUSCLES].sort());
  assert.equal(MUSCLE_NAMES.adductors, "Inner thighs");
  assert.equal(MUSCLE_NAMES["front-delts"], "Front shoulders");
});

test("the app's body map is ui/body-map.svg, with one group per muscle id", () => {
  const app = readFileSync(join(ROOT, "app/body-map.svg"), "utf8");
  assert.equal(app, readFileSync(join(ROOT, "ui/body-map.svg"), "utf8"), "copy ui/body-map.svg to app/body-map.svg");
  for (const id of MUSCLES) assert.match(app, new RegExp(`data-muscle="${id}"`), id);
});

test("exercise muscles and the workout union (primary wins)", () => {
  assert.deepEqual(exerciseMuscles(p, "goblet-squat"), { primary: ["quads", "glutes"], secondary: ["adductors", "abs"] });
  // plank: primary abs, secondary obliques; abs is secondary in the squat -> primary in the union
  assert.deepEqual(workoutMuscles(p, ["goblet-squat", "plank"]), { primary: ["quads", "glutes", "abs"], secondary: ["adductors", "obliques"] });
  assert.deepEqual(exerciseMuscles(p, "ghost"), { primary: [], secondary: [] });
});

test("aria label: Works ...; helps ...", () => {
  assert.equal(musclesLabel({ primary: ["quads", "glutes"], secondary: ["adductors", "abs"] }), "Works quads and glutes; helps inner thighs and abs");
  assert.equal(musclesLabel({ primary: ["abs"], secondary: [] }), "Works abs");
  assert.equal(musclesLabel({ primary: ["chest", "triceps", "front-delts"], secondary: [] }), "Works chest, triceps and front shoulders");
});

test("rep bars: height = value / top capped at 1; top-reaching bars marked; weight once unless it changed", () => {
  const b = repBars([{ weight: 40, reps: 12 }, { weight: 40, reps: 13 }, { weight: 40, reps: 6 }], [8, 12], "reps");
  assert.deepEqual(b.bars.map((x) => [x.value, x.h, x.top]), [[12, 1, true], [13, 1, true], [6, 0.5, false]]);
  assert.deepEqual(b.band, [8 / 12, 1]);
  assert.equal(b.weight, 40);
  assert.equal(b.weightChanged, false);
  assert.equal(repBars([{ weight: 40, reps: 8 }, { weight: 45, reps: 8 }], [8, 12], "reps").weightChanged, true);
  const t = repBars([{ weight: null, reps: null, seconds: 30 }], [20, 40], "time");
  assert.deepEqual(t.bars.map((x) => [x.value, x.h]), [[30, 0.75]]);
});

test("sparkline: last 8 best sets as 0..1 points", () => {
  const ser = Array.from({ length: 10 }, (_, i) => ({ best: { weight: 10 + i, reps: 8 } }));
  const pts = sparkPoints(ser);
  assert.equal(pts.length, 8);
  assert.deepEqual([pts[0].y, pts[7].y], [0, 1]);
  assert.deepEqual([pts[0].x, pts[7].x], [0, 1]);
  assert.deepEqual(sparkPoints([{ best: { reps: 5 } }]), [{ x: 1, y: 0.5 }]);
});

test("activity grid: 12 weeks x 7 days (Mon-Sun), done cells, today marked", () => {
  const g = activityGrid([done("1", "A", local(2026, 12, 7), [[{ weight: 1, reps: 1 }]])], "2026-12-08");
  assert.equal(g.length, 84);
  const today = g.findIndex((c) => c.today);
  assert.equal(g[today].key, "2026-12-08");
  assert.equal(today, 11 * 7 + 1, "last column, Tuesday");
  assert.equal(g.filter((c) => c.done).length, 1);
  assert.equal(g[11 * 7].key, "2026-12-07");
  assert.equal(g[11 * 7].done, true);
  assert.equal(g.filter((c) => c.future).length, 5, "Wed-Sun of this week");
});

test("ring value clamps to 0..1", () => {
  assert.equal(ringValue(3, 12), 0.25);
  assert.equal(ringValue(13, 12), 1);
  assert.equal(ringValue(0, 0), 0);
});
