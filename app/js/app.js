// App shell: boot (plan + storage), hash router (ui/README.md "Navigation model"), state commits, frame (top bar,
// tab bar, resume bar), clocks, service worker. Screens live in js/screens/ and only render from ctx.

import { APP_VERSION, PLAN_URL } from "../config.js";
import { loadPlan, workoutById, exerciseById } from "./plan.js";
import { loadClips, clipFor, NO_CLIPS } from "./clips.js";
import { openBackend, loadState, saveState, activeSession, withSettings, requestPersist, currentPlace } from "./store.js";
import { h, clear } from "./ui/dom.js";
import { icon } from "./ui/icons.js";
import { topbar, tabbar, resumeBar, feedbackButton, dialog, toast, closeAllLayers, afterPops, hasLayer, setBodyMapSource } from "./ui/components.js";
import { keepAwake, isStandalone } from "./ui/device.js";
import { fmtClock, liveClock } from "./format.js";
import { plannedSets } from "./log.js";
import "./feedback.js";

import * as welcome from "./screens/welcome.js";
import * as today from "./screens/today.js";
import * as workout from "./screens/workout.js";
import * as done from "./screens/done.js";
import * as history from "./screens/history.js";
import * as progress from "./screens/progress.js";
import * as planScreen from "./screens/plan.js";
import * as settings from "./screens/settings.js";
import * as places from "./screens/places.js";
import * as free from "./screens/free.js";

const root = document.getElementById("app");
const app = { plan: null, planError: null, clips: NO_CLIPS, state: null, backend: null, ui: {}, saveFailedShown: false, updateReady: false, queued: 0 };
const scrolls = new Map();
let current = null; // { hash, screen }
let ticker = null;

// ---------- routing ----------
function parse(hash) {
  const [path, qs = ""] = (hash || "").replace(/^#\/?/, "").split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  return { name: parts[0] || "today", params: parts.slice(1), query: Object.fromEntries(new URLSearchParams(qs)) };
}
const ROUTES = {
  welcome: () => welcome, today: () => today, settings: () => settings, workout: () => workout, done: () => done,
  history: () => history, progress: () => progress, plan: () => planScreen, places: () => places, free: () => free,
};

export async function go(hash, { replace = false } = {}) {
  if (hasLayer()) await closeAllLayers();
  else await afterPops();
  if (location.hash === hash) return render();
  if (replace) { location.replace(hash); } else location.hash = hash;
}

// ---------- state ----------
async function commit(next) {
  app.state = typeof next === "function" ? next(app.state) : next;
  render();
  try {
    await saveState(app.backend, app.state);
  } catch (e) {
    console.error("save failed", e);
    if (!app.saveFailedShown) {
      app.saveFailedShown = true;
      dialog({ title: "Couldn't save. Your last set may not be stored.", buttons: [
        { label: "Email backup now", kind: "pri", onclick: () => go("#/settings") },
        { label: "OK", kind: "sec" },
      ] });
    }
  }
}

function contextFor(route) {
  const ctx = {
    app, plan: app.plan, route,
    get state() { return app.state; },
    get settings() { return app.state.settings || {}; },
    get units() { return (app.state.settings && app.state.settings.units) || "lb"; },
    commit, go, render, version: APP_VERSION,
    ui: (app.ui[route.name] ||= {}),
    now: () => Date.now(),
    feedbackBtn: () => feedbackButton(() => openFeedback(), app.queued > 0),
    openFeedback,
    setSettings: (patch) => commit((s) => withSettings(s, patch)),
    requestPersist: async () => {
      const r = await requestPersist();
      await commit((s) => withSettings(s, { persist: r }));
      return r;
    },
    workoutName: (id) => { if (id === null || id === undefined) return "Free style"; const w = app.plan && workoutById(app.plan, id); return w ? w.name : `Workout ${id}`; },
    sessionName: (s) => (s.kind === "free" ? "Free style" : ctx.workoutName(s.workoutId)),
    get place() { return currentPlace(app.state); },
    clipFor: (id) => clipFor(app.clips, id),
    exerciseName: (id) => { const e = app.plan && exerciseById(app.plan, id); return e ? e.name : id; },
    topbar: (opts) => topbar({ feedback: ctx.feedbackBtn(), ...opts }),
  };
  return ctx;
}

// ---------- feedback context (ui/feedback.md "Attached state") ----------
function feedbackState() {
  const s = app.state && activeSession(app.state);
  const r = parse(location.hash);
  const st = {
    route: location.hash || "#/today", version: APP_VERSION, planVersion: app.plan ? `${app.plan.program.id} v${app.plan.version}` : null,
    units: app.state && app.state.settings ? app.state.settings.units : null, standalone: isStandalone(), userAgent: navigator.userAgent,
  };
  let about = r.name;
  if (s && r.name === "workout") {
    const step = s.live.step;
    st.workoutId = s.workoutId;
    st.kind = s.kind || "plan"; // session kind (ui/feedback.md attached state)
    st.place = s.placeName || null;
    st.step = step;
    st.restRunning = !!(s.live.restEndsAt && s.live.restEndsAt > Date.now());
    const w = app.plan && s.workoutId ? workoutById(app.plan, s.workoutId) : null;
    about = s.kind === "free" ? "Free style" : w ? w.name : s.workoutId;
    if (typeof step === "number" && s.entries[step]) {
      const e = s.entries[step];
      st.exerciseId = e.exerciseId;
      st.setIndex = e.sets.length;
      about += ` · ${exerciseById(app.plan, e.exerciseId).name} · set ${e.sets.length + 1} of ${plannedSets(app.plan, s, step)}`;
    } else about += ` · ${step === "warmup" ? "warm-up" : step === "choose" ? "choosing next move" : "cool-down"}`;
  } else if (r.params.length) about += ` · ${r.params.join(" · ")}`;
  st.session = s ? (s.kind || "plan") : null; // session kind, on every route (ui/feedback.md attached state)
  return { state: st, about: about.charAt(0).toUpperCase() + about.slice(1) };
}
function openFeedback() { window.gmFeedback.open(feedbackState()); }
window.addEventListener("gmfb:queue", (e) => {
  const n = e.detail.count;
  if ((n > 0) !== (app.queued > 0)) { app.queued = n; if (app.state) render(); } else app.queued = n;
});

// ---------- render ----------
function render() {
  if (!app.state) return;
  const route = parse(location.hash);
  const hash = location.hash || "#/today";
  if (current && current.hash !== hash) scrolls.set(current.hash, window.scrollY);
  const sameRoute = current && current.hash === hash;
  const keepY = window.scrollY;

  if (app.planError && !["settings", "history"].includes(route.name)) return renderPlanError();
  const mod = (ROUTES[route.name] || ROUTES.today)();
  const ctx = contextFor(route);
  let view;
  try {
    view = mod.render(ctx, route.params);
  } catch (e) {
    console.error(e);
    view = { nodes: [h("div.err-screen", h("div", h("div.title", "Something broke on this screen."), h("p.t2", String(e.message)), h("button.btn.sec", { onclick: () => go("#/today") }, "Go to Today")))] };
  }
  if (view.redirect) { go(view.redirect, { replace: true }); return; }

  clear(root);
  root.append(...view.nodes);
  const active = activeSession(app.state);
  let bottom = view.bottomPad || 0;
  if (view.tab) {
    root.append(tabbar(view.tab, (e, id) => {
      // tapping the active tab pops its stack to root, a second tap scrolls to top
      if (route.name === id && !route.params.length) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    }));
    bottom += 56;
    if (active && route.name !== "today") {
      root.append(resumeBar(ctx.sessionName(active), resumeClock(active), () => go("#/workout")));
      bottom += 56 + 8;
    }
  }
  root.style.setProperty("--pad-bottom", `calc(${bottom}px + env(safe-area-inset-bottom) + var(--sp-6))`);
  keepAwake(route.name === "workout" && !!active && ctx.settings.wake !== false);

  window.scrollTo(0, sameRoute ? keepY : (scrolls.get(hash) || 0));
  current = { hash, screen: mod, view };
  if (view.mounted) view.mounted();
  onScroll();
  startTicker(view);
}

const resumeClock = (s) => liveClock(s);

function startTicker(view) {
  clearInterval(ticker);
  ticker = setInterval(() => {
    const s = app.state && activeSession(app.state);
    const rc = root.querySelector("[data-resume-clock]");
    if (rc && s) { rc.textContent = resumeClock(s); rc.closest("button").setAttribute("aria-label", `${contextFor(parse(location.hash)).sessionName(s)} in progress, ${rc.textContent}. Open`); }
    if (view.tick) view.tick(Date.now());
  }, 250);
}

function onScroll() {
  const bar = root.querySelector(".topbar");
  if (!bar) return;
  bar.classList.toggle("scrolled", window.scrollY > 2);
  if (bar.dataset.fadeTitle) {
    const big = root.querySelector("[data-large-title]");
    const hidden = big ? big.getBoundingClientRect().bottom > bar.getBoundingClientRect().bottom : false;
    bar.querySelector(".ttl").classList.toggle("hide", hidden);
  }
}
window.addEventListener("scroll", onScroll, { passive: true });

function renderPlanError() {
  clear(root).append(topbar({ bare: true, feedback: feedbackButton(() => openFeedback(), app.queued > 0) }), h("div.err-screen", h("div.stack",
    h("div", { style: { color: "var(--text-3)" } }, icon("alert", "big")),
    h("div.title", "Couldn't load the training plan."),
    h("p.t2", "Check your connection and try again."),
    h("button.btn.pri", { onclick: () => location.reload() }, "Try again"),
    h("button.btn.ghost", { onclick: () => go("#/settings") }, "Open settings"))));
}

// ---------- boot ----------
async function boot() {
  app.backend = await openBackend();
  app.state = await loadState(app.backend);
  const clips = loadClips("anim/manifest.json"); // never throws; no manifest = no clips (D-007)
  const map = fetch("body-map.svg").then((r) => (r.ok ? r.text() : null)).then((t) => t && setBodyMapSource(t)).catch(() => {}); // D-008
  try { app.plan = await loadPlan(PLAN_URL); } catch (e) { app.planError = e; console.error(e); }
  app.clips = await clips;
  await map;
  applyTheme();
  const route = parse(location.hash);
  // boot redirects rewrite the URL without a navigation (a location.replace during page load is a second navigation)
  const to = (hash) => window.history.replaceState(window.history.state, "", hash); // "history" is the screen module here
  if (!app.state.settings && route.name !== "welcome") to("#/welcome");
  else if (app.state.settings && activeSession(app.state) && route.name !== "workout") to("#/workout");
  else if (!location.hash) to("#/today");
  window.addEventListener("hashchange", render);
  render();
  registerSW();
}

export function applyTheme() {
  const t = (app.state && app.state.settings && app.state.settings.theme) || "dark";
  const light = t === "light" || (t === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = light ? "#F4F5F7" : "#0E1013";
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", applyTheme);
window.goolakhApplyTheme = applyTheme;

function registerSW() {
  if (!("serviceWorker" in navigator)) return;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (had) { app.updateReady = true; if (parse(location.hash).name === "today") render(); }
  });
  navigator.serviceWorker.register("sw.js").catch((e) => console.warn("sw", e));
}

boot().catch((e) => {
  console.error(e);
  clear(root).append(h("div.err-screen", h("div", h("div.title", "The app could not start."), h("p.t2", String(e.message)))));
});
