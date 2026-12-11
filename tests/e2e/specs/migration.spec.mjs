// D-010 migration: data saved by v0.3 (store schema 2, a global "use every time" swap) opens at "Full gym" with the
// same plan as before; the old swap is Full gym's override (Plan: "your pick", Back to auto).
import { test, expect } from "@playwright/test";
import { session, usePlacesPlan } from "./helpers.mjs";

test("schema 2 data: Full gym is created and current, the old swap becomes its override, sessions kept", async ({ page }) => {
  await usePlacesPlan(page);
  await page.goto("/#/today");
  await page.evaluate(async (s) => {
    const m = await import("./js/store.js");
    const b = await m.openBackend();
    await b.set({ schema: 2, createdAt: "2026-11-01T00:00:00.000Z", activeSessionId: null, sessions: [s],
      settings: { units: "lb", theme: "dark", sound: true, vibrate: true, wake: true, createdAt: "2026-11-01T00:00:00.000Z", installHintShown: true,
        swaps: { "goblet-squat": "leg-press" } } });
  }, session("old", new Date(Date.now() - 2 * 86400000).toISOString()));
  await page.reload();
  await expect(page.getByRole("button", { name: "Place: Full gym. Change place" })).toBeVisible();
  const card = page.getByTestId("next-up");
  await expect(card.getByText("Leg press")).toBeVisible();
  await expect(card.getByText("Barbell bench press")).toBeVisible();
  await page.goto("/#/plan/A");
  await expect(page.getByText("your pick for Goblet squat")).toBeVisible();
  await page.goto("/#/history");
  await expect(page.getByTestId("history-row")).toHaveCount(1);
  await page.goto("/#/settings");
  await expect(page.getByRole("button", { name: "Places, 1" })).toBeVisible();
  const schema = await page.evaluate(async () => { const m = await import("./js/store.js"); return (await (await m.openBackend()).get()).schema; });
  expect(schema).toBe(3);
});
