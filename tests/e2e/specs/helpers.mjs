// Shared e2e helpers. State is seeded through the app's own store module (same code path as the app).
import { expect } from "@playwright/test";

/** Fresh app with settings saved (skips Welcome), optional sessions. */
export async function seed(page, { settings = { units: "lb" }, sessions = [], activeSessionId = null } = {}) {
  await page.goto("/#/today");
  await page.evaluate(async ({ settings, sessions, activeSessionId }) => {
    const m = await import("./js/store.js");
    const b = await m.openBackend();
    let s = m.withSettings(m.emptyState(), { createdAt: new Date().toISOString(), installHintShown: true, ...settings });
    s = { ...s, sessions, activeSessionId };
    await m.saveState(b, s);
  }, { settings, sessions, activeSessionId });
  await page.goto("/#/today");
  await page.reload();
  await page.locator("#app .topbar").waitFor(); // booted: plan and clips loaded (tests may go offline next)
}

/** A completed fixture session (Workout A) on a given ISO start. Weights in lb (schema 2, D-008). */
export function session(id, startedAt, squat = [[10, 12], [10, 12], [10, 12]], plank = [30, 30]) {
  const end = new Date(Date.parse(startedAt) + 47 * 60000).toISOString();
  return {
    id, workoutId: "A", week: 1, startedAt, endedAt: end, updatedAt: end, note: "",
    entries: [
      { slot: 0, plannedId: "goblet-squat", exerciseId: "goblet-squat", status: "done", extra: 0, note: "",
        sets: squat.map(([weight, reps]) => ({ weight, reps, seconds: null, loggedAt: startedAt })) },
      { slot: 1, plannedId: "plank", exerciseId: "plank", status: plank.length ? "done" : "skipped", extra: 0, note: "",
        sets: plank.map((seconds) => ({ weight: null, reps: null, seconds, loggedAt: startedAt })) },
    ],
  };
}

export const dock = (page) => page.getByTestId("dock");

export async function expectInViewport(page, locator) {
  const box = await locator.boundingBox();
  const vp = page.viewportSize();
  expect(box, "element has a box").not.toBeNull();
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 1);
}

/** Serve the places fixture (plan minor 1, D-011) as /plan.json for this page (service workers are blocked here). */
export async function usePlacesPlan(page) {
  const { readFileSync } = await import("node:fs");
  const body = readFileSync(new URL("../../../contract/fixtures/plan.places.json", import.meta.url), "utf8");
  await page.route("**/plan.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body }));
}

/** Log every remaining planned set of the current exercise (Skip re-arms the 600 ms double-tap guard). */
export async function logAll(page, n) {
  for (let i = 1; i <= n; i++) {
    await dock(page).getByRole("button", { name: `Log set ${i} of ${n}` }).click();
    if (i < n) await dock(page).getByRole("button", { name: "Skip" }).click();
  }
}
