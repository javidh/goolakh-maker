// Feedback overlay (ui/feedback.md, D-003; mirrors P-001 scripts/playtest-feedback.js, D-068/D-077/D-080/D-088 there).
// Self-contained: own CSS prefix "gmfb", own IndexedDB "gmfb"/"queue", no imports from app screens. The app calls
// window.gmFeedback.open({ state, about }) and listens for "gmfb:queue" events ({ detail: { count } }) for the badge.
// - D-013: opening starts recording at once (getUserMedia is called inside the tap, before any await); states and
//   rules per ui/feedback.md (pure rules in feedback-rules.js). Recording works without the Mac: the audio is queued
//   with transcribe:true. Auto-stop at 5:00 and when the page goes to the background.
// - Note + kind ("do" Do this | "ask" What do you think?) + optional voice. Voice records with MediaRecorder; while
//   recording, the whole recording so far is POSTed to /feedback/transcribe every 1.5 s and the text box follows it
//   (until the user edits it). Send never waits: the overlay closes, a toast says Sending… / Sent ✓ / Saved, will send
//   when online. A recording whose transcript has not caught up is sent with transcribe:true (draft:true unless edited)
//   so the Mac transcribes it whole.
// - Virtual loopback mics (BlackHole etc.) are swapped for a real input; a silent input shows a warning.
// - Offline: js/feedback-queue.js keeps the note in IndexedDB and retries on load, online, visible and every 60 s;
//   items leave the queue only after a 200 and are sent with offline:true and their original ts.
// - My notes: queued notes (edit/delete here) and notes still in the Mac inbox (edit = PUT, delete = DELETE).
// - Base URL: same origin, or the Mac's tailnet URL when served from github.io (config.js).
import { feedbackBase, APP_VERSION } from "../config.js";
import { createQueue } from "./feedback-queue.js";
import * as R from "./feedback-rules.js";

const BASE = feedbackBase(location);
const TICK_MS = 1500;
const SILENT_MS = 3000;
const VIRTUAL_MIC = /blackhole|soundflower|loopback|virtual|vb-?cable|vb-audio|zoomaudiodevice|teams audio|ishowu|background music|aggregate device|multi-output/i;
const MIC_OPTS = { echoCancellation: true, noiseSuppression: true };

const CSS = `
#gmfb{position:fixed;inset:0;z-index:var(--z-feedback,400);background:var(--bg);color:var(--text);display:flex;flex-direction:column;gap:var(--sp-3);
padding:calc(env(safe-area-inset-top) + 8px) calc(env(safe-area-inset-right) + var(--gutter)) calc(env(safe-area-inset-bottom) + 12px) calc(env(safe-area-inset-left) + var(--gutter));
max-width:var(--col-max);margin:0 auto;font:var(--fs-body)/var(--lh-body) var(--font)}
#gmfb *{box-sizing:border-box}
#gmfb .hd{display:flex;align-items:center;gap:var(--sp-2);min-height:44px}
#gmfb .hd .t{flex:1;font-size:var(--fs-title);font-weight:var(--fw-semi)}
#gmfb button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#gmfb .x{width:44px;height:44px;display:grid;place-items:center;border-radius:50%;color:var(--text-2)}
#gmfb .sec{min-height:44px;padding:0 var(--sp-4);border-radius:var(--r-md);background:var(--surface-2);border:1px solid var(--line);font-weight:var(--fw-semi)}
#gmfb .pri{min-height:52px;border-radius:var(--r-md);background:var(--accent);color:var(--on-accent);font-weight:var(--fw-bold)}
#gmfb .bar{display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-2)}
#gmfb .bar .sec{min-height:52px}
#gmfb button:disabled{opacity:.4}
#gmfb .rec{display:flex;align-items:center;gap:var(--sp-2);color:var(--text-2);font-size:var(--fs-small);min-height:22px}
#gmfb .dot{width:12px;height:12px;border-radius:50%;background:var(--surface-3);flex:none}
#gmfb .dot.on{background:var(--danger);animation:gmfbp var(--live-pulse,1600ms) ease-in-out infinite}
@keyframes gmfbp{50%{opacity:.35}}
@media (prefers-reduced-motion: reduce){#gmfb .dot.on{animation:none}}
#gmfb .rec .st{flex:1}
#gmfb .rec.on .st{color:var(--danger);font-weight:var(--fw-semi)}
#gmfb .rec.off .st{color:var(--warn)}
#gmfb .rec .gh{min-height:44px;padding:0 var(--sp-2);color:var(--accent);font-weight:var(--fw-semi)}
#gmfb .rec svg{width:20px;height:20px;flex:none}
#gmfb .rec.off svg{color:var(--warn)}
#gmfb .bar.one{grid-template-columns:1fr}
#gmfb .bar button{min-height:var(--tap-log,64px);display:flex;align-items:center;justify-content:center;gap:8px}
#gmfb textarea.live{border:2px solid var(--danger)}
#gmfb .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
#gmfb .lvl{height:8px;border-radius:4px;background:var(--surface-2);overflow:hidden}
#gmfb .lvl i{display:block;height:100%;width:0;background:var(--success)}
#gmfb textarea{flex:1;min-height:120px;width:100%;background:var(--surface-2);color:var(--text);border:1px solid var(--line);border-radius:var(--r-md);padding:var(--sp-3);font:inherit;font-size:19px;line-height:1.4;resize:none}
#gmfb textarea:focus{outline:none;border-color:var(--accent)}
#gmfb .about{font-size:var(--fs-caption);color:var(--text-3)}
#gmfb .warn{font-size:var(--fs-caption);color:var(--warn)}
#gmfb select{display:block;width:100%;min-height:48px;padding:0 var(--sp-4);border-radius:var(--r-md);border:1px solid var(--line);background:var(--surface-2);color:var(--text);font:inherit;font-weight:var(--fw-semi);-webkit-appearance:none;appearance:none}
#gmfb select.ask{border-color:var(--warn);color:var(--warn)}
#gmfb .ls{position:absolute;inset:0;background:var(--bg);display:flex;flex-direction:column;gap:var(--sp-3);padding:inherit;overflow:auto}
#gmfb .it{display:block;width:100%;text-align:left;background:var(--surface-1);border-radius:var(--r-lg);padding:var(--sp-3) var(--sp-4)}
#gmfb .it .meta{display:flex;gap:var(--sp-2);align-items:center;font-size:var(--fs-caption);color:var(--text-2);margin-bottom:var(--sp-1)}
#gmfb .chip{display:inline-flex;align-items:center;height:24px;padding:0 var(--sp-2);border-radius:999px;background:var(--surface-3);color:var(--text-2);font-weight:var(--fw-semi)}
#gmfb .chip.ask{color:var(--info)}
#gmfb .chip.q{background:var(--warn-soft);color:var(--warn)}
#gmfb .txt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#gmfb .hint{color:var(--text-3);font-size:var(--fs-small)}
#gmfb .dlg{position:absolute;inset:0;background:var(--scrim);display:grid;place-items:center}
#gmfb .dlg>div{width:min(calc(100% - 48px),340px);background:var(--surface-1);border-radius:var(--r-xl);padding:var(--sp-6);display:flex;flex-direction:column;gap:var(--sp-2)}
#gmfb .dlg .t{font-size:var(--fs-title);font-weight:var(--fw-semi);margin-bottom:var(--sp-3)}
#gmfb .danger{min-height:52px;border-radius:var(--r-md);background:var(--danger-soft);color:var(--danger);font-weight:var(--fw-semi)}
#gmfbt{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 8px);z-index:var(--z-toast,300);pointer-events:none;
min-height:40px;padding:8px 16px;background:var(--surface-3);color:var(--text);border-radius:999px;font:var(--fw-semi) var(--fs-small)/var(--lh-small) var(--font);box-shadow:var(--shadow-float);max-width:calc(100% - 32px)}
`;

const SVG = {
  close: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></svg>',
  mic: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
};

function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v;
    else if (k === "class") e.className = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}

// ---------- network ----------
async function http(method, path, body, timeoutMs = 15000) {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const t = ctl && setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(BASE + path, {
      method, signal: ctl && ctl.signal, cache: "no-store",
      headers: body instanceof Blob ? { "Content-Type": body.type || "audio/webm" } : body ? { "Content-Type": "application/json" } : {},
      body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try { data = await r.json(); } catch (e) { /* not json */ }
    return { ok: r.ok, status: r.status, ...(data || {}) };
  } finally { if (t) clearTimeout(t); }
}

// ---------- IndexedDB queue store ----------
function idbStore() {
  let dbp = null;
  const db = () => (dbp ||= new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error("no IndexedDB"));
    const r = indexedDB.open("gmfb", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("queue", { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }).catch((e) => { dbp = null; throw e; }));
  const tx = (mode, fn) => db().then((d) => new Promise((res, rej) => {
    const t = d.transaction("queue", mode);
    const q = fn(t.objectStore("queue"));
    t.oncomplete = () => res(q && q.result);
    t.onerror = () => rej(t.error);
  }));
  const mem = new Map(); // fallback when IndexedDB is unavailable (private mode): lives until reload
  return {
    all: () => tx("readonly", (s) => s.getAll()).then((v) => (v || []).sort((a, b) => a.ts - b.ts)).catch(() => [...mem.values()]),
    put: (it) => tx("readwrite", (s) => s.put(it)).catch(() => { mem.set(it.id, it); }),
    del: (id) => tx("readwrite", (s) => s.delete(id)).catch(() => { mem.delete(id); }),
  };
}

const queue = createQueue({
  store: idbStore(),
  post: (body) => http("POST", "/feedback", body, 60000),
  put: (stamp, body) => http("PUT", `/feedback/${encodeURIComponent(stamp)}`, body),
});

let queuedCount = 0;
async function announce() {
  queuedCount = (await queue.list()).length;
  window.dispatchEvent(new CustomEvent("gmfb:queue", { detail: { count: queuedCount } }));
  return queuedCount;
}
async function flush() { try { await queue.flush(); } finally { await announce(); } }
window.addEventListener("online", flush);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") flush(); });
setInterval(flush, 60000);
setTimeout(flush, 1500);

// ---------- toast ----------
let toastT = null;
function toast(text, ms = 2500) {
  let t = document.getElementById("gmfbt");
  if (!t) { t = el("div", { id: "gmfbt", role: "status", "aria-live": "polite" }); document.body.append(t); }
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, ms);
}

function blobToB64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const s = String(r.result); res(s.slice(s.indexOf(",") + 1)); };
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

function pickType() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const c of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"]) {
    try { if (MediaRecorder.isTypeSupported(c)) return c; } catch (e) { /* ignore */ }
  }
  return "";
}

async function realMic(stream) {
  const tr = stream.getAudioTracks()[0];
  if (!tr || !VIRTUAL_MIC.test(tr.label || "") || !navigator.mediaDevices.enumerateDevices) return stream;
  try {
    const cur = tr.getSettings ? tr.getSettings().deviceId : "";
    const ds = await navigator.mediaDevices.enumerateDevices();
    const real = ds.filter((d) => d.kind === "audioinput" && d.label && !VIRTUAL_MIC.test(d.label) && d.deviceId !== cur);
    const pick = real.find((d) => d.deviceId === "default") || real.find((d) => d.deviceId !== "communications");
    if (!pick) return stream;
    const better = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: pick.deviceId }, ...MIC_OPTS } });
    stream.getTracks().forEach((t) => t.stop());
    return better;
  } catch (e) { return stream; }
}

// ---------- overlay ----------
let S = null; // the open overlay's state

const canRecord = () => pickType() !== null && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const getMic = () => navigator.mediaDevices.getUserMedia({ audio: MIC_OPTS });

function open({ state = {}, about = "" } = {}) {
  if (S) return;
  // iOS needs the mic request inside the tap: call getUserMedia now, before building anything or awaiting.
  const mic = canRecord() ? getMic() : null;
  if (!document.getElementById("gmfbcss")) document.head.append(el("style", { id: "gmfbcss" }, CSS));
  const s = (S = { state, about, chunks: [], type: pickType(), edited: false, live: "", gen: 0, reachable: null, mode: mic ? "waiting" : "nomic", recMs: 0, auto: false });
  const ta = el("textarea", { placeholder: "What should change? Talk, or type here.", "aria-label": "Your note", oninput: () => { s.edited = true; sync(); } });
  const kind = el("select", { "aria-label": "Note kind", onchange: () => { kind.className = kind.value === "ask" ? "ask" : ""; } },
    el("option", { value: "do" }, "Do this"), el("option", { value: "ask" }, "What do you think?"));
  const dot = el("span", { class: "dot" });
  const ico = el("span", { hidden: true });
  const status = el("span", { class: "st" }, "");
  const typeBtn = el("button", { class: "gh", onclick: () => typeInstead() }, el("span", { html: SVG.keyboard }), "Type instead");
  const lvl = el("div", { class: "lvl", hidden: true }, el("i"));
  const warn = el("div", { class: "warn" });
  const hint = el("div", { class: "hint", hidden: true }, "Allow it in iOS Settings › Apps › Safari › Microphone.");
  const recBtn = el("button", { class: "sec", onclick: () => leftButton() }, "Record");
  const send = el("button", { class: "pri", onclick: () => doSend(), disabled: true }, "Send");
  const bar = el("div", { class: "bar" }, recBtn, send);
  const sr = el("div", { class: "sr", "aria-live": "assertive" });
  const root = el("div", { id: "gmfb", role: "dialog", "aria-modal": "true", "aria-label": "Feedback" },
    el("div", { class: "hd" }, el("div", { class: "t" }, "Feedback"),
      el("button", { class: "sec", onclick: () => notesPanel() }, "My notes"),
      el("button", { class: "x", "aria-label": "Close", html: SVG.close, onclick: () => tryClose() })),
    el("div", { class: "rec" }, dot, ico, el("span", { class: "st", role: "status" }, status), typeBtn), hint, lvl, warn, ta,
    el("div", { class: "about" }, about ? `About: ${about}` : ""),
    kind, bar, sr);
  Object.assign(s, { root, ta, kind, dot, status, lvl, warn, recBtn, send });
  document.body.append(root);
  history.pushState({ gmfb: 1 }, "");
  window.addEventListener("popstate", onPop);
  const onVis = () => { if (document.visibilityState === "hidden" && s.mode === "recording") stopRec(); };
  document.addEventListener("visibilitychange", onVis);
  s.cleanup = () => { document.removeEventListener("visibilitychange", onVis); clearInterval(s.ticker); };
  s.ticker = setInterval(() => {
    if (S !== s) return clearInterval(s.ticker);
    if (s.mode === "recording" && R.shouldAutoStop(audioMs())) { s.auto = true; stopRec(); }
    paint();
  }, 250);
  // Is the Mac reachable (Whisper lives there)? Recording works either way; without it the words come later.
  http("GET", "/feedback/list", null, 3000).then((r) => { s.reachable = r.ok; }).catch(() => { s.reachable = false; }).then(() => {
    if (S === s && !s.reachable) ta.placeholder = "Words appear after sending. You can also type.";
    paint();
  });
  if (mic) { sr.textContent = "Recording. Double-tap Stop or Send."; startRec(mic); }
  else setTimeout(() => ta.focus(), 50);
  paint();

  function audioMs() { return s.mode === "recording" ? Date.now() - s.started : s.blob ? s.recMs : 0; }
  function sync() { send.disabled = !R.canSend({ text: ta.value, audioMs: audioMs() }); }
  function paint() {
    const m = s.mode;
    status.textContent = R.statusText({ mode: m, ms: m === "recording" ? audioMs() : s.recMs, reachable: s.reachable !== false, auto: s.auto });
    root.querySelector(".rec").className = "rec" + (m === "recording" ? " on" : m === "denied" ? " off" : "");
    dot.hidden = !(m === "recording" || m === "waiting");
    dot.classList.toggle("on", m === "recording");
    ico.hidden = !(m === "typing" || m === "nomic" || m === "denied");
    ico.innerHTML = m === "denied" ? SVG.alert : SVG.keyboard;
    typeBtn.hidden = !(m === "recording" || m === "waiting");
    hint.hidden = m !== "denied";
    lvl.hidden = m !== "recording";
    ta.classList.toggle("live", m === "recording");
    const left = m === "recording" || m === "waiting" ? ["stop", "Stop"] : m === "recorded" ? ["mic", "Record again"] : ["mic", "Record"];
    if (recBtn.dataset.l !== left[1]) { recBtn.replaceChildren(el("span", { html: SVG[left[0]] }), left[1]); recBtn.dataset.l = left[1]; }
    recBtn.disabled = m === "waiting";
    recBtn.hidden = m === "nomic";
    bar.classList.toggle("one", m === "nomic");
    sync();
  }

  function leftButton() {
    if (s.mode === "recording") return stopRec();
    if (s.mode === "waiting" || s.mode === "nomic") return;
    // Record / Record again / retry after a denial: the click is the gesture; ask for the mic before any await.
    startRec(getMic());
  }

  async function startRec(micPromise) {
    s.gen++;
    const gen = s.gen;
    s.chunks = []; s.blob = null; s.recMs = 0; s.auto = false; s.liveFor = 0;
    s.mode = "waiting"; paint();
    let stream;
    try {
      stream = await realMic(await micPromise);
    } catch (err) {
      if (S !== s || gen !== s.gen) return;
      s.mode = R.micError(err);
      paint();
      ta.focus();
      return;
    }
    if (S !== s || gen !== s.gen) { stream.getTracks().forEach((t) => t.stop()); return; }
    s.stream = stream;
    let mr;
    try { mr = s.type ? new MediaRecorder(stream, { mimeType: s.type }) : new MediaRecorder(stream); } catch (e) {
      try { mr = new MediaRecorder(stream); } catch (e2) { stream.getTracks().forEach((t) => t.stop()); s.mode = "nomic"; paint(); ta.focus(); return; }
    }
    s.mr = mr;
    mr.ondataavailable = (e) => { if (e.data && e.data.size && gen === s.gen) s.chunks.push(e.data); };
    mr.start(500);
    s.type = mr.mimeType || s.type || "audio/webm";
    s.recording = true; s.started = Date.now();
    s.mode = "recording";
    const label = (stream.getAudioTracks()[0] || {}).label || "";
    meter(s, stream, label);
    liveLoop(s, gen);
    paint();
  }

  function stopRec() {
    if (!s.mr) return Promise.resolve(null);
    if (s.stopped) return s.stopped;
    s.recMs = Date.now() - s.started;
    s.mode = "recorded";
    s.recording = false;
    paint();
    s.stopped = new Promise((res) => {
      const t = setTimeout(res, 3000);
      s.mr.onstop = () => { clearTimeout(t); res(); };
      try { s.mr.stop(); } catch (e) { clearTimeout(t); res(); }
    }).then(() => {
      if (s.stream) s.stream.getTracks().forEach((t) => t.stop());
      return s.chunks.length ? new Blob(s.chunks, { type: s.type }) : null;
    });
    return s.stopped.then((b) => { s.blob = b; s.stopped = null; s.mr = null; paint(); if (b) catchUp(s); return b; });
  }

  function typeInstead() {
    s.gen++;
    if (s.mr) { try { s.mr.stop(); } catch (e) { /* ignore */ } s.mr = null; }
    if (s.stream) s.stream.getTracks().forEach((t) => t.stop());
    s.recording = false; s.chunks = []; s.blob = null; s.recMs = 0; s.stopped = null;
    s.mode = "typing";
    paint();
    ta.focus();
  }

  async function doSend() {
    const wasRecording = s.mode === "recording";
    const note = ta.value.trim();
    const k = kind.value;
    const edited = s.edited;
    const blobP = wasRecording ? stopRec() : Promise.resolve(s.blob);
    const caughtUp = !wasRecording && s.liveFor === s.chunks.length && !!s.chunks.length;
    closeNow();
    const blob = await blobP;
    toast(blob && !note ? "Transcribing…" : "Sending…", 20000);
    const body = { note, kind: k, version: APP_VERSION, screen: state.route || location.hash, state };
    if (blob) {
      body.audio = await blobToB64(blob);
      body.audio_type = blob.type;
      if (!caughtUp) { body.transcribe = true; if (!edited) body.draft = true; }
    }
    const r = await queue.send(body);
    toast(r.status === "sent" ? "Sent ✓" : "Saved, will send when online", 2600);
    announce();
  }

  function tryClose() {
    if (R.closeAction({ text: ta.value, audioMs: audioMs() }) === "close") return closeNow();
    const d = el("div", { class: "dlg" }, el("div", { role: "dialog", "aria-label": "Discard this note?" },
      el("div", { class: "t" }, "Discard this note?"),
      el("button", { class: "danger", onclick: () => closeNow() }, "Discard"),
      el("button", { class: "sec", onclick: () => d.remove() }, s.mode === "recording" ? "Keep recording" : "Keep writing")));
    root.append(d);
  }

  function notesPanel() { showNotes(s); }
}

function onPop() { if (S) closeNow(true); }

function closeNow(fromPop = false) {
  const s = S;
  if (!s) return;
  S = null;
  s.gen++;
  if (s.cleanup) s.cleanup();
  if (s.recording && s.mr) { try { s.mr.stop(); } catch (e) { /* ignore */ } }
  if (s.stream) s.stream.getTracks().forEach((t) => t.stop());
  if (s.raf) cancelAnimationFrame(s.raf);
  if (s.ac) s.ac.close().catch(() => {});
  s.root.remove();
  window.removeEventListener("popstate", onPop);
  if (!fromPop) history.back();
}

function meter(s, stream, label) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    s.ac = new AC();
    const an = s.ac.createAnalyser();
    an.fftSize = 512;
    s.ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize);
    let silentSince = Date.now();
    const bar = s.lvl.firstChild;
    const loop = () => {
      if (!s.recording) return;
      an.getByteTimeDomainData(buf);
      let peak = 0;
      for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
      bar.style.width = `${Math.min(100, (peak / 128) * 160)}%`;
      if (peak > 2) silentSince = Date.now();
      s.warn.textContent = Date.now() - silentSince > SILENT_MS ? "No sound from this mic. Check the input, or type." : "";
      s.raf = requestAnimationFrame(loop);
    };
    loop();
  } catch (e) { /* no meter */ }
}

// Live transcript: send the whole recording so far every TICK_MS; the text box follows until the user edits it.
async function liveLoop(s, gen) {
  while (S === s && s.recording && gen === s.gen) {
    await new Promise((r) => setTimeout(r, TICK_MS));
    await catchUp(s);
  }
}
async function catchUp(s) {
  const n = s.chunks.length;
  if (!n || s.busy || s.liveFor === n) return;
  s.busy = true;
  try {
    const r = await http("POST", "/feedback/transcribe", new Blob(s.chunks.slice(0, n), { type: s.type }), 30000);
    if (r.text && S === s) {
      s.liveFor = n;
      if (!s.edited) { s.ta.value = r.text; s.send.disabled = false; }
    }
  } catch (e) { /* offline: the Mac transcribes when it gets the note */ } finally { s.busy = false; }
}

// ---------- My notes ----------
async function showNotes(s) {
  const panel = el("div", { class: "ls" });
  s.root.append(panel);
  const back = () => panel.remove();
  const head = el("div", { class: "hd" }, el("button", { class: "x", "aria-label": "Back", html: SVG.back, onclick: back }), el("div", { class: "t" }, "My notes"));
  panel.append(head, el("div", { class: "hint" }, "Loading…"));
  const queued = (await queue.list()).filter((x) => x.type === "note");
  let sent = [];
  let reachable = true;
  try { const r = await http("GET", "/feedback/list", null, 5000); sent = r.ok ? r.items || [] : []; reachable = r.ok; } catch (e) { reachable = false; }
  panel.lastChild.remove();
  const rows = [
    ...queued.map((q) => ({ ts: q.ts, kind: q.kind || "do", text: q.note || "(voice note)", queued: true, id: q.id })),
    ...sent.map((x) => ({ ts: x.ts, kind: x.kind, text: x.text, queued: false, stamp: x.stamp })),
  ].sort((a, b) => b.ts - a.ts);
  if (!rows.length) panel.append(el("div", { class: "hint" }, "No notes yet."));
  if (!reachable) panel.append(el("div", { class: "hint" }, "The Mac isn't reachable: sent notes show when you're back on it."));
  for (const r of rows) {
    panel.append(el("button", { class: "it", onclick: () => editNote(s, panel, r) },
      el("div", { class: "meta" }, el("span", { class: "chip" + (r.kind === "ask" ? " ask" : "") }, r.kind === "ask" ? "Ask" : "Do this"),
        r.queued ? el("span", { class: "chip q" }, "Waiting to send") : el("span", {}, "Sent"),
        el("span", {}, new Date(r.ts).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }))),
      el("div", { class: "txt" }, r.text)));
  }
}

function editNote(s, panel, r) {
  const ed = el("div", { class: "ls" });
  const ta = el("textarea", { "aria-label": "Edit note" });
  ta.value = r.text;
  const kind = el("select", { "aria-label": "Note kind" }, el("option", { value: "do" }, "Do this"), el("option", { value: "ask" }, "What do you think?"));
  kind.value = r.kind;
  const msg = el("div", { class: "hint" });
  const done = () => { ed.remove(); panel.remove(); showNotes(s); };
  ed.append(
    el("div", { class: "hd" }, el("button", { class: "x", "aria-label": "Back", html: SVG.back, onclick: () => ed.remove() }), el("div", { class: "t" }, "Edit note")),
    ta, kind, msg,
    el("button", { class: "pri", onclick: async () => {
      const note = ta.value.trim();
      if (!note) { msg.textContent = "Empty: use Delete to remove it."; return; }
      if (r.queued) { await queue.update(r.id, { note, kind: kind.value }); return done(); }
      const res = await queue.editSent(r.stamp, { note, kind: kind.value });
      if (res.status === "queued") toast("Saved on this phone: the edit sends when back online.");
      announce();
      done();
    } }, "Save"),
    el("button", { class: "danger", onclick: async () => {
      if (r.queued) { await queue.remove(r.id); announce(); return done(); }
      try { const x = await http("DELETE", `/feedback/${encodeURIComponent(r.stamp)}`); if (!x.ok && x.status !== 404) throw new Error(); done(); }
      catch (e) { msg.textContent = "The Mac isn't reachable. Try again when you're back on it."; }
    } }, "Delete"));
  s.root.append(ed);
}

window.gmFeedback = { open, queued: () => queuedCount, flush };
