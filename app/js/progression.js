// Suggested weight per exercise (ui/logic-for-ui.md "Suggested weight"; plan.progression). Pure, returns data only.
// 1 first time -> plan "start" text; 2 every planned set logged and at the top -> heaviest + increment;
// 3 otherwise same heaviest weight; 4 two sessions in a row in case 3 with no set reaching reps[0] -> x0.9
// rounded down to the increment.

import { exerciseById } from "./plan.js";
import { completed } from "./schedule.js";

const round = (x) => Math.round(x * 1000) / 1000;
const valueOf = (s, type) => (type === "time" ? s.seconds : s.reps) || 0;

/** Newest first: [{ session, sets }] of completed sessions (other than excludeId) that logged exerciseId. */
export function lastPerformances(sessions, exerciseId, excludeId = null, n = 2) {
  const out = [];
  const done = completed(sessions).filter((s) => s.id !== excludeId);
  for (let i = done.length - 1; i >= 0 && out.length < n; i--) {
    const sets = done[i].entries.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    if (sets.length) out.push({ session: done[i], sets });
  }
  return out;
}

const heaviest = (sets) => {
  const w = sets.map((s) => s.weight).filter((x) => typeof x === "number");
  return w.length ? Math.max(...w) : null;
};

/**
 * slot: the workout's exercise slot. opts.exerciseId: the exercise done (after a swap); opts.excludeId: the
 * session being logged. Returns { exerciseId, type, sets, target, increment, status: "first"|"up"|"same"|"deload",
 * weight (kg | null), lastWeight, lastValues (reps or seconds per set last time), lastAt, start (status first) }.
 */
export function suggest(plan, slot, sessions, { exerciseId = slot.exerciseId, excludeId = null } = {}) {
  const ex = exerciseById(plan, exerciseId);
  const increment = ex ? ex.increment : 0;
  const base = { exerciseId, type: slot.type, sets: slot.sets, target: slot.reps.slice(), increment, start: null };
  const [last, before] = lastPerformances(sessions, exerciseId, excludeId);
  if (!last) return { ...base, status: "first", weight: null, lastWeight: null, lastValues: [], lastAt: null, start: slot.start };
  const [lo, hi] = slot.reps;
  const lastWeight = heaviest(last.sets);
  const lastValues = last.sets.map((s) => valueOf(s, slot.type));
  const info = { ...base, lastWeight, lastValues, lastAt: last.session.startedAt };
  const top = (sets) => sets.length >= slot.sets && sets.every((s) => valueOf(s, slot.type) >= hi);
  const noneAtMin = (sets) => sets.every((s) => valueOf(s, slot.type) < lo);
  if (top(last.sets)) {
    return { ...info, status: "up", weight: lastWeight !== null && increment > 0 ? round(lastWeight + increment) : lastWeight };
  }
  if (before && !top(before.sets) && noneAtMin(last.sets) && noneAtMin(before.sets) && lastWeight !== null && increment > 0) {
    return { ...info, status: "deload", weight: round(Math.floor(round((lastWeight * 0.9) / increment)) * increment) };
  }
  return { ...info, status: "same", weight: lastWeight };
}

/**
 * Stepper prefill for set number setIndex (0-based): weight = previous logged set this session, else the
 * suggestion (0 the first time; null for time type with no weight); value = last time's same set, else target min.
 */
export function prefill(sug, loggedThisSession, setIndex) {
  const prev = loggedThisSession[loggedThisSession.length - 1];
  let weight;
  if (prev) weight = prev.weight;
  else if (sug.weight !== null) weight = sug.weight;
  else weight = sug.type === "time" ? null : 0;
  const v = sug.lastValues[setIndex];
  return { weight, value: v ? v : sug.target[0] };
}
