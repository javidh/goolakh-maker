// Places (D-010, D-011; contract/PLAN.md "Places and free style"; ui/places.md). Pure: what a place has, whether an
// exercise fits, how a planned slot resolves, a substitute's prescription, the editor's fit line.
//
// Place: { id, name (<= 24), ticked: [itemId] | null (null = every item, the migrated/fresh "Full gym"),
//          seen: [itemId] | null (null = every item), overrides: { plannedId: chosenId }, createdAt, updatedAt, lastUsedAt }

import { exerciseById } from "./plan.js";

export const NAME_MAX = 24;
const items = (plan) => plan.equipmentItems || [];
export const itemIds = (plan) => items(plan).map((i) => i.id);

/** Ticked ids (null = every item). */
export const tickedIds = (plan, place) => (place.ticked === null || place.ticked === undefined ? itemIds(plan) : place.ticked.slice());
const seenIds = (plan, place) => (place.seen === null || place.seen === undefined ? itemIds(plan) : place.seen);

/** Available items: ticked ∪ implies of ticked (one level) ∪ alwaysPresent ∪ ids the place hasn't seen. */
export function available(plan, place) {
  const out = new Set();
  const ticked = tickedIds(plan, place);
  const seen = new Set(seenIds(plan, place));
  for (const it of items(plan)) {
    if (ticked.includes(it.id)) { out.add(it.id); (it.implies || []).forEach((x) => out.add(x)); }
    if (it.alwaysPresent || !seen.has(it.id)) out.add(it.id);
  }
  return out;
}

/** Item ids an exercise lacks at a place (an unmet any-of group shows its first id). */
export function missing(ex, avail) {
  const out = [];
  for (const n of (ex && ex.needs) || []) {
    if (Array.isArray(n)) { if (!n.some((x) => avail.has(x))) out.push(n[0]); }
    else if (!avail.has(n)) out.push(n);
  }
  return out;
}

export const fits = (ex, avail) => missing(ex, avail).length === 0;

/**
 * Resolve a planned exercise at a place: override → planned if it fits → first fitting alternative → no fit.
 * Returns { plannedId, exerciseId, how: "override"|"planned"|"place"|"nofit", missing (planned's), fits (chosen's) }.
 */
export function resolveSlot(plan, place, plannedId, avail = available(plan, place)) {
  const planned = exerciseById(plan, plannedId);
  const miss = missing(planned, avail);
  const o = place && place.overrides && place.overrides[plannedId];
  const chosen = o && exerciseById(plan, o);
  if (chosen) return { plannedId, exerciseId: o, how: "override", missing: miss, fits: fits(chosen, avail) };
  if (!miss.length) return { plannedId, exerciseId: plannedId, how: "planned", missing: [], fits: true };
  for (const id of (planned && planned.alternatives) || []) {
    const alt = exerciseById(plan, id);
    if (alt && fits(alt, avail)) return { plannedId, exerciseId: id, how: "place", missing: miss, fits: true };
  }
  return { plannedId, exerciseId: plannedId, how: "nofit", missing: miss, fits: false };
}

/**
 * Prescription of a substitute in a slot (contract): sets and rest from the slot; type, reps, perSide from the slot
 * when the substitute's defaults have the same type and perSide, else from its defaults; start = its start.
 * null when the exercise has no defaults (minor-0 plan: the slot is used as is).
 */
export function prescription(slot, ex) {
  const d = ex && ex.defaults;
  if (!d) return null;
  const same = d.type === slot.type && !!d.perSide === !!slot.perSide;
  const src = same ? slot : d;
  return { exerciseId: ex.id, sets: slot.sets, type: src.type, reps: src.reps.slice(), restSeconds: slot.restSeconds, perSide: !!src.perSide, start: ex.start };
}

/** Free-style prescription: the exercise's defaults (null on a minor-0 plan). */
export function defaultsRx(ex) {
  const d = ex && ex.defaults;
  if (!d) return null;
  return { exerciseId: ex.id, sets: d.sets, type: d.type, reps: d.reps.slice(), restSeconds: d.restSeconds, perSide: !!d.perSide, start: ex.start };
}

/** Every slot of a workout resolved: [{ ...resolveSlot, slot, rx (substitute prescription | null) }]. */
export function resolveWorkout(plan, place, workout) {
  const avail = available(plan, place);
  return workout.exercises.map((slot) => {
    const r = resolveSlot(plan, place, slot.exerciseId, avail);
    const rx = r.exerciseId !== slot.exerciseId ? prescription(slot, exerciseById(plan, r.exerciseId)) : null;
    return { ...r, slot, rx };
  });
}

export const swapCount = (rows) => rows.filter((r) => r.how !== "planned").length;

/** Editor fit line over the distinct exercises of the given workouts (equipment only, overrides ignored). */
export function fitSummary(plan, place, workoutIds) {
  const ids = [...new Set(workoutIds.flatMap((w) => ((plan.workouts.find((x) => x.id === w) || {}).exercises || []).map((x) => x.exerciseId)))];
  const bare = { ...place, overrides: {} };
  const avail = available(plan, bare);
  const out = { total: ids.length, planned: 0, swapped: 0, noFit: 0 };
  for (const id of ids) {
    const how = resolveSlot(plan, bare, id, avail).how;
    if (how === "planned") out.planned++; else if (how === "place") out.swapped++; else out.noFit++;
  }
  return out;
}

/** Items of the plan this place hasn't seen (the "1 new" chip). */
export function unseen(plan, place) {
  if (place.seen === null || place.seen === undefined) return [];
  return itemIds(plan).filter((id) => !place.seen.includes(id));
}

/** Distinct eq-icon names of the ticked items, in equipment-list order. */
export function placeIcons(plan, place) {
  const t = tickedIds(plan, place);
  return [...new Set(items(plan).filter((i) => t.includes(i.id)).map((i) => i.icon || "other"))];
}

export const isAll = (plan, place) => { const t = tickedIds(plan, place); return itemIds(plan).every((id) => t.includes(id)); };
export const isNone = (plan, place) => tickedIds(plan, place).length === 0;

export function newPlace({ name, ticked = [], seen = null, now = Date.now(), id = "pl-" + now.toString(36) + Math.random().toString(36).slice(2, 6) }) {
  const t = new Date(now).toISOString();
  return { id, name: String(name).trim(), ticked: ticked === null ? null : ticked.slice(), seen: seen === null ? null : seen.slice(), overrides: {}, createdAt: t, updatedAt: t, lastUsedAt: t };
}

/** null when ok, else "empty" | "long" | "duplicate". */
export function nameProblem(places, name, ownId) {
  const n = String(name || "").trim();
  if (!n) return "empty";
  if (n.length > NAME_MAX) return "long";
  if (places.some((p) => p.id !== ownId && p.name.trim().toLowerCase() === n.toLowerCase())) return "duplicate";
  return null;
}

/** A preset's name, with " 2", " 3"… when taken. */
export function presetName(places, base) {
  const taken = (n) => places.some((p) => p.name.toLowerCase() === n.toLowerCase());
  if (!taken(base)) return base;
  let i = 2;
  while (taken(`${base} ${i}`)) i++;
  return `${base} ${i}`;
}
