// Session model + workout flow (ui/workout.md, ui/logic-for-ui.md "Session and set", D-010 places + free style).
// Pure: every function returns a new session and never mutates its input. Times are epoch ms in, ISO strings in the
// stored record.
//
// Session: { id, kind: "plan"|"free", workoutId (null for free), week, placeId, placeName (snapshot), startedAt,
//   endedAt|null, updatedAt, note, suggested + groups (free: group ids),
//   entries: [{ slot, plannedId, exerciseId, how: "planned"|"place"|"override"|"swap"|"free"|"nofit",
//               rx (prescription used when it isn't the workout slot: substitutes and free style) | null,
//               status: "todo"|"done"|"skipped", extra (added sets), note,
//               sets: [{ weight (lb)|null, reps|null, seconds|null, loggedAt }] }],   (in done order; a swap with
//               logged sets splits the slot into two entries)
//   live: { step: "warmup"|"cooldown"|"choose" (free style, D-013)|entryIndex, warmup: [bool], cooldown: [bool],
//           restEndsAt (ms)|null, restTotal (s), lastLogAt (ms),
//           open: { groupId: bool } (free: Choose-step accordions), doneOpen (free: done list expanded, D-014) } }   (only while in progress; removed by finish)

import { exerciseById, workoutById } from "./plan.js";
import { completed } from "./schedule.js";
import { resolveWorkout, resolveSlot, prescription, defaultsRx } from "./places.js";

export const makeId = (now = Date.now()) => now.toString(36) + "-" + Math.random().toString(36).slice(2, 8);
const iso = (ms) => new Date(ms).toISOString();
const MAX_REST = 600;
const DOUBLE_TAP_MS = 600;

const ANYWHERE = { id: null, name: null, ticked: null, seen: null, overrides: {} };
const newEntry = (slot, plannedId, exerciseId, how, rx) => ({ slot, plannedId, exerciseId, how, rx: rx || null, status: "todo", extra: 0, sets: [], note: "" });

/** A plan session, resolved for the place (override → planned → first fitting alternative → no fit). */
export function newSession(plan, workoutId, { now = Date.now(), week = 1, id = makeId(now), place = ANYWHERE } = {}) {
  const w = workoutById(plan, workoutId);
  if (!w) throw new Error(`unknown workout ${workoutId}`);
  return {
    id, kind: "plan", workoutId, week, placeId: place.id, placeName: place.name, startedAt: iso(now), endedAt: null, updatedAt: iso(now), note: "",
    entries: resolveWorkout(plan, place, w).map((r, slot) => newEntry(slot, r.plannedId, r.exerciseId, r.how, r.rx)),
    live: { step: "warmup", warmup: w.warmup.map(() => false), cooldown: w.cooldown.map(() => false), restEndsAt: null, restTotal: 0, lastLogAt: 0 },
  };
}

/** A free-style session (D-013): no moves yet, on the Choose step; moves are appended as they are chosen. */
export function newFreeSession(plan, { now = Date.now(), id = makeId(now), place = ANYWHERE } = {}) {
  return {
    id, kind: "free", workoutId: null, week: null, placeId: place.id, placeName: place.name,
    startedAt: iso(now), endedAt: null, updatedAt: iso(now), note: "", entries: [],
    live: { step: "choose", warmup: [], cooldown: [], restEndsAt: null, restTotal: 0, lastLogAt: 0, open: {}, doneOpen: false },
  };
}

/** Free style: an accidental session (no move chosen, nothing logged) is deleted silently on leave. */
export const isEmptyFree = (s) => s.kind === "free" && !s.entries.length;

/** Free style: start a move (its library defaults); a running rest keeps running. */
export function chooseMove(plan, s, exerciseId) {
  const slot = s.entries.reduce((m, e) => Math.max(m, e.slot + 1), 0);
  const e = newEntry(slot, exerciseId, exerciseId, "free", defaultsRx(exerciseById(plan, exerciseId)));
  return touch(s, { entries: [...s.entries, e], live: { ...s.live, step: s.entries.length } });
}

/**
 * Free style "one more set" (D-014, any done-list row): entry i becomes current with exactly one set left to log
 * (one more than logged, also for a move ended early); logging it returns to Choose. A running rest keeps running.
 */
export function oneMoreSet(plan, s, i) {
  const e = s.entries[i];
  if (!e || !e.sets.length) return s;
  const more = e.sets.length + 1 - plannedSets(plan, s, i);
  const out = withEntry(s, i, (x) => ({ ...x, extra: (x.extra || 0) + more, status: "todo" }));
  return withLive(out, { step: i });
}

/** Free style: the done list's Show all / Show less (session state, D-014). */
export const setDoneOpen = (s, open) => withLive(s, { doneOpen: !!open });

/** Free style "Done with this move": ends it with its sets, no rest, back to Choose. */
export function doneWithMove(s, i) {
  const out = withEntry(s, i, (e) => ({ ...e, status: e.sets.length ? "done" : "skipped" }));
  return withLive(out, { step: "choose", restEndsAt: null });
}

const touch = (s, extra = {}) => ({ ...s, ...extra, updatedAt: new Date().toISOString() });
const withLive = (s, patch) => touch(s, { live: { ...s.live, ...patch } });

function withEntry(s, i, fn) {
  if (!s.entries[i]) throw new Error(`no entry ${i}`);
  return touch(s, { entries: s.entries.map((e, j) => (j === i ? fn(e) : e)) });
}

/** The prescription for an entry ({ exerciseId, sets, type, reps, restSeconds, start, perSide }): its rx, else the slot. */
export function slotOf(plan, s, i) {
  const e = s.entries[i];
  if (e && e.rx) return e.rx;
  const w = s.workoutId ? workoutById(plan, s.workoutId) : null;
  return (w && e && w.exercises[e.slot]) || null;
}

const workoutSlot = (plan, s, e) => { const w = s.workoutId ? workoutById(plan, s.workoutId) : null; return (w && w.exercises[e.slot]) || null; };

/** The prescription for doing exerciseId in entry e's place: free → its defaults; plan → substitute rule (null = slot). */
function rxFor(plan, s, e, exerciseId) {
  const ex = exerciseById(plan, exerciseId);
  if (s.kind === "free") return defaultsRx(ex);
  const slot = workoutSlot(plan, s, e);
  return slot && slot.exerciseId !== exerciseId ? prescription(slot, ex) : null;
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

const lastStep = (s) => (s.kind === "free" ? "choose" : "cooldown");

/** The step after entry i: the next todo entry after it, else the first todo entry, else the cooldown; free: Choose. */
function nextStep(s, i) {
  if (s.kind === "free") return "choose";
  const order = [...s.entries.keys()];
  const after = order.slice(i + 1).concat(order.slice(0, i + 1));
  const n = after.find((j) => s.entries[j].status === "todo");
  return n === undefined ? lastStep(s) : n;
}

/**
 * Log a set on the current entry. Returns { session, next: "rest" | "advance" | "cooldown" | "choose" | "ignored" }.
 * A second tap within 600 ms is ignored. Rest uses the slot's restSeconds, except after the very last set of a plan
 * workout (free style keeps it: the rest panel shows before the Add exercise / Finish state).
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
  if (step === "choose") return { session: withLive(out, { ...rest, step }), next: "choose" };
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
 * Replace the exercise of entry i. No sets yet: the entry's exercise changes. With sets: the entry is marked done
 * with its sets and a new entry for the same slot follows it (the change applies from the current set on).
 */
function replaceExercise(plan, s, i, exerciseId, how) {
  if (!exerciseById(plan, exerciseId)) throw new Error(`unknown exercise ${exerciseId}`);
  const e = s.entries[i];
  const h = s.kind === "free" ? "free" : exerciseId === e.plannedId && how === "override" ? "planned" : how;
  const rx = rxFor(plan, s, e, exerciseId);
  if (!e.sets.length) return withEntry(s, i, (x) => ({ ...x, exerciseId, how: h, rx, status: "todo" }));
  const entries = s.entries.slice();
  entries.splice(i, 1, { ...e, status: "done" }, { ...newEntry(e.slot, e.plannedId, exerciseId, h, rx) });
  const step = s.live && typeof s.live.step === "number" && s.live.step > i ? s.live.step + 1 : i + 1;
  return touch(s, { entries, live: s.live && { ...s.live, step } });
}

/** Easier/harder swap (ui/workout.md §4). */
export const swapExercise = (plan, s, i, exerciseId) => replaceExercise(plan, s, i, exerciseId, "swap");

/** "Pick another" (places.md §Override): the user's choice for this planned slot. */
export const pickExercise = (plan, s, i, exerciseId) => replaceExercise(plan, s, i, exerciseId, "override");

/** Place changed mid-workout: entries with 0 sets and still todo re-resolve; the session takes the new place. */
export function applyPlace(plan, s, place) {
  const entries = s.entries.map((e) => {
    if (s.kind === "free" || e.sets.length || e.status !== "todo") return e;
    const r = resolveSlot(plan, place, e.plannedId);
    return { ...e, exerciseId: r.exerciseId, how: r.how, rx: rxFor(plan, s, e, r.exerciseId) };
  });
  return touch(s, { entries, placeId: place.id, placeName: place.name });
}

/** Remove an entry (free style "Remove this move", 0 sets): plan sessions stay on the same exercise; free → Choose. */
export function removeEntry(s, i) {
  const entries = s.entries.filter((_, j) => j !== i);
  let step = s.live.step;
  if (s.kind === "free") step = "choose";
  else if (typeof step === "number") {
    if (step > i) step -= 1;
    else if (step === i) {
      const n = entries.findIndex((e, j) => j >= i && e.status === "todo");
      const any = entries.findIndex((e) => e.status === "todo");
      step = n >= 0 ? n : any >= 0 ? any : lastStep(s);
    }
  }
  return touch(s, { entries, live: { ...s.live, step } });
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
  if (s.kind === "free") return { kind: "ok" }; // free style: unlogged exercises are dropped, never "not done"
  const count = s.entries.filter((e) => e.status === "todo" && !e.sets.length).length;
  return count ? { kind: "unfinished", count } : { kind: "ok" };
}

export function finish(s, now = Date.now()) {
  const { live, ...rest } = s;
  return {
    ...rest, endedAt: iso(now), updatedAt: iso(now),
    entries: s.entries.filter((e) => s.kind !== "free" || e.sets.length)
      .map((e) => (e.status === "todo" ? { ...e, status: e.sets.length ? "done" : "skipped" } : e)),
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
