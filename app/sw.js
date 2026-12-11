// Service worker (D-003): network first for everything we serve, so a new deploy shows on the next load; the
// cache answers only when the network fails (the gym has no signal).
// - One cache per VERSION ("goolakh-<VERSION>"), filled on install; activate deletes older goolakh-* caches.
//   Bump VERSION together with APP_VERSION in config.js (tests/unit/sw.test.mjs checks they match): the changed
//   bytes make the browser install this worker again.
// - Every GET goes out with cache "no-cache" (a cheap 304 when unchanged), never from the HTTP cache alone.
// - Not handled: non-GET, other origins (the Mac's feedback server) and /feedback/ paths.
// - Exercise clips (D-007): anim/*.mp4 and anim/*.jpg are stale-while-revalidate, cached the first time they are
//   viewed, in their own cache ("goolakh-clips", kept across versions). Video is always fetched whole (never with
//   the page's Range header) and Range requests are answered with 206 slices of the cached file, which iOS Safari
//   needs. Clips are re-rendered under the same file names, so after answering from the cache the worker
//   revalidates the entry in the background (e.waitUntil), at most once per clip per worker lifetime: a conditional
//   GET with the cached ETag / Last-Modified (serve.py and GitHub Pages send both) costs a 304 when unchanged; a 200
//   replaces the entry, so the next view shows the new clip. An entry with no validators is refetched whole once.
//   Offline or a failed check keeps the cached copy. anim/manifest.json stays network-first like the plan.
// Classic script (no modules) so it runs on every iOS version that runs the app.
var VERSION = "0.4.0";
var CACHE = "goolakh-" + VERSION;
var CLIPS = "goolakh-clips";
var CORE = [
  "./", "index.html", "styles.css", "config.js", "manifest.webmanifest", "plan.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  "js/app.js", "js/plan.js", "js/schedule.js", "js/progression.js", "js/log.js", "js/stats.js", "js/format.js",
  "js/store.js", "js/backup.js", "js/backup-io.js", "js/feedback-queue.js", "js/feedback-rules.js", "js/feedback.js", "js/clips.js", "js/muscles.js", "js/places.js", "js/freestyle.js", "body-map.svg",
  "js/ui/dom.js", "js/ui/icons.js", "js/ui/components.js", "js/ui/device.js",
  "js/screens/welcome.js", "js/screens/today.js", "js/screens/workout.js", "js/screens/done.js",
  "js/screens/history.js", "js/screens/progress.js", "js/screens/plan.js", "js/screens/settings.js", "js/screens/places.js", "js/screens/free.js",
];

function scopePath() {
  return new URL("./", self.location.href).pathname;
}

// Cache key: the path relative to the worker's folder, without query or hash; the folder itself is index.html.
function keyOf(url) {
  var u = new URL(url);
  var scope = scopePath();
  var p = u.pathname.indexOf(scope) === 0 ? u.pathname.slice(scope.length) : u.pathname;
  return p === "" ? "index.html" : p;
}

function fresh(url) {
  return fetch(url, { cache: "no-cache", credentials: "same-origin" });
}

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(CORE.map(function (u) {
      return fresh(u).then(function (r) { if (r.ok) return c.put(u === "./" ? "index.html" : u, r); }).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== CLIPS && k.indexOf("goolakh-") === 0; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin || u.pathname.indexOf(scopePath()) !== 0) return;
  var key = keyOf(req.url);
  if (key.indexOf("feedback/") === 0) return;
  if (/^anim\/[^/]+\.(mp4|jpg)$/.test(key)) {
    var answer = clip(req, u, key);
    e.respondWith(answer);
    e.waitUntil(answer.then(function () { return revalidate(u, key); }).catch(function () {}));
    return;
  }
  e.respondWith(fresh(u.origin + u.pathname + u.search).then(function (r) {
    if (r.ok) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { return c.put(key, copy); }).catch(function () {});
    }
    return r;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) {
      return c.match(key).then(function (hit) {
        if (hit) return hit;
        if (req.mode === "navigate") return c.match("index.html");
        return undefined;
      });
    }).then(function (hit) { return hit || Response.error(); });
  }));
});

// Clips revalidated (or fetched) by this worker; the set dies with the worker, which bounds the checks.
var checked = {};

// Background check of a cached clip: conditional GET with its validators, replace the entry on a 200.
function revalidate(u, key) {
  if (checked[key]) return Promise.resolve();
  checked[key] = true;
  return caches.open(CLIPS).then(function (c) {
    return c.match(key).then(function (hit) {
      if (!hit) return;
      var h = {}, etag = hit.headers.get("ETag"), lm = hit.headers.get("Last-Modified");
      if (etag) h["If-None-Match"] = etag;
      if (lm) h["If-Modified-Since"] = lm;
      return fetch(u.origin + u.pathname, { credentials: "same-origin", headers: h, cache: etag || lm ? "no-store" : "no-cache" })
        .then(function (r) { if (r.status === 200) return c.put(key, r); });
    });
  }).catch(function () { checked[key] = false; });
}

// Cache-first clip (revalidated afterwards, above), fetched whole on a miss; a Range request gets a 206 slice.
function clip(req, u, key) {
  var range = req.headers && req.headers.get && req.headers.get("range");
  return caches.open(CLIPS).then(function (c) {
    return c.match(key).then(function (hit) {
      if (hit) return hit;
      checked[key] = true; // just fetched: nothing to revalidate in this worker's lifetime
      return fetch(u.origin + u.pathname, { credentials: "same-origin" }).then(function (r) {
        if (!r.ok || r.status !== 200) return r;
        return c.put(key, r.clone()).catch(function () {}).then(function () { return r; });
      });
    });
  }).then(function (r) {
    if (!range || !r || r.status !== 200) return r;
    return r.arrayBuffer().then(function (buf) {
      var m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      var size = buf.byteLength;
      var start = 0, end = size - 1;
      if (m && m[1]) { start = +m[1]; if (m[2]) end = Math.min(+m[2], size - 1); }
      else if (m && m[2]) { start = Math.max(0, size - +m[2]); }
      if (!m || start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, headers: {
        "Content-Type": r.headers.get("Content-Type") || "video/mp4", "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" } });
    });
  }).catch(function () { return Response.error(); });
}

self.addEventListener("message", function (e) {
  if (e.data === "version" && e.source) e.source.postMessage({ goolakhSw: VERSION });
});
