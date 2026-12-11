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
// v2.1 (minor 1): places and free style (D-011), mirrored from contract/validate.mjs. Absent/0 = none of it.
const minor = p.minor === undefined ? 0 : p.minor;
need(Number.isInteger(minor) && minor >= 0, "minor must be a non-negative integer");
const NEWKEYS = ["needs", "alternatives", "start", "defaults", "kind", "level", "aliases"];
if (minor < 1) {
  for (const k of ["equipmentItems", "muscleGroups", "freestyle"]) need(p[k] === undefined, `${k} needs minor >= 1`);
  ex.forEach((e) => NEWKEYS.forEach((k) => need(e[k] === undefined, `${e.id}.${k} needs minor >= 1`)));
} else {
  const items = new Map();
  need(Array.isArray(p.equipmentItems) && p.equipmentItems.length > 0, "equipmentItems missing");
  (p.equipmentItems || []).forEach((it) => {
    need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(it.id || "") && !items.has(it.id), `equipment item ${it.id} id`);
    items.set(it.id, it);
    need(str(it.name), `equipment item ${it.id}.name`);
    need(EQUIPMENT.includes(it.icon), `equipment item ${it.id}.icon must be an equipment category`);
    for (const k of ["group", "hint"]) need(it[k] === undefined || str(it[k]), `equipment item ${it.id}.${k}`);
    need(it.alwaysPresent === undefined || typeof it.alwaysPresent === "boolean", `equipment item ${it.id}.alwaysPresent`);
  });
  items.forEach((it) => need(it.implies === undefined || (Array.isArray(it.implies) && it.implies.every((i) => items.has(i) && i !== it.id)), `equipment item ${it.id}.implies`));
  const seen = new Map();
  need(Array.isArray(p.muscleGroups) && p.muscleGroups.length > 0, "muscleGroups missing");
  (p.muscleGroups || []).forEach((g) => {
    need(str(g.id) && str(g.name), `muscle group ${g.id} fields`);
    need(g.recoveryHours > 0 && g.weeklySets > 0, `muscle group ${g.id} recoveryHours/weeklySets`);
    need(Array.isArray(g.muscles) && g.muscles.length > 0, `muscle group ${g.id}.muscles`);
    (g.muscles || []).forEach((m) => { need(MUSCLES.includes(m) && !seen.has(m), `muscle ${m} in group ${g.id}: unknown or in two groups`); seen.set(m, g.id); });
  });
  MUSCLES.forEach((m) => need(seen.has(m), `muscle ${m} is in no muscle group`));
  const fs = p.freestyle || {};
  const epg = fs.exercisesPerGroup;
  need(Array.isArray(epg) && epg.length === 2 && epg[0] > 0 && epg[1] >= epg[0], "freestyle.exercisesPerGroup");
  for (const k of ["warmup", "cooldown"]) need(Array.isArray(fs[k]) && fs[k].every((s) => str(s.text) && s.seconds > 0), `freestyle.${k}`);
  need(Array.isArray(fs.notes) && fs.notes.every(str), "freestyle.notes");
  const okNeed = (r) => (typeof r === "string" && items.has(r)) || (Array.isArray(r) && r.length > 1 && r.every((i) => items.has(i)));
  const bodyweight = (e) => Array.isArray(e.needs) && e.needs.length === 0;
  ex.forEach((e) => {
    need(Array.isArray(e.needs) && e.needs.every(okNeed), `${e.id}.needs must list equipment item ids (or any-of arrays of 2+ ids)`);
    const d = e.defaults || {};
    need(Number.isInteger(d.sets) && d.sets > 0 && (d.type === "reps" || d.type === "time") && Array.isArray(d.reps) && d.reps.length === 2 && d.reps[0] > 0 && d.reps[1] >= d.reps[0] && d.restSeconds >= 0 && (d.perSide === undefined || typeof d.perSide === "boolean"), `${e.id}.defaults`);
    need(str(e.start), `${e.id}.start`);
    need(e.kind === "compound" || e.kind === "isolation", `${e.id}.kind`);
    need([1, 2, 3].includes(e.level), `${e.id}.level must be 1, 2 or 3`);
    need(Array.isArray(e.aliases) && e.aliases.every(str), `${e.id}.aliases`);
    const a = e.alternatives;
    need(Array.isArray(a) && a.length > 0 && new Set(a).size === a.length && !a.includes(e.id), `${e.id}.alternatives must be distinct, non-empty, not itself`);
    (a || []).forEach((id) => {
      const x = ex.get(id);
      need(x, `${e.id}.alternatives -> unknown ${id}`);
      if (x) need([...x.primary, ...x.secondary].some((m) => e.primary.includes(m)), `${e.id}.alternatives -> ${id} works none of its primary muscles`);
    });
    if (Array.isArray(a) && a.length) need(ex.has(a[a.length - 1]) && bodyweight(ex.get(a[a.length - 1])), `${e.id}.alternatives must end with a bodyweight exercise (needs [])`);
  });
  (p.muscleGroups || []).forEach((g) => need([...ex.values()].some((e) => bodyweight(e) && e.primary.some((m) => (g.muscles || []).includes(m))), `muscle group ${g.id} has no bodyweight exercise`));
}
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
