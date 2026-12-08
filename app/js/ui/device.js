// Device glue: platform checks, Wake Lock, rest-end beep (Web Audio, generated), vibration.

export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const isStandalone = () => navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
export const canVibrate = () => typeof navigator.vibrate === "function";

// ---- Wake Lock: held while in workout mode (setting on); re-requested when the page is visible again.
let lock = null;
let want = false;
async function grab() {
  if (!want || lock || !("wakeLock" in navigator) || document.visibilityState !== "visible") return;
  try { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } catch (e) { lock = null; }
}
document.addEventListener("visibilitychange", grab);
export function keepAwake(on) {
  want = on;
  if (on) grab();
  else if (lock) { lock.release().catch(() => {}); lock = null; }
}

// ---- Beep: unlocked by a user gesture (the first Log set tap), then playable from timers.
let ctx = null;
export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state === "suspended") ctx.resume();
  } catch (e) { ctx = null; }
}
/** Short 2-tone beep, ~0.4 s. */
export function beep() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [[880, 0], [1320, 0.2]].forEach(([f, d]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.4, t + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.18);
    o.connect(g).connect(ctx.destination);
    o.start(t + d);
    o.stop(t + d + 0.2);
  });
}
export function vibrate(pattern) { if (canVibrate()) try { navigator.vibrate(pattern); } catch (e) { /* ignore */ } }
