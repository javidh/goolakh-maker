// Feedback overlay rules (ui/feedback.md, D-013). Pure, so they are unit-tested; feedback.js is the browser glue.

export const MAX_MS = 5 * 60 * 1000; // auto-stop at 5:00
const clock = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** Send is enabled with text or >= 1 s of audio. */
export const canSend = ({ text, audioMs }) => !!String(text || "").trim() || audioMs >= 1000;

/** Closing: "close" at once (< 2 s of audio and no text: an accidental open costs nothing) or "ask" (Discard this note?). */
export const closeAction = ({ text, audioMs }) => (!String(text || "").trim() && audioMs < 2000 ? "close" : "ask");

export const shouldAutoStop = (ms) => ms >= MAX_MS;

/** "denied" (permission refused, retry allowed) or "nomic" (no device / no recorder). */
export const micError = (err) => (err && (err.name === "NotAllowedError" || err.name === "SecurityError" || err.name === "PermissionDeniedError") ? "denied" : "nomic");

/** The status row's words. mode: waiting | recording | recorded | typing | denied | nomic. */
export function statusText({ mode, ms = 0, reachable = true, auto = false }) {
  if (mode === "waiting") return "Waiting for the mic…";
  if (mode === "recording") return `Recording ${clock(ms)}${reachable ? "" : " · text later"}`;
  if (mode === "recorded") return auto ? `Stopped at ${clock(ms)}` : `Recorded ${clock(ms)}`;
  if (mode === "typing") return "Typing";
  if (mode === "denied") return "Mic is off";
  return "Type your note";
}
