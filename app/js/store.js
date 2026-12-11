// Local storage of the user's data (D-003): IndexedDB, else localStorage, else memory (nothing survives a reload).
// The whole state is one JSON document under one key. Schema version + migrations live here; pure apart from the
// backends, which take the browser objects as arguments so node tests can pass fakes.
//
// State (schema 3; weights in lb, D-008; places D-010): { schema, createdAt, sessions: [Session (log.js)],
//   activeSessionId (unfinished session | null), places: [Place (places.js)] (>= 1), currentPlaceId,
//   settings: null (first run -> #/welcome) | { units, theme, sound, vibrate, wake, createdAt, installHintShown,
//             persist, lastBackupAt, backupNagAt } }

import { KG_PER_LB } from "./format.js";

export const SCHEMA = 3; // 2 (D-008): set weights in lb; 3 (D-010): places, session kind
const KEY = "goolakh-state";

/** "Full gym": every item (ticked/seen null), the place a fresh install and the migration start with (D-010). */
export function fullGym(now = new Date(), overrides = {}) {
  const t = now.toISOString();
  return { id: "full-gym", name: "Full gym", ticked: null, seen: null, overrides: { ...overrides }, createdAt: t, updatedAt: t, lastUsedAt: t };
}

export function emptyState(now = new Date()) {
  const gym = fullGym(now);
  return { schema: SCHEMA, createdAt: now.toISOString(), sessions: [], activeSessionId: null, settings: null, places: [gym], currentPlaceId: gym.id };
}

export const DEFAULT_SETTINGS = {
  units: "lb", theme: "dark", sound: true, vibrate: true, wake: true, createdAt: null,
  installHintShown: false, persist: null, lastBackupAt: null, backupNagAt: null,
};

/** Merge a settings patch over the current settings (or the defaults on first save). */
export function withSettings(state, patch) {
  return { ...state, settings: { ...DEFAULT_SETTINGS, ...(state.settings || {}), ...patch } };
}

// migrations[n] turns a schema-n document into schema n+1. Schema 0 = anything saved before a schema field existed.
const migrations = {
  0: (d) => ({ ...emptyState(), ...d, sessions: Array.isArray(d.sessions) ? d.sessions : [], settings: d.settings || null, schema: 1 }),
  // 1 -> 2 (D-008): weights were kg, now lb (full precision, so kg display shows the same numbers); a user who
  // never chose units moves to the new default, lb.
  1: (d) => ({
    ...d, schema: 2,
    settings: d.settings ? { ...d.settings, units: d.settings.units || "lb" } : null,
    sessions: d.sessions.map((s) => ({ ...s, entries: (s.entries || []).map((e) => ({ ...e,
      sets: (e.sets || []).map((x) => ({ ...x, weight: typeof x.weight === "number" ? x.weight / KG_PER_LB : x.weight })) })) })),
  }),
  // 2 -> 3 (D-010): "Full gym" (every item, current) holds the old global swaps as its overrides; sessions get a kind.
  2: (d) => {
    const { swaps, ...settings } = d.settings || {};
    const gym = fullGym(new Date(), swaps && typeof swaps === "object" ? swaps : {});
    return {
      ...d, schema: 3, settings: d.settings ? settings : null, places: [gym], currentPlaceId: gym.id,
      sessions: d.sessions.map((s) => ({ ...s, kind: s.kind || "plan",
        entries: (s.entries || []).map((e) => ({ ...e, how: e.how || (e.exerciseId === e.plannedId ? "planned" : "swap") })) })),
    };
  },
};

export class NewerDataError extends Error {}

/** Bring a stored document up to SCHEMA. null/undefined -> empty state. Throws NewerDataError for a newer schema. */
export function migrate(doc) {
  if (doc === null || doc === undefined) return emptyState();
  if (typeof doc !== "object" || Array.isArray(doc)) throw new Error("stored data is not an object");
  let d = { ...doc };
  let v = Number.isInteger(d.schema) ? d.schema : 0;
  if (v > SCHEMA) throw new NewerDataError(`data is from a newer app (schema ${v} > ${SCHEMA}); update the app`);
  while (v < SCHEMA) { d = migrations[v](d); v = d.schema; }
  return d;
}

/** Problems with a (migrated) state; empty means usable. */
export function validateState(s) {
  const bad = [];
  if (!s || typeof s !== "object") return ["not an object"];
  if (s.schema !== SCHEMA) bad.push(`schema ${s.schema}`);
  if (s.settings !== null && (typeof s.settings !== "object" || Array.isArray(s.settings))) bad.push("settings");
  if (!Array.isArray(s.places) || !s.places.length) bad.push("no places");
  else {
    if (s.places.some((p) => !p || typeof p.id !== "string" || typeof p.name !== "string" || !p.overrides || typeof p.overrides !== "object")) bad.push("place fields");
    if (!s.places.some((p) => p && p.id === s.currentPlaceId)) bad.push("current place missing");
  }
  if (!Array.isArray(s.sessions)) return [...bad, "sessions not a list"];
  const ids = new Set();
  s.sessions.forEach((x, i) => {
    const at = `session ${i + 1}`;
    if (!x || typeof x.id !== "string" || !x.id) return bad.push(`${at} id`);
    if (ids.has(x.id)) bad.push(`${at} duplicate id`);
    ids.add(x.id);
    if (x.kind === "free" ? x.workoutId !== null : typeof x.workoutId !== "string") bad.push(`${at} workoutId`);
    if (typeof x.startedAt !== "string" || isNaN(Date.parse(x.startedAt))) bad.push(`${at} startedAt`);
    if (!Array.isArray(x.entries)) return bad.push(`${at} entries`);
    x.entries.forEach((e, j) => {
      if (!e || typeof e.exerciseId !== "string" || !Array.isArray(e.sets)) bad.push(`${at} entry ${j + 1}`);
    });
  });
  return bad;
}

// ---- backends: { kind, get(): Promise<doc|null>, set(doc): Promise<void> }

export function memoryBackend() {
  let v = null;
  return { kind: "memory", get: async () => (v === null ? null : JSON.parse(v)), set: async (d) => { v = JSON.stringify(d); } };
}

export function localStorageBackend(ls) {
  return {
    kind: "localStorage",
    get: async () => { const t = ls.getItem(KEY); return t === null ? null : JSON.parse(t); },
    set: async (d) => { ls.setItem(KEY, JSON.stringify(d)); },
  };
}

export function indexedDBBackend(idb, name = "goolakh") {
  const open = () => new Promise((res, rej) => {
    const r = idb.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error("IndexedDB blocked"));
  });
  let dbp = null;
  const db = () => (dbp ||= open().catch((e) => { dbp = null; throw e; }));
  const tx = (mode, fn) => db().then((d) => new Promise((res, rej) => {
    const t = d.transaction("kv", mode);
    const req = fn(t.objectStore("kv"));
    t.oncomplete = () => res(req.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error("aborted"));
  }));
  return {
    kind: "indexedDB",
    get: async () => { const v = await tx("readonly", (s) => s.get(KEY)); return v === undefined ? null : v; },
    set: (d) => tx("readwrite", (s) => s.put(d, KEY)).then(() => {}),
  };
}

/** The best backend this browser offers; probes IndexedDB with a real read (private modes can refuse it). */
export async function openBackend(g = globalThis) {
  if (g.indexedDB) {
    try { const b = indexedDBBackend(g.indexedDB); await b.get(); return b; } catch (e) { /* fall through */ }
  }
  try {
    const ls = g.localStorage;
    if (ls) { ls.setItem(KEY + "-probe", "1"); ls.removeItem(KEY + "-probe"); return localStorageBackend(ls); }
  } catch (e) { /* fall through */ }
  return memoryBackend();
}

/** Load + migrate. A migrated document is written back so the next load is plain. */
export async function loadState(backend) {
  const raw = await backend.get();
  const s = migrate(raw);
  if (raw && raw.schema !== s.schema) await backend.set(s);
  return s;
}

export async function saveState(backend, state) {
  const problems = validateState(state);
  if (problems.length) throw new Error("refusing to save bad state: " + problems.join(", "));
  await backend.set(state);
}

/**
 * Ask the browser not to evict our data. Returns "persisted" (already or just granted), "denied" (asked, refused:
 * Safari may still keep it, more so for a home-screen app) or "unsupported".
 */
export async function requestPersist(nav = globalThis.navigator) {
  const st = nav && nav.storage;
  if (!st || !st.persist) return "unsupported";
  try {
    if (st.persisted && (await st.persisted())) return "persisted";
    return (await st.persist()) ? "persisted" : "denied";
  } catch (e) {
    return "unsupported";
  }
}

// ---- state helpers (pure)

export const activeSession = (s) => s.sessions.find((x) => x.id === s.activeSessionId) || null;

/** Insert or replace a session; an unfinished one becomes active, a finished one clears it. */
export function putSession(state, session) {
  const i = state.sessions.findIndex((x) => x.id === session.id);
  const sessions = i < 0 ? [...state.sessions, session] : state.sessions.map((x, j) => (j === i ? session : x));
  return {
    ...state, sessions,
    activeSessionId: session.endedAt ? (state.activeSessionId === session.id ? null : state.activeSessionId) : session.id,
  };
}

export function deleteSession(state, id) {
  return { ...state, sessions: state.sessions.filter((x) => x.id !== id), activeSessionId: state.activeSessionId === id ? null : state.activeSessionId };
}

// ---- places (D-010; place logic in places.js)

export const currentPlace = (s) => s.places.find((p) => p.id === s.currentPlaceId) || s.places[0];
export const placeById = (s, id) => s.places.find((p) => p.id === id) || null;

/** Insert or replace a place (does not change the current place). */
export function putPlace(state, place) {
  const i = state.places.findIndex((p) => p.id === place.id);
  return { ...state, places: i < 0 ? [...state.places, place] : state.places.map((p, j) => (j === i ? place : p)) };
}

export function setCurrentPlace(state, id, now = Date.now()) {
  if (!placeById(state, id)) return state;
  const t = new Date(now).toISOString();
  return { ...state, currentPlaceId: id, places: state.places.map((p) => (p.id === id ? { ...p, lastUsedAt: t } : p)) };
}

/** Delete a place; never the last one. Deleting the current one makes the most recently used remaining one current. */
export function removePlace(state, id) {
  if (state.places.length < 2 || !placeById(state, id)) return state;
  const places = state.places.filter((p) => p.id !== id);
  const cur = state.currentPlaceId !== id ? state.currentPlaceId
    : places.slice().sort((a, b) => String(b.lastUsedAt || "").localeCompare(String(a.lastUsedAt || "")))[0].id;
  return { ...state, places, currentPlaceId: cur };
}

/** Set (chosenId) or clear (null, "Back to auto") a place's override for a planned exercise. */
export function setOverride(state, placeId, plannedId, chosenId) {
  return { ...state, places: state.places.map((p) => {
    if (p.id !== placeId) return p;
    const overrides = { ...p.overrides };
    if (chosenId) overrides[plannedId] = chosenId; else delete overrides[plannedId];
    return { ...p, overrides };
  }) };
}
