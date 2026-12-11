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
  await expect(page.getByRole("img", { name: "Week 1 of 2 · Learn" })).toBeVisible();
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

// Clips are re-rendered under the same names: the worker answers from its cache, revalidates in the background
// (conditional GET with the cached ETag), and the next view shows the new clip; offline the cached one still plays.
test("a re-rendered clip replaces the cached one on the next view; offline keeps the cached one", async ({ page, context }) => {
  await seed(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  let version = 1; // a clip name only this test serves (the app may have cached the real posters already)
  const conditional = [];
  await context.route("**/anim/rerendered.jpg", (route) => {
    const inm = route.request().headers()["if-none-match"];
    if (inm) conditional.push(inm);
    const etag = `"v${version}"`;
    if (inm === etag) return route.fulfill({ status: 304, headers: { ETag: etag } });
    return route.fulfill({ status: 200, body: `v${version}`, headers: { "Content-Type": "image/jpeg", ETag: etag } });
  });
  const view = () => page.evaluate(async () => (await fetch("anim/rerendered.jpg")).text());
  const cdp = await context.newCDPSession(page);
  await cdp.send("ServiceWorker.enable");
  const restartWorker = async () => { // a later visit: the worker was stopped in between (iOS stops it often)
    await cdp.send("ServiceWorker.stopAllWorkers");
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  };
  expect(await view()).toBe("v1");
  version = 2; // the new render is deployed
  await restartWorker();
  expect(await view()).toBe("v1"); // stale answer at once, no wait for the network
  await expect.poll(view).toBe("v2");
  expect(conditional).toContain('"v1"');
  await context.unroute("**/anim/rerendered.jpg");
  await context.setOffline(true);
  await restartWorker();
  expect(await view()).toBe("v2");
  await page.waitForTimeout(300); // the background check fails offline...
  expect(await view()).toBe("v2"); // ...and keeps the cached clip
});
