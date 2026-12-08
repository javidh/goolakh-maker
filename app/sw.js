// Service worker (D-003): network first for everything we serve, so a new deploy shows on the next load; the
// cache answers only when the network fails (the gym has no signal).
// - One cache per VERSION ("goolakh-<VERSION>"), filled on install; activate deletes older goolakh-* caches.
//   Bump VERSION together with APP_VERSION in config.js (tests/unit/sw.test.mjs checks they match): the changed
//   bytes make the browser install this worker again.
// - Every GET goes out with cache "no-cache" (a cheap 304 when unchanged), never from the HTTP cache alone.
// - Not handled: non-GET, other origins (the Mac's feedback server) and /feedback/ paths.
// Classic script (no modules) so it runs on every iOS version that runs the app.
var VERSION = "0.1.0";
var CACHE = "goolakh-" + VERSION;
var CORE = [
  "./", "index.html", "styles.css", "config.js", "manifest.webmanifest", "plan.json",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  "js/app.js", "js/plan.js", "js/schedule.js", "js/progression.js", "js/log.js", "js/stats.js", "js/format.js",
  "js/store.js", "js/backup.js", "js/backup-io.js", "js/feedback-queue.js", "js/feedback.js",
  "js/ui/dom.js", "js/ui/icons.js", "js/ui/components.js", "js/ui/device.js",
  "js/screens/welcome.js", "js/screens/today.js", "js/screens/workout.js", "js/screens/done.js",
  "js/screens/history.js", "js/screens/progress.js", "js/screens/plan.js", "js/screens/settings.js",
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
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf("goolakh-") === 0; })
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

self.addEventListener("message", function (e) {
  if (e.data === "version" && e.source) e.source.postMessage({ goolakhSw: VERSION });
});
