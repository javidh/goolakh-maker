import test from "node:test";
import assert from "node:assert/strict";
import { currentPlace, putPlace, removePlace, setCurrentPlace, setOverride, migrate, emptyState, SCHEMA, validateState, memoryBackend, localStorageBackend, openBackend, loadState, saveState, requestPersist, putSession, withSettings, deleteSession, activeSession, NewerDataError } from "../../app/js/store.js";
import { done } from "./helpers.mjs";

class FakeLS {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}

test("migrate: null -> empty; schema 0 (no field) -> current; newer -> error", () => {
  assert.equal(migrate(null).schema, SCHEMA);
  const old = migrate({ sessions: [done("1", "A", "2026-01-05T10:00:00Z")] });
  assert.equal(old.schema, SCHEMA);
  assert.equal(old.sessions.length, 1);
  assert.equal(old.activeSessionId, null);
  assert.deepEqual(validateState(old), []);
  assert.throws(() => migrate({ schema: SCHEMA + 1 }), NewerDataError);
});

test("validateState catches broken data", () => {
  const s = emptyState();
  s.sessions = [done("1", "A", "2026-01-05T10:00:00Z"), done("1", "A", "x")];
  const bad = validateState(s);
  assert.ok(bad.some((m) => /duplicate/.test(m)));
  assert.ok(bad.some((m) => /startedAt/.test(m)));
});

test("localStorage backend round trip, and a migrated doc is written back", async () => {
  const ls = new FakeLS();
  const b = localStorageBackend(ls);
  ls.setItem("goolakh-state", JSON.stringify({ sessions: [] }));
  const s = await loadState(b);
  assert.equal(s.schema, SCHEMA);
  assert.equal(JSON.parse(ls.getItem("goolakh-state")).schema, SCHEMA);
  const s2 = putSession(s, done("1", "A", "2026-01-05T10:00:00Z"));
  await saveState(b, s2);
  assert.equal((await loadState(localStorageBackend(ls))).sessions.length, 1);
});

test("saveState refuses bad state", async () => {
  await assert.rejects(saveState(memoryBackend(), { schema: SCHEMA, settings: null, sessions: "no" }), /bad state/);
});

test("openBackend: localStorage when there is no IndexedDB; memory when nothing works", async () => {
  assert.equal((await openBackend({ localStorage: new FakeLS() })).kind, "localStorage");
  const broken = { setItem() { throw new Error("quota"); } };
  assert.equal((await openBackend({ localStorage: broken })).kind, "memory");
  const badIdb = { open() { throw new Error("no idb"); } };
  assert.equal((await openBackend({ indexedDB: badIdb, localStorage: new FakeLS() })).kind, "localStorage");
});

test("requestPersist statuses", async () => {
  assert.equal(await requestPersist({}), "unsupported");
  assert.equal(await requestPersist({ storage: { persisted: async () => true, persist: async () => false } }), "persisted");
  assert.equal(await requestPersist({ storage: { persisted: async () => false, persist: async () => true } }), "persisted");
  assert.equal(await requestPersist({ storage: { persisted: async () => false, persist: async () => false } }), "denied");
});

test("empty state has no settings (-> welcome); defaults fill in once saved", () => {
  const s = emptyState();
  assert.equal(s.settings, null);
  const t = withSettings(s, { units: "kg" });
  assert.equal(t.settings.units, "kg");
  assert.equal(t.settings.theme, "dark");
  assert.equal(t.settings.sound, true);
  assert.equal(t.settings.swaps, undefined, "swaps moved to places (schema 3, D-010)");
});

test("putSession tracks the active session; deleteSession", () => {
  let s = emptyState();
  const a = { ...done("1", "A", "2026-01-05T10:00:00Z"), endedAt: null };
  s = putSession(s, a);
  assert.equal(activeSession(s).id, "1");
  s = putSession(s, { ...a, endedAt: "2026-01-05T11:00:00Z" });
  assert.equal(s.activeSessionId, null);
  assert.equal(s.sessions.length, 1);
  s = deleteSession(s, "1");
  assert.equal(s.sessions.length, 0);
});

// D-008: schema 2 stores weights in lb. Data saved by schema 1 (kg) is converted on load.
test("migrate schema 1 (kg) -> 2 (lb): weights converted at full precision, kg display unchanged", async () => {
  const { toDisplay } = await import("../../app/js/format.js");
  const v1 = { schema: 1, createdAt: "2026-01-01T00:00:00.000Z", activeSessionId: null, settings: { units: "kg", theme: "dark", swaps: {} },
    sessions: [done("1", "A", "2026-01-05T10:00:00Z", [[{ weight: 12, reps: 10 }, { weight: 42.5, reps: 8 }], [{ seconds: 30 }]])] };
  const m = migrate(v1);
  assert.equal(m.schema, SCHEMA);
  const [a, b] = m.sessions[0].entries[0].sets;
  assert.ok(Math.abs(a.weight - 12 / 0.45359237) < 1e-9);
  assert.equal(toDisplay(a.weight, "kg"), 12);
  assert.equal(toDisplay(b.weight, "kg"), 42.5);
  assert.equal(m.sessions[0].entries[1].sets[0].weight, null, "bodyweight/time sets stay null");
  assert.equal(m.settings.units, "kg", "a user who chose kg keeps kg");
  assert.equal(v1.sessions[0].entries[0].sets[0].weight, 12, "input not mutated");
});

test("a schema-1 user who never picked units gets lb; new users default to lb", () => {
  const m = migrate({ schema: 1, sessions: [], settings: { theme: "dark" }, activeSessionId: null });
  assert.equal(m.settings.units, "lb");
  assert.equal(withSettings(emptyState(), {}).settings.units, "lb");
});

// D-010: schema 3 adds places. Migration/fresh install create "Full gym" (every item: ticked null) as current; the old
// global "use every time" swaps become Full gym's overrides; sessions become kind "plan".
test("fresh state has one current place, Full gym, with every item", () => {
  const s = emptyState(new Date("2026-12-09T10:00:00Z"));
  assert.equal(s.places.length, 1);
  assert.equal(s.places[0].name, "Full gym");
  assert.equal(s.places[0].ticked, null);
  assert.equal(currentPlace(s).id, s.places[0].id);
  assert.deepEqual(validateState(s), []);
});

test("migrate schema 2 -> 3: swaps move into Full gym, sessions get kind plan", () => {
  const v2 = { schema: 2, createdAt: "2026-01-01T00:00:00.000Z", activeSessionId: null,
    settings: { units: "lb", theme: "dark", swaps: { "goblet-squat": "leg-press" } }, sessions: [done("1", "A", "2026-01-05T10:00:00Z")] };
  const m = migrate(v2);
  assert.equal(m.schema, 3);
  assert.equal(m.places.length, 1);
  assert.deepEqual(m.places[0].overrides, { "goblet-squat": "leg-press" });
  assert.equal(m.places[0].ticked, null);
  assert.equal(m.currentPlaceId, m.places[0].id);
  assert.equal(m.settings.swaps, undefined);
  assert.equal(m.sessions[0].kind, "plan");
  assert.deepEqual(validateState(m), []);
  assert.deepEqual(v2.settings.swaps, { "goblet-squat": "leg-press" }, "input not mutated");
  const fresh = migrate({ schema: 2, sessions: [], settings: null, activeSessionId: null });
  assert.deepEqual(fresh.places[0].overrides, {});
});

test("validateState: free sessions have no workout id; places must exist and the current one too", () => {
  const s = emptyState();
  s.sessions = [{ ...done("1", null, "2026-01-05T10:00:00Z"), kind: "free" }];
  assert.deepEqual(validateState(s), []);
  assert.ok(validateState({ ...s, sessions: [done("2", null, "2026-01-05T10:00:00Z")] }).some((m) => /workoutId/.test(m)));
  assert.ok(validateState({ ...s, places: [] }).some((m) => /place/.test(m)));
  assert.ok(validateState({ ...s, currentPlaceId: "nope" }).some((m) => /current place/.test(m)));
});

test("place helpers: put, current, override, remove (current -> most recently used; never the last one)", () => {
  let s = emptyState(new Date("2026-12-01T10:00:00Z"));
  const gym = currentPlace(s);
  const home = { id: "home", name: "Home", ticked: [], seen: [], overrides: {}, createdAt: "2026-12-02T10:00:00.000Z", updatedAt: "2026-12-02T10:00:00.000Z", lastUsedAt: "2026-12-02T10:00:00.000Z" };
  const hotel = { ...home, id: "hotel", name: "Hotel", lastUsedAt: "2026-12-03T10:00:00.000Z" };
  s = putPlace(putPlace(s, home), hotel);
  assert.equal(s.places.length, 3);
  assert.equal(currentPlace(s).id, gym.id, "a new place doesn't become current by itself");
  s = setCurrentPlace(s, "home", Date.parse("2026-12-05T10:00:00Z"));
  assert.equal(currentPlace(s).id, "home");
  assert.equal(currentPlace(s).lastUsedAt, "2026-12-05T10:00:00.000Z");
  s = setOverride(s, "home", "barbell-bench-press", "push-up");
  assert.deepEqual(currentPlace(s).overrides, { "barbell-bench-press": "push-up" });
  s = setOverride(s, "home", "barbell-bench-press", null);
  assert.deepEqual(currentPlace(s).overrides, {});
  s = removePlace(s, "home");
  assert.equal(currentPlace(s).id, "hotel", "most recently used remaining place");
  s = removePlace(removePlace(s, gym.id), "hotel");
  assert.equal(s.places.length, 1, "the last place can't be deleted");
  assert.deepEqual(validateState(s), []);
});
