// Free style (D-010, D-011; contract/PLAN.md "Places and free style"; ui/free-style.md). Pure: suggested muscle group,
// a group's exercise list, the next move (D-013), search, the override picker's sections.

import { available, fits, missing } from "./places.js";
import { exerciseById } from "./plan.js";
import { completed } from "./schedule.js";
import { MUSCLE_NAMES } from "./muscles.js";

const H = 3600000;
const groupsOf = (plan) => plan.muscleGroups || [];
const inGroup = (g, muscles) => muscles.some((m) => g.muscles.includes(m));

/** Map groupId -> { sets7, last (ms | null) } from completed sessions of every kind. */
export function credits(plan, sessions, now) {
  const out = new Map(groupsOf(plan).map((g) => [g.id, { sets7: 0, last: null }]));
  for (const s of completed(sessions)) {
    const end = Date.parse(s.endedAt);
    const recent = now - end <= 7 * 24 * H;
    for (const e of s.entries) {
      const n = e.sets.length;
      const ex = exerciseById(plan, e.exerciseId);
      if (!n || !ex) continue;
      for (const g of groupsOf(plan)) {
        const c = out.get(g.id);
        if (inGroup(g, ex.primary)) {
          if (recent) c.sets7 += n;
          if (c.last === null || end > c.last) c.last = end;
        } else if (inGroup(g, ex.secondary || []) && recent) c.sets7 += n * 0.5;
      }
    }
  }
  return out;
}

/** Group ids with at least one exercise that fits the place and has a primary muscle in the group, plan order. */
export function groups(plan, place) {
  const avail = available(plan, place);
  return groupsOf(plan).filter((g) => plan.exercises.some((e) => inGroup(g, e.primary) && fits(e, avail))).map((g) => g.id);
}

/** { id, allRecovering, order } (contract "Suggested muscle group"). */
export function suggestGroup(plan, place, sessions, now) {
  const cr = credits(plan, sessions, now);
  const cands = groups(plan, place).map((id) => {
    const g = groupsOf(plan).find((x) => x.id === id);
    const c = cr.get(id);
    return { id, i: groupsOf(plan).indexOf(g), fill: c.sets7 / g.weeklySets, last: c.last, readyAt: c.last === null ? -Infinity : c.last + g.recoveryHours * H };
  });
  const ready = cands.filter((c) => c.readyAt <= now)
    .sort((a, b) => a.fill - b.fill || (a.last ?? -Infinity) - (b.last ?? -Infinity) || a.i - b.i);
  const waiting = cands.filter((c) => c.readyAt > now).sort((a, b) => a.readyAt - b.readyAt || a.i - b.i);
  const order = [...ready, ...waiting].map((c) => c.id);
  return { id: order[0] || null, allRecovering: ready.length === 0 && order.length > 0, order };
}

/** A group's fitting exercises: (level > phase) last, compound first, level ascending, file order. */
export function groupExercises(plan, place, groupId, phaseNumber = 1) {
  const g = groupsOf(plan).find((x) => x.id === groupId);
  if (!g) return [];
  const avail = available(plan, place);
  return plan.exercises.map((e, i) => ({ e, i }))
    .filter(({ e }) => inGroup(g, e.primary) && fits(e, avail))
    .sort((a, b) => ((a.e.level || 1) > phaseNumber) - ((b.e.level || 1) > phaseNumber) ||
      (a.e.kind === "isolation") - (b.e.kind === "isolation") || (a.e.level || 1) - (b.e.level || 1) || a.i - b.i)
    .map(({ e }) => e.id);
}

/**
 * The free-style next move (D-013, ui/logic-for-ui.md "Free-style next move"): rank groups with the live session
 * credited as if it ended now; in rank order, the first move of the group's list not already in the session; if every
 * move is in it, the rank-1 group's first move. allRecovering comes from completed sessions only.
 * Returns { exerciseId, groupId, allRecovering } (exerciseId null only when nothing fits anywhere).
 */
export function nextMove(plan, place, sessions, live, now, phaseNumber = 1) {
  const others = (sessions || []).filter((x) => !live || x.id !== live.id);
  const asEnded = live ? [...others, { ...live, endedAt: new Date(now).toISOString() }] : others;
  const order = suggestGroup(plan, place, asEnded, now).order;
  const inSession = new Set(((live && live.entries) || []).map((e) => e.exerciseId));
  const allRecovering = suggestGroup(plan, place, others, now).allRecovering;
  for (const g of order) {
    const id = groupExercises(plan, place, g, phaseNumber).find((x) => !inSession.has(x));
    if (id) return { exerciseId: id, groupId: g, allRecovering };
  }
  const g = order[0] || null;
  return { exerciseId: g ? groupExercises(plan, place, g, phaseNumber)[0] || null : null, groupId: g, allRecovering };
}

/** Choose-step list (D-013): every fitting move once, under the group of its first primary muscle, groups in plan order. */
export function movesByGroup(plan, place, phaseNumber = 1) {
  const home = (e) => { const g = groupsOf(plan).find((x) => x.muscles.includes(e.primary[0])); return g ? g.id : null; };
  return groupsOf(plan).map((g) => ({ id: g.id, name: g.name, ids: groupExercises(plan, place, g.id, phaseNumber).filter((id) => home(exerciseById(plan, id)) === g.id) }))
    .filter((g) => g.ids.length);
}

// ---- search
export const fold = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const words = (texts) => texts.flatMap((t) => fold(t).split(/[^a-z0-9]+/)).filter(Boolean);
const muscleWords = (ids) => words(ids.flatMap((m) => [m, MUSCLE_NAMES[m] || m]));

function fields(plan, ex) {
  const g = groupsOf(plan).filter((x) => inGroup(x, ex.primary)).map((x) => x.name);
  const eq = (plan.equipmentItems || []).filter((it) => (ex.needs || []).flat().includes(it.id)).map((it) => it.name);
  return [words([ex.name, ...(ex.aliases || [])]), muscleWords(ex.primary), muscleWords(ex.secondary || []), words([...g, ...eq])];
}

/** Rank 0 name/aliases, 1 + primary muscles, 2 + secondary, 3 + group/equipment names; -1 no match. */
function rank(plan, ex, q) {
  const f = fields(plan, ex);
  for (let r = 0; r < f.length; r++) {
    const pool = f.slice(0, r + 1).flat();
    if (q.every((w) => pool.some((x) => x.startsWith(w)))) return r;
  }
  return -1;
}

/** Search the whole library: { fits: [id], other: [id] }, each ranked then in file order. */
export function search(plan, place, query) {
  const q = words([query]);
  if (!q.length) return { fits: [], other: [] };
  const avail = available(plan, place);
  const hits = plan.exercises.map((e, i) => ({ e, i, r: rank(plan, e, q) })).filter((x) => x.r >= 0).sort((a, b) => a.r - b.r || a.i - b.i);
  return { fits: hits.filter((x) => fits(x.e, avail)).map((x) => x.e.id), other: hits.filter((x) => !fits(x.e, avail)).map((x) => x.e.id) };
}

/** Override picker sections (ui/places.md "Override"): ALTERNATIVES with fit flags, SAME MUSCLES (fitting). */
export function pickFor(plan, place, plannedId) {
  const avail = available(plan, place);
  const planned = exerciseById(plan, plannedId);
  const ids = [plannedId, ...((planned && planned.alternatives) || [])].filter((id) => exerciseById(plan, id));
  const alternatives = ids.map((id) => { const e = exerciseById(plan, id); return { id, fits: fits(e, avail), missing: missing(e, avail) }; });
  const same = planned ? plan.exercises.filter((e) => !ids.includes(e.id) && fits(e, avail) && e.primary.some((m) => planned.primary.includes(m))).map((e) => e.id) : [];
  return { alternatives, same };
}

/** The single group every done exercise of a session has a primary muscle in, else null (History row). */
export function sessionGroup(plan, s) {
  const exs = s.entries.filter((e) => e.sets.length).map((e) => exerciseById(plan, e.exerciseId)).filter(Boolean);
  if (!exs.length) return null;
  const g = groupsOf(plan).find((x) => exs.every((e) => inGroup(x, e.primary)));
  return g ? g.id : null;
}

export const groupName = (plan, id) => { const g = groupsOf(plan).find((x) => x.id === id); return g ? g.name : ""; };
export const groupMuscles = (plan, id) => { const g = groupsOf(plan).find((x) => x.id === id); return g ? g.muscles.slice() : []; };

/**
 * The Choose step's done list (ui/free-style.md §Done list, D-014): indices of entries with >= 1 logged set, oldest
 * -> newest. Collapsed (s.live.doneOpen false) to the newest 3, or 2 on a compact viewport (< 700 high).
 * Returns { rows, total, collapsible }.
 */
export function doneList(s, { compact = false } = {}) {
  const all = [];
  s.entries.forEach((e, i) => { if (e.sets.length) all.push(i); });
  const max = compact ? 2 : 3;
  const open = !!(s.live && s.live.doneOpen);
  return { rows: open ? all : all.slice(-max), total: all.length, collapsible: all.length > max };
}
