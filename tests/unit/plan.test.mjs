import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validatePlan, loadPlan, PlanError, exerciseById, workoutById } from "../../app/js/plan.js";
import { fixture, phasesFixture, ROOT, loadJSON } from "./helpers.mjs";

const contractSays = (plan) => {
  const d = mkdtempSync(join(tmpdir(), "gk-plan-"));
  const f = join(d, "p.json");
  writeFileSync(f, JSON.stringify(plan));
  try { execFileSync("node", [join(ROOT, "contract/validate.mjs"), f], { stdio: "pipe" }); return true; } catch { return false; }
};

test("fixtures are valid", () => {
  assert.deepEqual(validatePlan(fixture()), []);
  assert.deepEqual(validatePlan(phasesFixture()), []);
});

test("real plan/plan.json is valid when present", { skip: !existsSync(join(ROOT, "plan/plan.json")) }, () => {
  assert.deepEqual(validatePlan(loadJSON("plan/plan.json")), []);
});

const breakers = {
  "wrong version": (p) => { p.version = 3; },
  "v1 shape (version 1)": (p) => { p.version = 1; },
  "unknown muscle id (D-008)": (p) => { p.exercises[0].primary = ["quadriceps"]; },
  "empty primary (D-008)": (p) => { p.exercises[0].primary = []; },
  "muscle both primary and secondary (D-008)": (p) => { p.exercises[0].secondary = ["quads"]; },
  "v1 muscles field (D-008)": (p) => { p.exercises[0].muscles = ["quads"]; },
  "unknown rotation id": (p) => { p.program.rotation = ["Z"]; },
  "phase gap": (p) => { p.phases[0].toWeek = 1; },
  "unknown exercise": (p) => { p.workouts[0].exercises[0].exerciseId = "nope"; },
  "bad reps range": (p) => { p.workouts[0].exercises[0].reps = [12, 8]; },
  "bad equipment": (p) => { p.exercises[0].equipment = "rope"; },
  "easier unknown": (p) => { p.exercises[0].easier = "ghost"; },
  "phase rotation unknown (D-005)": (p) => { p.phases[0].rotation = ["Q"]; },
  "phase rotation empty (D-005)": (p) => { p.phases[0].rotation = []; },
  "perSide not boolean (D-005)": (p) => { p.workouts[0].exercises[0].perSide = "yes"; },
  "missing tips": (p) => { delete p.tips; },
};
for (const [name, br] of Object.entries(breakers)) {
  test(`invalid: ${name} (agrees with contract/validate.mjs)`, () => {
    const p = fixture();
    br(p);
    assert.ok(validatePlan(p).length > 0, "app validator must reject");
    assert.equal(contractSays(p), false, "contract validator must reject too");
  });
}

test("a v1 plan is rejected with a clear message", async () => {
  const v1 = fixture();
  v1.version = 1;
  await assert.rejects(loadPlan("x", async () => ({ ok: true, json: async () => v1 })),
    (e) => e instanceof PlanError && /plan version 1 is too old: this app needs version 2/.test(e.message));
});

test("loadPlan returns a valid plan and throws PlanError with problems on a bad one", async () => {
  const ok = await loadPlan("plan.json", async () => ({ ok: true, json: async () => fixture() }));
  assert.equal(ok.program.id, "fixture");
  const bad = fixture(); bad.version = 9;
  await assert.rejects(loadPlan("x", async () => ({ ok: true, json: async () => bad })), (e) => e instanceof PlanError && e.problems.length > 0);
  await assert.rejects(loadPlan("x", async () => ({ ok: false, status: 404 })), /HTTP 404/);
  await assert.rejects(loadPlan("x", async () => { throw new Error("offline"); }), /not reachable/);
});

test("lookups", () => {
  const p = fixture();
  assert.equal(exerciseById(p, "plank").name, "Plank");
  assert.equal(workoutById(p, "A").name, "Workout A");
  assert.equal(exerciseById(p, "nope"), null);
});
