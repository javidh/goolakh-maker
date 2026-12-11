// ui/feedback.md (D-013): opening the overlay starts recording at once; Stop / Send; mic denied; recording still
// works and queues its audio when the Mac is unreachable; closing a < 2 s recording costs nothing.
import { test, expect } from "@playwright/test";
import { seed } from "./helpers.mjs";

/** A fake mic + MediaRecorder (WebKit in Playwright has no real mic). mode: "ok" | "deny". */
async function fakeMic(page, mode = "ok") {
  await page.addInitScript((mode) => {
    const md = navigator.mediaDevices || {};
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: md });
    md.getUserMedia = () => {
      window.__gumCalls = (window.__gumCalls || 0) + 1;
      if (mode === "deny") return Promise.reject(Object.assign(new Error("denied"), { name: "NotAllowedError" }));
      const track = { label: "Fake mic", stop() {}, getSettings: () => ({}) };
      return Promise.resolve({ getTracks: () => [track], getAudioTracks: () => [track] });
    };
    class FakeRecorder {
      constructor() { this.mimeType = "audio/mp4"; this.state = "inactive"; }
      static isTypeSupported(t) { return t === "audio/mp4"; }
      start(ms) { this.state = "recording"; this.t = setInterval(() => this.ondataavailable && this.ondataavailable({ data: new Blob(["x"], { type: "audio/mp4" }) }), ms || 500); }
      stop() { clearInterval(this.t); this.state = "inactive"; setTimeout(() => this.onstop && this.onstop(), 0); }
    }
    window.MediaRecorder = FakeRecorder;
  }, mode);
}
const ov = (page) => page.getByRole("dialog", { name: "Feedback" });

test("opening starts recording; Stop keeps the audio; Send delivers it", async ({ page }) => {
  await fakeMic(page);
  await seed(page);
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(ov(page).getByRole("status")).toContainText(/Recording 0:0\d/);
  await expect(ov(page).getByRole("textbox")).not.toBeFocused(); // the keyboard would cover Stop/Send
  await page.waitForTimeout(1200);
  await ov(page).getByRole("button", { name: "Stop" }).click();
  await expect(ov(page).getByRole("status")).toContainText(/Recorded 0:0\d/);
  await expect(ov(page).getByRole("button", { name: "Record again" })).toBeVisible();
  await ov(page).getByRole("button", { name: "Send" }).click();
  await expect(ov(page)).toHaveCount(0);
  await expect(page.getByText(/Sent ✓|Transcribing…/)).toBeVisible();
});

test("an accidental open (< 2 s, no text) closes at once without a dialog", async ({ page }) => {
  await fakeMic(page);
  await seed(page);
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(ov(page).getByRole("status")).toContainText("Recording");
  await ov(page).getByRole("button", { name: "Close" }).click();
  await expect(ov(page)).toHaveCount(0);
  await expect(page.getByText("Discard this note?")).toHaveCount(0);
});

test("mic denied: 'Mic is off' with the Settings hint, typing focused, Record retries", async ({ page }) => {
  await fakeMic(page, "deny");
  await seed(page);
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(ov(page).getByRole("status")).toContainText("Mic is off");
  await expect(ov(page).getByText("Allow it in iOS Settings › Apps › Safari › Microphone.")).toBeVisible();
  await expect(ov(page).getByRole("textbox")).toBeFocused();
  await ov(page).getByRole("button", { name: "Record", exact: true }).click();
  await expect(ov(page).getByRole("status")).toContainText("Mic is off");
  expect(await page.evaluate(() => window.__gumCalls)).toBe(2);
});

test("Mac unreachable: recording still works ('text later') and the note queues with its audio", async ({ page, context }) => {
  await fakeMic(page);
  await seed(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(ov(page).getByRole("status")).toContainText("· text later");
  await page.waitForTimeout(1200);
  await ov(page).getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Saved, will send when online")).toBeVisible();
  await expect(page.getByTestId("feedback-badge")).toBeVisible();
  const queued = await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open("gmfb", 1);
    r.onsuccess = () => { const q = r.result.transaction("queue").objectStore("queue").getAll(); q.onsuccess = () => res(q.result); };
  }));
  expect(queued.some((q) => q.audio && q.transcribe === true)).toBe(true);
  await context.setOffline(false);
});

test("Type instead: stops the mic, drops the audio, focuses the text", async ({ page }) => {
  await fakeMic(page);
  await seed(page);
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(ov(page).getByRole("status")).toContainText("Recording");
  await ov(page).getByRole("button", { name: "Type instead" }).click();
  await expect(ov(page).getByRole("status")).toContainText("Typing");
  await expect(ov(page).getByRole("textbox")).toBeFocused();
  await expect(ov(page).getByRole("button", { name: "Record", exact: true })).toBeVisible();
});
