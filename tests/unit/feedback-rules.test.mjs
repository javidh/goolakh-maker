// ui/feedback.md (D-013) rules as pure functions: Send enabled, closing, auto-stop, status line.
import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../../app/js/feedback-rules.js";

test("Send is enabled with text or >= 1 s of audio (recording counts its time so far)", () => {
  assert.equal(R.canSend({ text: "", audioMs: 0 }), false);
  assert.equal(R.canSend({ text: "  ", audioMs: 999 }), false);
  assert.equal(R.canSend({ text: "x", audioMs: 0 }), true);
  assert.equal(R.canSend({ text: "", audioMs: 1000 }), true);
});

test("close: < 2 s of audio and no text closes at once; otherwise ask", () => {
  assert.equal(R.closeAction({ text: "", audioMs: 1999 }), "close");
  assert.equal(R.closeAction({ text: "", audioMs: 2000 }), "ask");
  assert.equal(R.closeAction({ text: "a", audioMs: 0 }), "ask");
});

test("auto-stop at 5:00", () => {
  assert.equal(R.MAX_MS, 300000);
  assert.equal(R.shouldAutoStop(299999), false);
  assert.equal(R.shouldAutoStop(300000), true);
});

test("status text per state", () => {
  assert.equal(R.statusText({ mode: "waiting" }), "Waiting for the mic…");
  assert.equal(R.statusText({ mode: "recording", ms: 12000, reachable: true }), "Recording 0:12");
  assert.equal(R.statusText({ mode: "recording", ms: 75000, reachable: false }), "Recording 1:15 · text later");
  assert.equal(R.statusText({ mode: "recorded", ms: 12000 }), "Recorded 0:12");
  assert.equal(R.statusText({ mode: "recorded", ms: 300000, auto: true }), "Stopped at 5:00");
  assert.equal(R.statusText({ mode: "typing" }), "Typing");
  assert.equal(R.statusText({ mode: "denied" }), "Mic is off");
  assert.equal(R.statusText({ mode: "nomic" }), "Type your note");
});

test("mic error names: denied vs no mic", () => {
  assert.equal(R.micError({ name: "NotAllowedError" }), "denied");
  assert.equal(R.micError({ name: "SecurityError" }), "denied");
  assert.equal(R.micError({ name: "NotFoundError" }), "nomic");
});
