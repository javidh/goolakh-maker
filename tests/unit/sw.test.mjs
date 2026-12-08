// Service worker (app/sw.js): network-first with cache fallback, versioned cache, feedback never cached.
// Runs sw.js in a vm with fake self/caches/fetch. Written before sw.js (D-006).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";
import { join } from "node:path";
import { APP_VERSION } from "../../app/config.js";
import { ROOT } from "./helpers.mjs";

const SRC = readFileSync(join(ROOT, "app/sw.js"), "utf8");

function makeEnv({ online = true } = {}) {
  const store = new Map(); // cacheName -> Map(key -> body)
  const listeners = {};
  const fetched = [];
  const res = (body, ok = true) => ({ ok, status: ok ? 200 : 404, body, clone() { return res(body, ok); } });
  const env = {
    online,
    store, fetched,
    self: {
      location: { href: "https://javidh.github.io/goolakh-maker/sw.js", origin: "https://javidh.github.io" },
      addEventListener: (t, fn) => { listeners[t] = fn; },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
    caches: {
      open: async (name) => {
        if (!store.has(name)) store.set(name, new Map());
        const m = store.get(name);
        return { put: async (k, r) => { m.set(typeof k === "string" ? k : k.url, r); }, match: async (k) => m.get(k) };
      },
      keys: async () => [...store.keys()],
      delete: async (k) => store.delete(k),
    },
    fetch: async (url) => {
      fetched.push(String(url));
      if (!env.online) throw new TypeError("offline");
      return res("net:" + url);
    },
  };
  const ctx = vm.createContext({ self: env.self, caches: env.caches, fetch: (...a) => env.fetch(...a), URL, Promise, Response: { error: () => ({ error: true }) }, console });
  vm.runInContext(SRC, ctx);
  env.ctx = ctx;
  env.fire = async (type, ev) => {
    let p;
    const e = { ...ev, waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } };
    listeners[type](e);
    return p === undefined ? undefined : await p;
  };
  env.get = (path, mode = "cors") => env.fire("fetch", { request: { method: "GET", url: "https://javidh.github.io/goolakh-maker/" + path, mode } });
  return env;
}

test("sw VERSION matches APP_VERSION (bump both together)", () => {
  const m = SRC.match(/VERSION = "([^"]+)"/);
  assert.ok(m, "sw.js has VERSION");
  assert.equal(m[1], APP_VERSION);
});

test("every CORE file exists in app/ (plan.json is generated)", () => {
  const env = makeEnv();
  for (const f of env.ctx.CORE) if (f !== "plan.json" && f !== "./") assert.ok(existsSync(join(ROOT, "app", f)), `app/${f} missing`);
});

test("install precaches CORE into the versioned cache; activate deletes old goolakh caches only", async () => {
  const env = makeEnv();
  env.store.set("goolakh-old", new Map());
  env.store.set("other-app", new Map());
  await env.fire("install", {});
  const name = "goolakh-" + APP_VERSION;
  assert.ok(env.store.get(name).has("index.html"));
  assert.ok(env.store.get(name).has("plan.json"));
  await env.fire("activate", {});
  assert.deepEqual([...env.store.keys()].sort(), [name, "other-app"].sort());
});

test("network first: online answers from the network and refreshes the cache", async () => {
  const env = makeEnv();
  await env.fire("install", {});
  const r = await env.get("plan.json?x=1");
  assert.match(r.body, /^net:/);
  assert.match(env.store.get("goolakh-" + APP_VERSION).get("plan.json").body, /^net:/);
});

test("offline: cache fallback; navigations fall back to index.html", async () => {
  const env = makeEnv();
  await env.fire("install", {});
  env.online = false;
  const r = await env.get("js/app.js");
  assert.match(r.body, /js\/app\.js/);
  const nav = await env.get("#/today", "navigate");
  assert.match(nav.body, /index\.html|goolakh-maker\/$/);
  const missing = await env.get("nope.js");
  assert.equal(missing.error, true);
});

test("feedback API, other origins and non-GET are not handled", async () => {
  const env = makeEnv();
  assert.equal(await env.fire("fetch", { request: { method: "GET", url: "https://javidh.github.io/goolakh-maker/feedback/list", mode: "cors" } }), undefined);
  assert.equal(await env.fire("fetch", { request: { method: "GET", url: "https://javids-macbook-air.tail549976.ts.net:8444/feedback/list", mode: "cors" } }), undefined);
  assert.equal(await env.fire("fetch", { request: { method: "POST", url: "https://javidh.github.io/goolakh-maker/x", mode: "cors" } }), undefined);
});
