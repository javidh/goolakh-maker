// Schedule (ui/logic-for-ui.md "Next workout and week", D-005). Pure.
// Session-based: the week counts completed sessions, not calendar weeks, so a missed week never pushes a
// beginner into a harder phase.

const DAY = 86400000;

/** Local calendar day of a Date as "YYYY-MM-DD". */
export function dayKey(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Whole calendar days from day key a to day key b (b - a). DST-safe. */
export function daysBetween(a, b) {
  const t = (k) => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / DAY);
}

const hasSets = (s) => s.entries.some((e) => e.sets.length > 0);

/** Completed sessions (ended with >= 1 logged set), oldest first. */
export const completed = (sessions) =>
  (sessions || []).filter((s) => s.endedAt && hasSets(s)).sort((a, b) => a.startedAt.localeCompare(b.startedAt));

/** Completed plan sessions: the only ones that count toward week, phase and rotation (D-010: free style doesn't). */
export const completedPlan = (sessions) => completed(sessions).filter((s) => s.kind !== "free");

export function phaseFor(plan, week) {
  return plan.phases.find((p) => week >= p.fromWeek && week <= p.toWeek) || plan.phases[plan.phases.length - 1];
}

/** The rotation in force in a program week: the phase's own (D-005) or program.rotation. */
export function rotationFor(plan, week) {
  const ph = phaseFor(plan, week);
  return ph && Array.isArray(ph.rotation) && ph.rotation.length ? ph.rotation : plan.program.rotation;
}

/** { completed, week, phase, progress (0..1), finished } from the number of completed plan sessions. */
export function position(plan, sessions) {
  const { daysPerWeek, weeks } = plan.program;
  const n = completedPlan(sessions).length;
  const week = Math.min(Math.floor(n / daysPerWeek) + 1, weeks);
  const total = weeks * daysPerWeek;
  return { completed: n, week, phase: phaseFor(plan, week), progress: Math.min(n / total, 1), finished: n >= total };
}

/**
 * Next workout id: rotation[completedCount % length]. A phase with its own rotation counts from its first
 * session ((fromWeek - 1) * daysPerWeek), so every phase starts at its first workout.
 */
export function nextWorkoutId(plan, sessions) {
  const pos = position(plan, sessions);
  const ph = pos.phase;
  const own = ph && Array.isArray(ph.rotation) && ph.rotation.length;
  const rot = rotationFor(plan, pos.week);
  const offset = own && !pos.finished ? (ph.fromWeek - 1) * plan.program.daysPerWeek : 0;
  const i = (((pos.completed - offset) % rot.length) + rot.length) % rot.length;
  return rot[i];
}

/** Completed sessions started on a local day key. */
export function doneOn(sessions, key) {
  return completed(sessions).filter((s) => dayKey(new Date(s.startedAt)) === key);
}
