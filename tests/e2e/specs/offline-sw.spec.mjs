// D-003: after one online load the service worker serves the app with no network (Chromium: WebKit in Playwright
// has no service workers).
import { test, expect } from "@playwright/test";
import { seed } from "./helpers.mjs";

test("app loads offline after the first visit", async ({ page, context }) => {
  await seed(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // controlled now
  await expect(page.getByRole("button", { name: "Start Workout A" })).toBeVisible();
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("button", { name: "Start Workout A" })).toBeVisible();
  await expect(page.getByText("Fixture plan").or(page.getByText("Week 1 of 2 · Learn"))).toBeVisible();
});
