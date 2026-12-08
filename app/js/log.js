// Session model + workout flow (ui/workout.md, ui/logic-for-ui.md "Session and set"). Pure: every function
// returns a new session and never mutates its input. Times are epoch ms in, ISO strings in the stored record.
//
// Session: { id, workoutId, week, startedAt, endedAt|null, updatedAt, note,
//   entries: [{ slot, plannedId, exerciseId, status: "todo"|"done"|"skipped", extra (added sets), note,
//               sets: [{ weight (kg)|null, reps|null, seconds|null, loggedAt }] }],   (in done order; a swap with
//               logged sets splits the slot into two entries)
//   live: { step: "warmup"|"cooldown"|entryIndex, warmup: [bool], cooldown: [bool], restEndsAt (ms)|null,
//           restTotal (s), lastLogAt (ms) } }   (only while in progress; removed by finish)

import { exerciseById, workoutById } from "./plan.js";
import { completed } from "./schedule.js";

export const makeId = (now = Date.now()) => now.toString(36) + "-" + Math.random().toString(36).slice(2, 8);
const iso = (ms) => new Date(ms).toISOString();
const MAX_REST = 600;
const DOUBLE_TAP_MS = 600;

export function newSession(plan, workoutId, { now = Date.now(), week = 1, id = makeId(now), swaps = {} } = {}) {
  const w = workoutById(plan, workoutId);
  if (!w) throw new Error(`unknown workout ${workoutId}`);
  return {
    id, workoutId, week, startedAt: iso(now), endedAt: null, updatedAt: iso(now), note: "",
    entries: w.exercises.map((x, slot) => {
      const pref = swaps[x.exerciseId];
      const exerciseId = pref && exerciseById(plan, pref) ? pref : x.exerciseId;
      return { slot, plannedId: x.exerciseId, exerciseId, status: "todo", extra: 0, sets: [], note: "" };
    }),
    live: { step: "warmup", warmup: w.warmup.map(() => false), cooldown: w.cooldown.map(() => false), restEndsAt: null, restTotal: 0, lastLogAt: 0 },
  };
}

const touch = (s, extra = {}) => ({ ...s, ...extra, updatedAt: new Date().toISOString() });
const withLive = (s, patch) => touch(s, { live: { ...s.live, ...patch } });

function withEntry(s, i, fn) {
  if (!s.entries[i]) throw new Error(`no entry ${i}`);
  return touch(s, { entries: s.entries.map((e, j) => (j === i ? fn(e) : e)) });
}

/** The plan's slot for an entry ({ exerciseId, sets, type, reps, restSeconds, start, perSide }). */
export function slotOf(plan, s, i) {
  const w = workoutById(plan, s.workoutId);
  return (w && s.entries[i] && w.exercises[s.entries[i].slot]) || null;
}

/** Sets planned for an entry: the slot's sets minus those logged in earlier entries of the same slot, + added. */
export function plannedSets(plan, s, i) {
  const e = s.entries[i];
  const before = s.entries.slice(0, i).filter((x) => x.slot === e.slot).reduce((n, x) => n + x.sets.length, 0);
  return Math.max(1, slotOf(plan, s, i).sets - before) + (e.extra || 0);
}

/** Normalise a set: weight kg >= 0 or null; reps or seconds a whole number >= 0. Throws on bad input. */
export function cleanSet(set, type) {
  const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
  const weight = num(set.weight);
  if (weight !== null && !(Number.isFinite(weight) && weight >= 0)) throw new Error("weight must be a number >= 0");
  const key = type === "time" ? "seconds" : "reps";
  const v = num(set[key]);
  if (v === null || !Number.isInteger(v) || v < 0) throw new Error(`${key} must be a whole number >= 0`);
  return { weight, reps: key === "reps" ? v : null, seconds: key === "seconds" ? v : null };
}

export function toggleCheck(s, list, i) {
  return withLive(s, { [list]: s.live[list].map((v, j) => (j === i ? !v : v)) });
}

/** Jump to a step ("warmup", "cooldown" or an entry index). */
export const goTo = (s, step) => withLive(s, { step });

/** The step after entry i: the next todo entry after it, else the first todo entry, else the cooldown. */
function nextStep(s, i) {
  const order = [...s.entries.keys()];
  const after = order.slice(i + 1).concat(order.slice(0, i + 1));
  const n = after.find((j) => s.entries[j].status === "todo");
  return n === undefined ? "cooldown" : n;
}

/**
 * Log a set on the current entry. Returns { session, next: "rest" | "advance" | "cooldown" | "ignored" }.
 * A second tap within 600 ms is ignored. Rest uses the slot's restSeconds, except after the very last set.
 */
export function logSet(plan, s, set, now = Date.now()) {
  const i = s.live.step;
  if (typeof i !== "number") throw new Error("not on an exercise");
  if (now - (s.live.lastLogAt || 0) < DOUBLE_TAP_MS) return { session: s, next: "ignored" };
  const slot = slotOf(plan, s, i);
  const clean = { ...cleanSet(set, slot.type), loggedAt: iso(now) };
  let out = withEntry(s, i, (e) => ({ ...e, sets: [...e.sets, clean] }));
  const rest = { restEndsAt: now + slot.restSeconds * 1000, restTotal: slot.restSeconds, lastLogAt: now };
  if (out.entries[i].sets.length < plannedSets(plan, out, i)) return { session: withLive(out, rest), next: "rest" };
  out = withEntry(out, i, (e) => ({ ...e, status: "done" }));
  const step = nextStep(out, i);
  if (step === "cooldown") return { session: withLive(out, { step, restEndsAt: null, lastLogAt: now }), next: "cooldown" };
  return { session: withLive(out, { ...rest, step }), next: "advance" };
}

/** Change the rest end by deltaSeconds, keeping 0..10 min remaining. */
export function adjustRest(s, deltaSeconds, now = Date.now()) {
  if (!s.live.restEndsAt) return s;
  const end = Math.min(Math.max(s.live.restEndsAt + deltaSeconds * 1000, now), now + MAX_REST * 1000);
  return withLive(s, { restEndsAt: end });
}

export const skipRest = (s) => withLive(s, { restEndsAt: null, lastLogAt: 0 });

export const addPlannedSet = (s, i) => withEntry(s, i, (e) => ({ ...e, extra: (e.extra || 0) + 1, status: e.status === "done" ? "todo" : e.status }));

export const removeLastSet = (s, i) => withEntry(s, i, (e) => ({ ...e, sets: e.sets.slice(0, -1) }));

export function updateSet(plan, s, i, index, patch) {
  const slot = slotOf(plan, s, i);
  return withEntry(s, i, (e) => {
    if (!e.sets[index]) throw new Error(`no set ${index}`);
    const merged = { ...e.sets[index], ...patch };
    return { ...e, sets: e.sets.map((x, j) => (j === index ? { ...cleanSet(merged, slot.type), loggedAt: x.loggedAt } : x)) };
  });
}

/** Add a set to an entry outside the live flow (History edit). */
export function appendSet(plan, s, i, set, now = Date.now()) {
  const slot = slotOf(plan, s, i);
  return withEntry(s, i, (e) => ({ ...e, status: "done", sets: [...e.sets, { ...cleanSet(set, slot.type), loggedAt: iso(now) }] }));
}

export const deleteSet = (s, i, index) => withEntry(s, i, (e) => ({ ...e, sets: e.sets.filter((_, j) => j !== index) }));

/**
 * Swap the exercise of entry i. No sets yet: the entry's exercise changes. With sets: the entry is marked done
 * with its sets and a new entry for the same slot follows it (the swap applies from the current set on).
 */
export function swapExercise(plan, s, i, exerciseId) {
  if (!exerciseById(plan, exerciseId)) throw new Error(`unknown exercise ${exerciseId}`);
  const e = s.entries[i];
  if (!e.sets.length) return withEntry(s, i, (x) => ({ ...x, exerciseId }));
  const entries = s.entries.slice();
  entries.splice(i, 1, { ...e, status: "done" }, { slot: e.slot, plannedId: e.plannedId, exerciseId, status: "todo", extra: 0, sets: [], note: "" });
  const step = s.live && typeof s.live.step === "number" && s.live.step > i ? s.live.step + 1 : i + 1;
  return touch(s, { entries, live: s.live && { ...s.live, step } });
}

/** Skip (0 sets) or "done with this exercise" (with sets), then go to the next step. */
export function skipEntry(s, i) {
  const out = withEntry(s, i, (e) => ({ ...e, status: e.sets.length ? "done" : "skipped" }));
  return withLive(out, { step: nextStep(out, i), restEndsAt: null });
}

export function setNote(s, i, text) {
  const note = String(text || "").trim();
  if (i === null || i === undefined) return touch(s, { note });
  return withEntry(s, i, (e) => ({ ...e, note }));
}

/** Before finishing: { kind: "empty" } (no sets), { kind: "unfinished", count }, or { kind: "ok" }. */
export function finishCheck(s) {
  if (!setCount(s)) return { kind: "empty" };
  const count = s.entries.filter((e) => e.status === "todo" && !e.sets.length).length;
  return count ? { kind: "unfinished", count } : { kind: "ok" };
}

export function finish(s, now = Date.now()) {
  const { live, ...rest } = s;
  return {
    ...rest, endedAt: iso(now), updatedAt: iso(now),
    entries: s.entries.map((e) => (e.status === "todo" ? { ...e, status: e.sets.length ? "done" : "skipped" } : e)),
  };
}

export const setCount = (s) => s.entries.reduce((n, e) => n + e.sets.length, 0);

/** The newest note for an exercise in completed sessions, or null. */
export function lastNote(sessions, exerciseId) {
  const done = completed(sessions);
  for (let i = done.length - 1; i >= 0; i--) {
    const e = done[i].entries.find((x) => x.exerciseId === exerciseId && x.note);
    if (e) return e.note;
  }
  return null;
}

/** Move a session's start (History edit), keeping its duration. */
export function moveStart(s, startMs) {
  const dur = s.endedAt ? Date.parse(s.endedAt) - Date.parse(s.startedAt) : 0;
  return touch(s, { startedAt: iso(startMs), endedAt: s.endedAt ? iso(startMs + dur) : null });
}
