// Shared UI components (ui/components.md): top bar, tab bar, resume bar, sheets, action sheet, dialog, toast,
// stepper, segmented control, toggle row, numeric sheet, note sheet. Rendering only; no app state here.

import { h, clear } from "./dom.js";
import { icon } from "./icons.js";
import { parseNumber, fmtNum, toDisplay, unitLabel } from "../format.js";
import { musclesLabel, MUSCLE_NAMES } from "../muscles.js";

// ---------- layers + Back-gesture handling (a sheet/dialog pushes a history entry; Back closes it) ----------
const layers = [];
let popping = false;
let ignorePops = 0; // pops caused by our own history.back() after a programmatic close
export function layerRoot() {
  let r = document.getElementById("layers");
  if (!r) { r = h("div#layers"); document.body.append(r); }
  return r;
}
let popWaiters = [];
/** Resolves once our own pending history.back() calls have landed (navigate only after that, or Back undoes it). */
export function afterPops() {
  return ignorePops > 0 ? new Promise((r) => popWaiters.push(r)) : Promise.resolve();
}
window.addEventListener("popstate", () => {
  if (ignorePops > 0) {
    ignorePops--;
    if (!ignorePops) { const w = popWaiters; popWaiters = []; w.forEach((f) => f()); }
    return;
  }
  if (!layers.length) return;
  popping = true;
  layers[layers.length - 1].close(true);
  popping = false;
});
export const hasLayer = () => layers.length > 0;
/** Close every open sheet/dialog (route change). */
export function closeAllLayers() {
  const n = layers.length;
  while (layers.length) layers[layers.length - 1].close(true, true);
  if (n) { ignorePops += 1; history.go(-n); } // one popstate for the whole jump
  return afterPops();
}

function pushLayer(el, onClose) {
  const entry = {
    el,
    close(fromPop = false, silent = false) {
      const i = layers.indexOf(entry);
      if (i < 0) return;
      layers.splice(i, 1);
      el.querySelectorAll("video").forEach((v) => { v.pause(); v.removeAttribute("src"); v.load(); }); // never decode in the background
      el.remove();
      if (!fromPop && !popping) { ignorePops++; history.back(); }
      if (onClose && !silent) onClose();
    },
  };
  layers.push(entry);
  history.pushState({ gkLayer: layers.length }, "");
  layerRoot().append(el);
  return entry;
}

// ---------- top bar ----------
/**
 * left: null | { icon: "back"|"close", label, onclick }; title: string|Node; titleHidden: bool (fades in on scroll);
 * right: [Node] extra buttons after the feedback button; brand: bool (Today); bare: bool (Welcome/Done).
 */
export function topbar({ left = null, title = "", titleHidden = false, right = [], brand = false, bare = false, feedback }) {
  const l = h("div.l", left ? h("button.ib", { "aria-label": left.label, onclick: left.onclick }, icon(left.icon)) : null,
    brand ? brandMark() : null);
  const t = h("div.ttl" + (titleHidden ? ".hide" : ""), title);
  const r = h("div.r", feedback, ...right);
  const bar = h("header.topbar.fixed-col" + (bare ? ".bare" : ""), l, brand ? h("div") : t, r);
  if (titleHidden) bar.dataset.fadeTitle = "1";
  return bar;
}

export const brandMark = () => h("div.brand", h("b", "Goolakh"), " ", h("span", "Maker"));

export function feedbackButton(onclick, queued) {
  return h("button.ib", { "aria-label": "Send feedback", onclick }, icon("feedback"),
    queued ? h("i.badge-dot", { "data-testid": "feedback-badge" }) : null);
}

export function iconButton(name, label, onclick) {
  return h("button.ib", { "aria-label": label, onclick }, icon(name));
}

// ---------- tab bar + resume bar ----------
const TABS = [["today", "Today"], ["history", "History"], ["progress", "Progress"], ["plan", "Plan"]];
export function tabbar(active, onTap) {
  return h("nav.tabbar.fixed-col", { "aria-label": "Tabs" }, TABS.map(([id, label]) =>
    h("a", { href: `#/${id}`, "aria-current": id === active ? "page" : null, onclick: (e) => onTap && onTap(e, id) }, icon(id), label)));
}

/** Live dot (D-013): the one mode cue, shown only while a session is in progress. */
export const liveDot = () => h("i.live-dot", { "aria-hidden": "true" });

/** Resume bar (D-013): live dot + session name + "in progress" + clock + chevron; aria "<name> in progress, 12:34. Open". */
export function resumeBar(name, right, onclick) {
  const b = h("button.resume.fixed-col", { onclick, "aria-label": `${name} in progress, ${right}. Open` }, liveDot(),
    h("span.grow", name, " ", h("span.in", "in progress")), h("span.num", { "data-resume-clock": "1" }, right), icon("chevron"));
  return b;
}

/** Workout top-bar session chip (D-013): live dot, name, elapsed. Not tappable. */
export function sessionChip(name, clockText) {
  const clock = h("span.num", clockText);
  const el = h("span.session-chip", { role: "img", "aria-label": `${name} in progress, ${clockText}` }, liveDot(), h("span.nm", { "aria-hidden": "true" }, name), h("span", { "aria-hidden": "true" }, clock));
  return { el, set(t) { clock.textContent = t; el.setAttribute("aria-label", `${name} in progress, ${t}`); } };
}

// ---------- sheets ----------
/** Bottom sheet. Returns { el, body, close }. footer: [Node]. */
export function sheet({ title, label, body = [], footer = [], tall = false, footerRow = false, onClose }) {
  const scrim = h("div.scrim");
  const bodyEl = h("div.body", body);
  const s = h("div.sheet.fixed-col" + (tall ? ".tall" : ""), { role: "dialog", "aria-modal": "true", "aria-label": label || (typeof title === "string" ? title : "Sheet") },
    h("div.grab"),
    h("header", h("div.title", title), h("button.ib", { "aria-label": "Close", onclick: () => entry.close() }, icon("close"))),
    bodyEl,
    footer.length ? h("footer" + (footerRow ? ".two" : ""), footer) : null);
  const layer = h("div.sheet-layer", scrim, s);
  scrim.addEventListener("click", () => entry.close());
  swipeDown(s, () => entry.close());
  const entry = pushLayer(layer, onClose);
  return { el: s, body: bodyEl, close: () => entry.close() };
}

function swipeDown(s, close) {
  let y0 = null, t0 = 0;
  const head = () => [s.querySelector(".grab"), s.querySelector("header")];
  s.addEventListener("touchstart", (e) => { if (head().some((x) => x && x.contains(e.target))) { y0 = e.touches[0].clientY; t0 = Date.now(); } }, { passive: true });
  s.addEventListener("touchmove", (e) => { if (y0 !== null) s.style.transform = `translate(-50%, ${Math.max(0, e.touches[0].clientY - y0)}px)`; }, { passive: true });
  s.addEventListener("touchend", (e) => {
    if (y0 === null) return;
    const dy = e.changedTouches[0].clientY - y0;
    const fast = dy > 30 && Date.now() - t0 < 200;
    s.style.transform = "";
    y0 = null;
    if (dy > 80 || fast) close();
  });
}

/** Action sheet: rows [{ icon, label, danger, onclick }]. */
export function actionSheet(title, rows) {
  let sh;
  const list = rows.filter(Boolean).map((r) => h("button.action-row" + (r.danger ? ".danger" : ""), {
    onclick: () => { sh.close(); afterPops().then(r.onclick); }, // the next sheet opens after our Back lands
  }, icon(r.icon), r.label));
  list.push(h("button.action-row.cancel", { onclick: () => sh.close() }, "Cancel"));
  sh = sheet({ title, body: list });
  return sh;
}

// ---------- dialog ----------
/** Confirm dialog. buttons: [{ label, kind: "danger"|"pri"|"sec", onclick }]. Scrim tap = cancel. */
export function dialog({ title, body, buttons }) {
  const scrim = h("div.scrim");
  const d = h("div.dialog", { role: "dialog", "aria-modal": "true", "aria-label": title },
    h("div.title", title), body ? h("p", body) : null,
    h("div.btns", buttons.map((b) => h("button.btn." + (b.kind || "sec"), { onclick: () => { entry.close(); b.onclick && b.onclick(); } }, b.label))));
  const layer = h("div.dialog-layer", scrim, d);
  scrim.addEventListener("click", () => entry.close());
  const entry = pushLayer(layer);
  return { close: () => entry.close() };
}

// ---------- toast ----------
let toastTimer = null;
/** Toast at the top. undo: optional callback (5 s, the Undo label is tappable). */
export function toast(text, undo) {
  const root = layerRoot();
  let t = document.getElementById("toast");
  if (!t) { t = h("div#toast.toast.fixed-col", { role: "status", "aria-live": "polite" }); root.append(t); }
  clear(t).append(h("div", h("span", text), undo ? h("button", { onclick: () => { hideToast(); undo(); } }, "Undo") : null));
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, undo ? 5000 : 2500);
}
export function hideToast() { const t = document.getElementById("toast"); if (t) t.hidden = true; }

// ---------- segmented, toggle ----------
export function segmented(name, options, value, onchange) {
  return h("div.seg", { role: "radiogroup" }, options.map(([v, label]) =>
    h("label", h("input", { type: "radio", name, value: v, checked: v === value, "aria-label": label, onchange: () => onchange(v) }), label)));
}

export function toggleRow({ title, sub, checked, disabled, onchange }) {
  const input = h("input", { type: "checkbox", checked: !!checked, disabled: !!disabled, "aria-label": title, onchange: (e) => onchange(e.target.checked) });
  return h("label.row" + (disabled ? ".disabled" : ""), h("div.main", h("div", title), sub ? h("div.sub", sub) : null), h("span.switch", input, h("i")));
}

// ---------- stepper ----------
/**
 * Stepper: { label (caption), name ("weight"|"reps"|"seconds"), value, unit, step, min, max, prefill, onchange, onTapValue }.
 * Long-press auto-repeats at 8 steps/s after 400 ms.
 */
export function stepper({ name, value, unit, step, min = 0, max, prefill, onchange, onTapValue, format = (v) => v }) {
  const fix = (v) => Math.round(v * 100) / 100;
  let cur = value;
  const valEl = h("button.value", { "data-testid": `${name === "seconds" ? "reps" : name}-value`, "aria-label": `${name}: tap to type`, onclick: () => onTapValue && onTapValue(cur) });
  const minus = h("button", { "aria-label": `Decrease ${name}` }, icon("minus"));
  const plus = h("button", { "aria-label": `Increase ${name}` }, icon("plus"));
  const paint = () => {
    clear(valEl).append(format(cur), h("small", unit));
    valEl.classList.toggle("changed", prefill !== undefined && cur !== prefill);
    minus.disabled = cur <= min;
    plus.disabled = cur >= max;
  };
  const bump = (dir) => {
    const next = Math.min(max, Math.max(min, fix(cur + dir * step)));
    if (next === cur) return false;
    cur = next; paint(); onchange(cur); return true;
  };
  for (const [btn, dir] of [[minus, -1], [plus, 1]]) {
    let hold = null, rep = null, fired = false;
    const stop = () => { clearTimeout(hold); clearInterval(rep); hold = rep = null; };
    btn.addEventListener("pointerdown", () => {
      fired = false;
      hold = setTimeout(() => { fired = true; rep = setInterval(() => { if (!bump(dir)) stop(); }, 125); }, 400);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener("click", () => { if (!fired) bump(dir); fired = false; });
  }
  paint();
  return h("div.stepper", minus, valEl, plus);
}

/** Numeric sheet: type a value. kind: "weight" (decimal) | "reps" | "seconds". Calls done(number). */
export function numericSheet({ title, kind, value, round = (v) => v, max, done }) {
  const input = h("input.numinput", { type: "text", inputmode: kind === "weight" ? "decimal" : "numeric", value: String(value), "aria-label": title });
  const ok = h("button.btn.pri", { onclick: () => submit() }, "Done");
  const valid = () => {
    const n = parseNumber(input.value);
    return n !== null && n <= max && (kind === "weight" || Number.isInteger(n));
  };
  const submit = () => { if (!valid()) return; const n = round(parseNumber(input.value)); sh.close(); done(n); };
  input.addEventListener("input", () => { ok.disabled = !valid(); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
  const sh = sheet({ title, body: [input], footer: [h("button.btn.sec", { onclick: () => sh.close() }, "Cancel"), ok], footerRow: true });
  setTimeout(() => { input.focus(); input.select(); }, 50);
  return sh;
}

/** Note sheet with a textarea; save(text). */
export function noteSheet({ title, placeholder, value = "", save }) {
  const ta = h("textarea.textarea", { placeholder, "aria-label": title, rows: 4 });
  ta.value = value;
  const sh = sheet({ title, body: [ta], footer: [h("button.btn.pri", { onclick: () => { sh.close(); save(ta.value); } }, "Save")] });
  setTimeout(() => ta.focus(), 50);
  return sh;
}

export function emptyState(iconName, title, line, button) {
  return h("div.empty", icon(iconName), h("div.title", title), h("div", line), button ? h("div", { style: { marginTop: "var(--sp-5)" } }, button) : null);
}

// ---------- exercise clips (D-007, ui/exercise-clip.md) ----------
/** Poster thumbnail (workout card 72/64 with play badge, Plan rows 48). Never loads the mp4. */
export function clipThumb({ clip, name, size = "card", onclick }) {
  const img = h("img", { src: clip.poster, alt: "", loading: "lazy", decoding: "async" });
  const btn = h("button.clip-thumb." + size, { "aria-label": `How to do ${name}, video`, "data-state": "loading", onclick },
    img, h("span.clip-fail", icon("info")), size === "card" ? h("span.clip-badge", icon("play")) : null);
  img.addEventListener("load", () => { btn.dataset.state = "ok"; });
  img.addEventListener("error", () => { btn.dataset.state = "failed"; });
  return btn;
}

/** 48 pt Plan-row slot: the poster, or an info placeholder for an exercise without a clip (names stay aligned). */
export function clipSlot(clip) {
  if (!clip) return h("span.clip-slot", { "data-testid": "clip-slot", "data-state": "none" }, h("span.clip-fail", icon("info")));
  const img = h("img", { src: clip.poster, alt: "", loading: "lazy", decoding: "async" });
  const s = h("span.clip-slot", { "data-testid": "clip-slot", "data-state": "loading" }, img, h("span.clip-fail", icon("info")));
  img.addEventListener("load", () => { s.dataset.state = "ok"; });
  img.addEventListener("error", () => { s.dataset.state = "failed"; });
  return s;
}

/**
 * How-to sheet player: <video muted playsinline loop preload="none">, no controls. Autoplays (start()) unless
 * reduced motion; a blocked play() (Low Power Mode, policy) shows poster + play button, never retried on its own.
 * Returns { el, start, stop }.
 */
export function clipPlayer(clip) {
  const video = h("video", { preload: "none", poster: clip.poster, src: clip.mp4, "aria-hidden": "true" });
  video.muted = true; video.loop = true; video.playsInline = true; video.controls = false;
  ["muted", "loop", "playsinline"].forEach((a) => video.setAttribute(a, ""));
  const playIcon = h("span.clip-play", icon("play"));
  const toggle = h("button.clip-toggle", { "aria-label": "Play demo", onclick: () => (video.paused ? play() : video.pause()) }, playIcon);
  const spinner = h("span.clip-spin", { hidden: true });
  const retry = h("button.btn.ghost.inline", { onclick: () => { el.dataset.state = "paused"; video.load(); play(); } }, "Try again");
  const fail = h("div.clip-error", icon("alert"), h("span", "Clip not available offline."), retry);
  const el = h("div.clip-player", { "data-state": "paused" }, video, toggle, spinner, fail);
  let spinT = null;
  const paint = () => {
    const playing = !video.paused && el.dataset.state !== "failed";
    toggle.setAttribute("aria-label", playing ? "Pause demo" : "Play demo");
    playIcon.hidden = playing;
  };
  function play() {
    const p = video.play();
    if (p && p.catch) p.catch(() => { paint(); }); // blocked: poster + play button stay; errors arrive as "error"
  }
  video.addEventListener("play", paint);
  video.addEventListener("pause", paint);
  video.addEventListener("waiting", () => { clearTimeout(spinT); spinT = setTimeout(() => { spinner.hidden = false; }, 400); });
  video.addEventListener("playing", () => { clearTimeout(spinT); spinner.hidden = true; el.dataset.state = "playing"; paint(); });
  video.addEventListener("error", () => { clearTimeout(spinT); spinner.hidden = true; el.dataset.state = "failed"; paint(); });
  const onVis = () => { if (document.visibilityState === "hidden") video.pause(); };
  document.addEventListener("visibilitychange", onVis);
  paint();
  return {
    el,
    start() { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) play(); },
    stop() {
      clearTimeout(spinT);
      document.removeEventListener("visibilitychange", onVis);
      video.pause(); video.removeAttribute("src"); video.load(); el.remove();
    },
  };
}

// ---------- D-008 visuals (ui/components.md: body map, meta row, ring, rep bars, sparkline, delta chip) ----------

let bodyMapSrc = null;
/** The app calls this once at boot with the text of app/body-map.svg (a copy of ui/body-map.svg). */
export function setBodyMapSource(svgText) {
  const t = document.createElement("template");
  t.innerHTML = svgText.trim();
  bodyMapSrc = t.content.querySelector("svg");
}

const BM_H = { xs: 32, sm: 72, md: 120, lg: 168 };
/** Body map: { primary, secondary } muscle ids; size xs|sm|md|lg (heights 32/72/120/168, both views). */
export function bodyMap(muscles, size = "sm", label = musclesLabel(muscles)) {
  const hgt = typeof size === "number" ? size : BM_H[size];
  if (!bodyMapSrc) return h("span.bm", { role: "img", "aria-label": label, style: { width: `${(hgt * 200) / 210}px`, height: `${hgt}px` } });
  const svg = bodyMapSrc.cloneNode(true);
  svg.removeAttribute("aria-labelledby");
  svg.querySelector("title") && svg.querySelector("title").remove();
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  svg.setAttribute("class", "bm");
  svg.setAttribute("height", String(hgt));
  svg.setAttribute("width", String(Math.round((hgt * 200) / 210)));
  for (const g of svg.querySelectorAll("[data-muscle]")) {
    const id = g.getAttribute("data-muscle");
    g.removeAttribute("id");
    if (muscles.primary.includes(id)) g.setAttribute("data-state", "primary");
    else if (muscles.secondary.includes(id)) g.setAttribute("data-state", "secondary");
  }
  return svg;
}

/** Muscle chips (the body map's legend in the How-to sheet). */
export function muscleChips(ids, kind) {
  return h("div.chips", ids.map((m) => h("span.chip.mchip." + kind, h("i.mdot." + kind), MUSCLE_NAMES[m] || m)));
}

/** Meta row: [{ icon | node, text, label }] icon + number pairs. */
export function metaRow(pairs) {
  return h("div.meta", pairs.filter(Boolean).map((p) => h("span.pair", { "aria-label": p.label },
    p.node || (p.icon ? icon(p.icon) : null), p.text !== undefined ? h("span.num", { "aria-hidden": "true" }, p.text) : null)));
}

/** Ring: value 0..1, centre text (+ small denominator), size 56 | 32. */
export function ring({ value, text = "", denom = "", size = 56, label, full = value >= 1, iconName = null }) {
  const sw = size >= 56 ? 6 : 4;
  const r = (size - sw) / 2;
  const c = 2 * Math.PI * r;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("width", size); svg.setAttribute("height", size);
  svg.innerHTML = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="${sw}"/>` +
    `<circle class="ring-arc" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(${full ? "--success" : "--accent"})" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - value)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
  return h("span.ring" + (size < 56 ? ".sm" : ""), { role: "img", "aria-label": label, style: { width: `${size}px`, height: `${size}px` } }, svg,
    h("span.ring-c", { "aria-hidden": "true" }, iconName ? icon(iconName) : [h("b.num", text), denom ? h("small.num", denom) : null]));
}

/** Rep bars from stats.repBars() data. */
export function repBarsEl(data, units, { prIndex = -1, label } = {}) {
  const w = data.weight !== null && !data.weightChanged ? h("span.rb-w.num", `${fmtNum(toDisplay(data.weight, units))} ${unitLabel(units)}`) : data.weight === null && data.bars.some((b) => b.weight === null) ? h("span.rb-w", "BW") : null;
  return h("div.rb", { "data-testid": "rep-bars", role: "img", "aria-label": label || data.bars.map((b) => b.value).join(", ") }, w,
    h("div.rb-bars", { "aria-hidden": "true" }, h("i.rb-band", { style: { height: `${(1 - data.band[0]) * 32}px` } }),
      data.bars.map((b, i) => h("span.rb-col",
        data.weightChanged && b.weight !== null ? h("small.num.rb-wt", fmtNum(toDisplay(b.weight, units))) : null,
        h("small.num", String(b.value)),
        h("i.rb-bar" + (i === prIndex ? ".pr" : b.top ? ".top" : ""), { style: { height: `${Math.max(2, b.h * 32)}px` } })))));
}

/** Sparkline 64x24 from stats.sparkPoints(). */
export function sparkline(points, label = "") {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 64 24"); svg.setAttribute("width", "64"); svg.setAttribute("height", "24");
  svg.setAttribute("data-spark", "1"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", label);
  const xy = points.map((p) => [3 + p.x * 58, 21 - p.y * 18]);
  if (xy.length > 1) svg.innerHTML = `<polyline points="${xy.map((p) => p.join(",")).join(" ")}" fill="none" stroke="var(--chart-line)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  const last = xy[xy.length - 1];
  svg.innerHTML += `<circle cx="${last[0]}" cy="${last[1]}" r="3" fill="var(--chart-line)"/>`;
  return svg;
}

/** Delta chip from a suggestion's delta. */
export function deltaChip(delta, units) {
  if (!delta) return null;
  if (delta.kind === "up") return h("span.chip.success", { "data-testid": "delta" }, icon("arrow-up"), `+${fmtNum(toDisplay(delta.lb, units))} ${unitLabel(units)}`);
  if (delta.kind === "down") return h("span.chip", { "data-testid": "delta" }, icon("arrow-down"), `−${delta.pct}%`);
  return h("span.chip", { "data-testid": "delta" }, icon("arrow-flat"), "same");
}

/** Accordion row: a 56 button with a chevron; body shown when open. */
export function accordion({ label, iconName = null, open, onToggle, body }) {
  return h("div.acc",
    h("button.row.acc-h", { "aria-expanded": String(!!open), onclick: onToggle },
      iconName ? icon(iconName) : null, h("span.main", label), icon(open ? "chevron-down" : "chevron")),
    open ? h("div.acc-b", body) : null);
}

/** 32/40/48 tile: clip poster, else equipment icon (or a given node) on --surface-2. */
export function exTile({ clip, equipment, size = 32, label, node = null }) {
  const t = h("span.tile-x", { role: "img", "aria-label": label, style: { width: `${size}px`, height: `${size}px` } });
  if (clip) t.append(h("img", { src: clip.poster, alt: "", loading: "lazy", decoding: "async" }));
  else t.append(node || eqIconPlain(equipment));
  return t;
}
function eqIconPlain(equipment) { const s = icon("eq-" + (equipment || "other")); return s; }
