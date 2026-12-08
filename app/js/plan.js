// Plan loading and validation (contract/PLAN.md, D-002). Pure apart from loadPlan's injected fetch.
// validatePlan mirrors contract/validate.mjs; tests/unit/plan.test.mjs checks both agree.

export const EQUIPMENT = ["barbell", "dumbbell", "machine", "cable", "bodyweight", "kettlebell", "bench", "other"];
export const PLAN_VERSION = 2; // D-008: lb, primary/secondary muscles
export const MUSCLES = ["chest", "front-delts", "side-delts", "rear-delts", "biceps", "triceps", "forearms", "traps", "lats", "upper-back", "lower-back", "abs", "obliques", "glutes", "quads", "hamstrings", "adductors", "calves"];

const str = (v) => typeof v === "string" && v.trim().length > 0;

/** Returns a list of problems; empty means valid. */
export function validatePlan(p) {
  const bad = [];
  const need = (c, m) => { if (!c) bad.push(m); };
  if (!p || typeof p !== "object") return ["plan is not an object"];
  need(p.version === PLAN_VERSION, `version must be ${PLAN_VERSION}`);
  const g = p.program || {};
  for (const k of ["id", "name", "summary", "restDays"]) need(str(g[k]), `program.${k} missing`);
  need(Number.isInteger(g.daysPerWeek) && g.daysPerWeek > 0, "program.daysPerWeek");
  need(Number.isInteger(g.weeks) && g.weeks > 0, "program.weeks");
  const wids = new Set((p.workouts || []).map((w) => w.id));
  need(Array.isArray(g.rotation) && g.rotation.length > 0, "program.rotation empty");
  (g.rotation || []).forEach((r) => need(wids.has(r), `rotation names unknown workout ${r}`));
  let next = 1;
  (p.phases || []).forEach((ph) => {
    need(str(ph.id) && str(ph.name) && str(ph.goal), `phase ${ph.id} fields`);
    need(ph.fromWeek === next && ph.toWeek >= ph.fromWeek, `phase ${ph.id} must start at week ${next}`);
    need(Array.isArray(ph.notes), `phase ${ph.id} notes array`);
    if (ph.rotation !== undefined) {
      need(Array.isArray(ph.rotation) && ph.rotation.length > 0, `phase ${ph.id} rotation empty`);
      (ph.rotation || []).forEach((r) => need(wids.has(r), `phase ${ph.id} rotation names unknown workout ${r}`));
    }
    next = ph.toWeek + 1;
  });
  need(next === (g.weeks || 0) + 1, `phases must end at week ${g.weeks}`);
  const ex = new Map();
  (p.exercises || []).forEach((e) => {
    need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id || ""), `exercise id ${e.id} not kebab-case`);
    need(!ex.has(e.id), `duplicate exercise ${e.id}`);
    ex.set(e.id, e);
    need(str(e.name), `${e.id}.name`);
    need(EQUIPMENT.includes(e.equipment), `${e.id}.equipment ${e.equipment}`);
    need(Array.isArray(e.primary) && e.primary.length > 0 && e.primary.every((m) => MUSCLES.includes(m)), `${e.id}.primary must be non-empty MUSCLES ids`);
    need(Array.isArray(e.secondary) && e.secondary.every((m) => MUSCLES.includes(m)), `${e.id}.secondary must be MUSCLES ids`);
    need(!(e.secondary || []).some((m) => (e.primary || []).includes(m)), `${e.id}: a muscle is both primary and secondary`);
    need(e.muscles === undefined, `${e.id}.muscles is v1; use primary/secondary`);
    for (const k of ["steps", "cues", "mistakes"]) need(Array.isArray(e[k]) && e[k].length && e[k].every(str), `${e.id}.${k}`);
    need(typeof e.increment === "number" && e.increment >= 0, `${e.id}.increment`);
  });
  ex.forEach((e) => ["easier", "harder"].forEach((k) => need(e[k] === null || ex.has(e[k]), `${e.id}.${k} -> unknown ${e[k]}`)));
  (p.workouts || []).forEach((w) => {
    need(str(w.id) && str(w.name) && w.minutes > 0, `workout ${w.id} fields`);
    for (const k of ["warmup", "cooldown"]) need(Array.isArray(w[k]) && w[k].every((s) => str(s.text) && s.seconds > 0), `workout ${w.id}.${k}`);
    need(Array.isArray(w.exercises) && w.exercises.length, `workout ${w.id} has no exercises`);
    (w.exercises || []).forEach((x, i) => {
      const at = `workout ${w.id} #${i + 1}`;
      need(ex.has(x.exerciseId), `${at} unknown exercise ${x.exerciseId}`);
      need(Number.isInteger(x.sets) && x.sets > 0, `${at} sets`);
      need(x.type === "reps" || x.type === "time", `${at} type`);
      need(Array.isArray(x.reps) && x.reps.length === 2 && x.reps[0] > 0 && x.reps[1] >= x.reps[0], `${at} reps`);
      need(x.restSeconds >= 0 && str(x.start), `${at} restSeconds/start`);
      need(x.perSide === undefined || typeof x.perSide === "boolean", `${at} perSide must be boolean`);
    });
  });
  const pr = p.progression || {};
  for (const k of ["rule", "deload", "missedSession"]) need(str(pr[k]), `progression.${k}`);
  need(Array.isArray(p.tips) && p.tips.every((t) => str(t.title) && str(t.text)), "tips");
  return bad;
}

export class PlanError extends Error {
  constructor(message, problems = []) { super(message); this.name = "PlanError"; this.problems = problems; }
}

/** Fetch, parse and validate the plan. Throws PlanError (with .problems) on a bad plan. */
export async function loadPlan(url, fetchFn = globalThis.fetch) {
  let res;
  try { res = await fetchFn(url, { cache: "no-cache" }); } catch (e) { throw new PlanError(`plan not reachable: ${e.message}`); }
  if (!res.ok) throw new PlanError(`plan HTTP ${res.status}`);
  let p;
  try { p = await res.json(); } catch (e) { throw new PlanError("plan is not valid JSON"); }
  if (p && typeof p.version === "number" && p.version < PLAN_VERSION) {
    throw new PlanError(`plan version ${p.version} is too old: this app needs version ${PLAN_VERSION}`, [`version ${p.version}`]);
  }
  const problems = validatePlan(p);
  if (problems.length) throw new PlanError(`plan invalid (${problems.length} problems)`, problems);
  return p;
}

export const exerciseById = (plan, id) => plan.exercises.find((e) => e.id === id) || null;
export const workoutById = (plan, id) => plan.workouts.find((w) => w.id === id) || null;
