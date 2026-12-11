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

// server: the clip files the network has now ({ version, validators }); a re-render bumps version, same names.
// store: pass an earlier env's store to simulate the worker restarting (the cache outlives the worker).
function makeEnv({ online = true, store = new Map(), server = { version: 1, validators: true } } = {}) {
  const listeners = {};
  const fetched = [];
  const inits = []; // [url, init] for every fetch
  const waits = []; // background work the worker asked to keep it alive for (e.waitUntil)
  const res = (body, ok = true) => ({ ok, status: ok ? 200 : 404, body, clone() { return res(body, ok); } });
  const env = {
    online,
    store, fetched, inits, server,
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
      inits.push([String(url), init]);
      if (!env.online) throw new TypeError("offline");
      if (/\/anim\/.+\.(mp4|jpg)$/.test(String(url))) {
        const h = new Headers(init.headers || {});
        if (h.get("range")) throw new Error("SW must fetch clips whole");
        const v = env.server.version;
        const etag = `"v${v}"`, lm = new Date(Date.UTC(2026, 11, v)).toUTCString();
        const val = env.server.validators ? { ETag: etag, "Last-Modified": lm } : {};
        if (env.server.validators && h.get("if-none-match") === etag) return new Response(null, { status: 304, headers: val });
        const body = CLIP.map((b) => (b + v - 1) % 256); // first byte tells the version: v1 -> 0, v2 -> 1
        return new Response(body, { status: 200, headers: { "Content-Type": String(url).endsWith(".mp4") ? "video/mp4" : "image/jpeg", ...val } });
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
    let responded = false;
    const e = { ...ev, waitUntil: (x) => { waits.push(x); if (!responded) p = x; }, respondWith: (x) => { responded = true; p = x; } };
    listeners[type](e);
    return p === undefined ? undefined : await p;
  };
  env.settle = async () => { while (waits.length) await waits.shift(); };
  env.get = (path, mode = "cors", headers = {}) => env.fire("fetch", { request: { method: "GET", url: "https://javidh.github.io/goolakh-maker/" + path, mode, headers: new Headers(headers) } });
  return env;
}

test("sw VERSION matches APP_VERSION (bump both together)", () => {
  const m = SRC.match(/VERSION = "([^"]+)"/);
  assert.ok(m, "sw.js has VERSION");
  assert.equal(m[1], APP_VERSION);
});

test("every JS module in app/js is precached (the gym has no signal)", async () => {
  const { readdirSync } = await import("node:fs");
  const env = makeEnv();
  const walk = (d) => readdirSync(join(ROOT, "app", d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith(".js") ? [`${d}/${e.name}`] : []));
  for (const f of walk("js")) assert.ok(env.ctx.CORE.includes(f), `${f} not in CORE`);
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

// Re-rendered clips keep their file names (anim/out, 2026-12-09), so a cache-first copy would be kept forever.
// Stale-while-revalidate: the cached copy answers at once (offline gym), then the worker revalidates it in the
// background with the stored ETag (a 304 when unchanged) and replaces it when changed: the next view is new.
const first = async (r) => new Uint8Array(await r.arrayBuffer())[0];

test("updated clip: served stale once, revalidated in the background, the next view shows the new clip", async () => {
  const a = makeEnv();
  assert.equal(await first(await a.get("anim/goblet-squat.mp4")), 0, "v1 cached");
  await a.settle();
  const b = makeEnv({ store: a.store, server: { version: 2, validators: true } }); // later: new render, new worker
  const stale = await b.get("anim/goblet-squat.mp4", "cors", { Range: "bytes=0-99" });
  assert.equal(stale.status, 206);
  assert.equal(await first(stale), 0, "answers from the cache without waiting for the network");
  await b.settle();
  const [, init] = b.inits.find(([u]) => u.endsWith("anim/goblet-squat.mp4"));
  assert.equal(new Headers(init.headers).get("if-none-match"), '"v1"', "conditional request with the cached ETag");
  assert.equal(await first(await b.get("anim/goblet-squat.mp4")), 1, "next view: the new clip");
});

test("unchanged clip: the revalidation is a 304 and the cached copy stays", async () => {
  const a = makeEnv();
  await a.get("anim/goblet-squat.jpg");
  await a.settle();
  const b = makeEnv({ store: a.store });
  assert.equal(await first(await b.get("anim/goblet-squat.jpg")), 0);
  await b.settle();
  assert.equal(b.fetched.length, 1, "one conditional request");
  const hit = await b.get("anim/goblet-squat.jpg");
  assert.equal(hit.status, 200);
  assert.equal(hit.headers.get("ETag"), '"v1"');
  assert.equal(b.fetched.length, 1, "revalidated at most once per worker lifetime (iOS sends many range requests)");
});

test("cached clip without validators (cached before they were sent) is refetched whole once", async () => {
  const a = makeEnv({ server: { version: 1, validators: false } });
  await a.get("anim/goblet-squat.mp4");
  await a.settle();
  const b = makeEnv({ store: a.store, server: { version: 2, validators: true } });
  assert.equal(await first(await b.get("anim/goblet-squat.mp4")), 0);
  await b.settle();
  assert.equal(await first(await b.get("anim/goblet-squat.mp4")), 1);
});

test("offline: the cached clip still plays and the failed revalidation keeps it", async () => {
  const a = makeEnv();
  await a.get("anim/goblet-squat.mp4");
  await a.settle();
  const b = makeEnv({ store: a.store, online: false });
  const r = await b.get("anim/goblet-squat.mp4", "cors", { Range: "bytes=900-" });
  assert.equal(r.status, 206);
  await b.settle();
  b.online = true; b.server.version = 2;
  const again = makeEnv({ store: a.store, online: false });
  assert.equal(await first(await again.get("anim/goblet-squat.mp4")), 0, "cache entry untouched by the failed check");
});

test("a failed revalidation (404/500) keeps the cached clip", async () => {
  const a = makeEnv();
  await a.get("anim/goblet-squat.mp4");
  await a.settle();
  const b = makeEnv({ store: a.store });
  b.fetch = async () => new Response("gone", { status: 404 });
  await b.get("anim/goblet-squat.mp4");
  await b.settle();
  assert.equal(await first(await makeEnv({ store: a.store, online: false }).get("anim/goblet-squat.mp4")), 0);
});
