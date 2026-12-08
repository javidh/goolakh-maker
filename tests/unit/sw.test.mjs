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
const CLIP = new Uint8Array(Array.from({ length: 1000 }, (_, i) => i % 251));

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
        return { put: async (k, r) => { m.set(typeof k === "string" ? k : k.url, r); }, match: async (k) => { const r = m.get(k); return r && r.clone ? r.clone() : r; } };
      },
      keys: async () => [...store.keys()],
      delete: async (k) => store.delete(k),
    },
    fetch: async (url, init = {}) => {
      fetched.push(String(url));
      if (!env.online) throw new TypeError("offline");
      if (/\/anim\/.+\.(mp4|jpg)$/.test(String(url))) {
        if (init.headers && (init.headers.Range || init.headers.range)) throw new Error("SW must fetch clips whole");
        return new Response(CLIP, { status: 200, headers: { "Content-Type": String(url).endsWith(".mp4") ? "video/mp4" : "image/jpeg" } });
      }
      return res("net:" + url);
    },
  };
  const R = class extends Response {};
  R.error = () => ({ error: true });
  const ctx = vm.createContext({ self: env.self, caches: env.caches, fetch: (...a) => env.fetch(...a), URL, Promise, Response: R, Headers, Uint8Array, console });
  vm.runInContext(SRC, ctx);
  env.ctx = ctx;
  env.fire = async (type, ev) => {
    let p;
    const e = { ...ev, waitUntil: (x) => { p = x; }, respondWith: (x) => { p = x; } };
    listeners[type](e);
    return p === undefined ? undefined : await p;
  };
  env.get = (path, mode = "cors", headers = {}) => env.fire("fetch", { request: { method: "GET", url: "https://javidh.github.io/goolakh-maker/" + path, mode, headers: new Headers(headers) } });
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

// D-007: clips are cached the first time they are viewed, then served from the cache (cache-first), and video
// range requests (iOS Safari) are answered with 206 slices of the cached file.
test("clip poster: cache-first after the first view", async () => {
  const env = makeEnv();
  const a = await env.get("anim/goblet-squat.jpg");
  assert.equal(a.status, 200);
  const n = env.fetched.length;
  const b = await env.get("anim/goblet-squat.jpg");
  assert.equal(b.status, 200);
  assert.equal(env.fetched.length, n, "second view comes from the cache, no network");
});

test("clip video: a Range request gets a 206 slice; the whole file is cached; offline still plays", async () => {
  const env = makeEnv();
  const r = await env.get("anim/goblet-squat.mp4", "cors", { Range: "bytes=0-99" });
  assert.equal(r.status, 206);
  assert.equal(r.headers.get("Content-Range"), "bytes 0-99/1000");
  assert.equal((await r.arrayBuffer()).byteLength, 100);
  env.online = false;
  const tail = await env.get("anim/goblet-squat.mp4", "cors", { Range: "bytes=900-" });
  assert.equal(tail.status, 206);
  const got = new Uint8Array(await tail.arrayBuffer());
  assert.equal(got.length, 100);
  assert.equal(got[0], CLIP[900]);
  const whole = await env.get("anim/goblet-squat.mp4");
  assert.equal(whole.status, 200);
  assert.equal((await whole.arrayBuffer()).byteLength, 1000);
});

test("clip never viewed + offline -> network error (the app shows its offline state)", async () => {
  const env = makeEnv();
  env.online = false;
  assert.equal((await env.get("anim/plank.mp4")).error, true);
});

test("anim/manifest.json stays network-first (a new render shows up)", async () => {
  const env = makeEnv();
  await env.get("anim/manifest.json");
  await env.get("anim/manifest.json");
  assert.equal(env.fetched.filter((u) => u.endsWith("anim/manifest.json")).length, 2);
});
