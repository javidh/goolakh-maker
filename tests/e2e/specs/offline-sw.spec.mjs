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

test("clips are cached once viewed and play offline; unviewed clips are not prefetched", async ({ page, context }) => {
  await seed(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const st = await page.evaluate(async () => {
    const a = await fetch("anim/goblet-squat.jpg");
    const b = await fetch("anim/goblet-squat.mp4", { headers: { Range: "bytes=0-99" } });
    return [a.status, b.status];
  });
  expect(st).toEqual([200, 206]);
  await context.setOffline(true);
  const off = await page.evaluate(async () => {
    const r = await fetch("anim/goblet-squat.mp4");
    const n = (await r.arrayBuffer()).byteLength;
    let missing;
    try { missing = (await fetch("anim/other.mp4")).status; } catch (e) { missing = "error"; }
    return [r.status, n > 1000, missing];
  });
  expect(off).toEqual([200, true, "error"]);
});
