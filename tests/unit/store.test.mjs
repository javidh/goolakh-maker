import test from "node:test";
import assert from "node:assert/strict";
import { migrate, emptyState, SCHEMA, validateState, memoryBackend, localStorageBackend, openBackend, loadState, saveState, requestPersist, putSession, withSettings, deleteSession, activeSession, NewerDataError } from "../../app/js/store.js";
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
  const t = withSettings(s, { units: "lb" });
  assert.equal(t.settings.units, "lb");
  assert.equal(t.settings.theme, "dark");
  assert.equal(t.settings.sound, true);
  assert.deepEqual(t.settings.swaps, {});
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
