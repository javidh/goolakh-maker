// Volume, best sets, PRs, streak and progress (ui/logic-for-ui.md "Volume and PRs", "Streak and this week"). Pure.
// PRs are derived, never stored: history edits change them automatically.

import { completed, dayKey, daysBetween } from "./schedule.js";

const weighted = (s) => typeof s.weight === "number" && s.weight > 0;
const isTime = (s) => typeof s.seconds === "number" && !s.reps;

/** Σ weight × reps over reps-type sets with weight > 0. */
export function sessionVolume(session) {
  let v = 0;
  for (const e of session.entries) for (const s of e.sets) if (weighted(s) && s.reps) v += s.weight * s.reps;
  return v;
}

/** True when the session has bodyweight or time sets (the summary then footnotes the volume). */
export const hasUnweighted = (session) => session.entries.some((e) => e.sets.some((s) => !weighted(s)));

/** Best set: weighted reps -> heaviest, ties most reps; bodyweight -> most reps; time -> longest. */
export function bestSet(sets) {
  if (!sets.length) return null;
  const w = sets.filter(weighted);
  if (w.length) {
    const b = w.reduce((a, s) => (s.weight > a.weight || (s.weight === a.weight && s.reps > a.reps) ? s : a));
    return { weight: b.weight, reps: b.reps };
  }
  if (sets.some(isTime)) return { seconds: Math.max(...sets.map((s) => s.seconds || 0)) };
  return { weight: null, reps: Math.max(...sets.map((s) => s.reps || 0)) };
}

const setsOf = (sessions, exerciseId) => sessions.flatMap((s) => s.entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets));

/** The PR one set makes against earlier sets of the same exercise, or null. Order: heaviest, repsAt, reps, hold. */
function prOf(set, earlier) {
  if (!earlier.length) return null;
  if (weighted(set)) {
    const ew = earlier.filter(weighted);
    if (!ew.length || set.weight > Math.max(...ew.map((s) => s.weight))) return "heaviest";
    const atLeast = ew.filter((s) => s.weight >= set.weight);
    if (atLeast.length && set.reps > Math.max(...atLeast.map((s) => s.reps || 0))) return "repsAt";
    return null;
  }
  if (isTime(set)) {
    const et = earlier.filter(isTime);
    return et.length && set.seconds > Math.max(...et.map((s) => s.seconds)) ? "hold" : null;
  }
  const eb = earlier.filter((s) => !weighted(s) && !isTime(s));
  return eb.length && set.reps > Math.max(...eb.map((s) => s.reps || 0)) ? "reps" : null;
}

const ORDER = ["heaviest", "repsAt", "reps", "hold"];

/** PRs of one session against all completed sessions started before it: [{ exerciseId, kind, set }], max one each. */
export function sessionPRs(sessions, session) {
  const earlierSessions = completed(sessions).filter((s) => s.id !== session.id && s.startedAt < session.startedAt);
  const out = [];
  const ids = [...new Set(session.entries.map((e) => e.exerciseId))];
  for (const id of ids) {
    const earlier = setsOf(earlierSessions, id);
    let best = null;
    for (const set of setsOf([session], id)) {
      const kind = prOf(set, earlier);
      if (!kind) continue;
      const better = !best || ORDER.indexOf(kind) < ORDER.indexOf(best.kind) ||
        (kind === best.kind && ((set.weight || 0) > (best.set.weight || 0) || (set.reps || 0) > (best.set.reps || 0) || (set.seconds || 0) > (best.set.seconds || 0)));
      if (better) best = { exerciseId: id, kind, set: { ...set } };
    }
    if (best) out.push(best);
  }
  return out;
}

/** Live hint while logging: does this set beat every earlier completed session? */
export function setIsPR(sessions, session, exerciseId, set) {
  const earlier = setsOf(completed(sessions).filter((s) => s.id !== session.id && s.startedAt < session.startedAt), exerciseId);
  return prOf(set, earlier) !== null;
}

/** Monday-based week index of a local day key. */
export const weekIndex = (key) => Math.floor(daysBetween("1970-01-05", key) / 7); // 1970-01-05 was a Monday

function perWeek(sessions) {
  const m = new Map();
  for (const s of completed(sessions)) {
    const w = weekIndex(dayKey(new Date(s.startedAt)));
    m.set(w, (m.get(w) || 0) + 1);
  }
  return m;
}

/** Consecutive hit weeks ending last week, + 1 if the current week is already hit. */
export function streak(sessions, daysPerWeek, todayKey) {
  const need = Math.min(2, daysPerWeek);
  const m = perWeek(sessions);
  const now = weekIndex(todayKey);
  let n = 0;
  for (let w = now - 1; (m.get(w) || 0) >= need; w--) n++;
  return n + ((m.get(now) || 0) >= need ? 1 : 0);
}

/** "This week" dots: total = max(daysPerWeek, done) capped at 7; filled = done (capped). */
export function weekDots(sessions, daysPerWeek, todayKey) {
  const done = perWeek(sessions).get(weekIndex(todayKey)) || 0;
  const total = Math.min(Math.max(daysPerWeek, done), 7);
  return { total, filled: Math.min(done, total) };
}

/** One row per completed session that did the exercise, oldest first: { sessionId, at, sets, best }. */
export function exerciseSeries(sessions, exerciseId) {
  const rows = [];
  for (const s of completed(sessions)) {
    const sets = setsOf([s], exerciseId);
    if (sets.length) rows.push({ sessionId: s.id, at: s.startedAt, sets, best: bestSet(sets) });
  }
  return rows;
}

/** Compare two best sets: >0 when a beats b. */
export function compareBest(a, b) {
  if (a.seconds !== undefined || b.seconds !== undefined) return (a.seconds || 0) - (b.seconds || 0);
  if ((a.weight || 0) !== (b.weight || 0)) return (a.weight || 0) - (b.weight || 0);
  return (a.reps || 0) - (b.reps || 0);
}

/** Progress list: exercises with >= 1 set, most recently trained first, with latest best, trend and count. */
export function progressRows(sessions) {
  const ids = new Set();
  for (const s of completed(sessions)) for (const e of s.entries) if (e.sets.length) ids.add(e.exerciseId);
  const rows = [...ids].map((id) => {
    const ser = exerciseSeries(sessions, id);
    const last = ser[ser.length - 1];
    const prev = ser[ser.length - 2];
    const c = prev ? compareBest(last.best, prev.best) : null;
    return { exerciseId: id, sessions: ser.length, lastAt: last.at, best: last.best, trend: c === null ? null : c > 0 ? "up" : c < 0 ? "down" : "flat" };
  });
  return rows.sort((a, b) => b.lastAt.localeCompare(a.lastAt) || a.exerciseId.localeCompare(b.exerciseId));
}

/** Best set ever for an exercise (for "Best:" lines): { best, at, sessionId } or null. */
export function allTimeBest(sessions, exerciseId) {
  let top = null;
  for (const r of exerciseSeries(sessions, exerciseId)) if (!top || compareBest(r.best, top.best) > 0) top = r;
  return top;
}

// ---------- visual forms (D-008, ui/components.md: rep bars, sparkline, ring; ui/history.md activity grid) ----------

/** Rep bars for a set list: { bars: [{ value, h (0..1), top }], band: [lo, 1], weight, weightChanged }. */
export function repBars(sets, range, type) {
  const [lo, hi] = range;
  const val = (s) => (type === "time" ? s.seconds : s.reps) || 0;
  const weights = sets.map((s) => s.weight).filter((w) => typeof w === "number");
  return {
    bars: sets.map((s) => ({ value: val(s), h: Math.min(1, val(s) / hi), top: val(s) >= hi, weight: s.weight })),
    band: [lo / hi, 1],
    weight: weights.length ? weights[0] : null,
    weightChanged: new Set(weights).size > 1,
  };
}

/** Sparkline points (0..1) for the last 8 best sets of a series (exerciseSeries rows). */
export function sparkPoints(series) {
  const last = series.slice(-8);
  const v = last.map((r) => (r.best.seconds !== undefined ? r.best.seconds : r.best.weight ? r.best.weight : r.best.reps || 0));
  if (last.length === 1) return [{ x: 1, y: 0.5 }];
  const lo = Math.min(...v), hi = Math.max(...v);
  return v.map((y, i) => ({ x: i / (last.length - 1), y: hi === lo ? 0.5 : (y - lo) / (hi - lo) }));
}

/** 12 weeks x 7 days, column-major (each week Mon..Sun), ending with the current week. */
export function activityGrid(sessions, todayKey, weeks = 12) {
  const doneDays = new Set(completed(sessions).map((s) => dayKey(new Date(s.startedAt))));
  const monday0 = daysBetween("1970-01-05", todayKey) - (daysBetween("1970-01-05", todayKey) % 7) - (weeks - 1) * 7;
  const out = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(Date.UTC(1970, 0, 5 + monday0 + i));
    const key = d.toISOString().slice(0, 10);
    out.push({ key, done: doneDays.has(key), today: key === todayKey, future: daysBetween(todayKey, key) > 0 });
  }
  return out;
}

export const ringValue = (n, total) => (total > 0 ? Math.max(0, Math.min(1, n / total)) : 0);
