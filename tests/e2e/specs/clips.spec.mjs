// D-007, ui/exercise-clip.md: poster thumbnail on the workout card, player in the How-to sheet, 48 pt Plan slots,
// reduced motion, missing manifest, offline failures. Fixture: goblet-squat has a clip, plank has none.
import { test, expect } from "@playwright/test";
import { seed, dock } from "./helpers.mjs";

async function toSquat(page) {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
}
const thumb = (page) => page.getByRole("button", { name: "How to do Goblet squat, video" });
const sheetVideo = (page) => page.getByRole("dialog", { name: "Goblet squat" }).locator("video");

test("card: poster thumbnail with play badge left of the body map; header row is not taller than the thumb", async ({ page }) => {
  await toSquat(page);
  await expect(thumb(page)).toBeVisible();
  await expect(thumb(page).locator("img")).toHaveAttribute("src", /anim\/goblet-squat\.jpg$/);
  const t = await thumb(page).boundingBox();
  const side = page.viewportSize().height < 700 ? 64 : 72; // compact when the viewport is < 700 high (iPhone 13 Safari tab: 664)
  expect(Math.round(t.width)).toBe(side);
  expect(Math.round(t.height)).toBe(side);
  const map = await page.getByRole("button", { name: "How to do Goblet squat, muscles" }).boundingBox();
  expect(map.x).toBeGreaterThan(t.x + t.width);
  const target = await page.getByTestId("target").boundingBox();
  expect(t.y + t.height).toBeLessThanOrEqual(target.y);
  await expect(page.locator("main video, .workout-screen video")).toHaveCount(0); // the card never loads the mp4
});

test("how-to sheet: muted looping inline video autoplays; caption; removed on close", async ({ page }) => {
  await toSquat(page);
  await thumb(page).click();
  const v = sheetVideo(page);
  await expect(v).toHaveCount(1);
  expect(await v.evaluate((e) => [e.muted, e.loop, e.playsInline, e.controls])).toEqual([true, true, true, false]);
  await expect(page.getByText("Side view · loops 2 s")).toBeVisible();
  await expect.poll(() => v.evaluate((e) => !e.paused && e.currentTime > 0), { timeout: 5000 }).toBe(true);
  await page.getByRole("button", { name: "Pause demo" }).click();
  await expect(page.getByRole("button", { name: "Play demo" })).toBeVisible();
  await page.getByRole("dialog", { name: "Goblet squat" }).getByRole("button", { name: "Close" }).click();
  await expect(page.locator("video")).toHaveCount(0);
});

test("reduced motion: no autoplay, poster + play button; a tap plays", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await toSquat(page);
  await thumb(page).click();
  const v = sheetVideo(page);
  await expect(page.getByRole("button", { name: "Play demo" })).toBeVisible();
  await page.waitForTimeout(600);
  expect(await v.evaluate((e) => e.paused)).toBe(true);
  await page.getByRole("button", { name: "Play demo" }).click();
  await expect.poll(() => v.evaluate((e) => !e.paused), { timeout: 5000 }).toBe(true);
});

test("exercise without a clip: body map opens the how-to, no thumbnail, no player, steps expanded", async ({ page }) => {
  await toSquat(page);
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Skip this exercise" }).click();
  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
  await expect(page.getByRole("button", { name: /video$/ })).toHaveCount(0);
  await page.getByRole("button", { name: "How to do Plank, muscles" }).click();
  await expect(page.getByRole("dialog", { name: "Plank" })).toBeVisible();
  await expect(page.locator("video")).toHaveCount(0);
  await expect(page.getByText("Forearms on the floor.")).toBeVisible();
});

test("plan workout detail: 48 pt tile on every row: poster, else the body map", async ({ page }) => {
  await seed(page);
  await page.goto("/#/plan/A");
  const slots = page.getByTestId("clip-slot");
  await expect(slots).toHaveCount(2);
  await expect(slots.nth(0).locator("img")).toHaveAttribute("src", /goblet-squat\.jpg$/);
  await expect(slots.nth(1).getByRole("img", { name: "Works abs; helps obliques" })).toBeVisible();
  const b = await slots.nth(0).boundingBox();
  expect(Math.round(b.width)).toBe(48);
  await page.getByRole("button", { name: /Goblet squat/ }).click();
  await expect(sheetVideo(page)).toHaveCount(1);
});

test("no manifest: no thumbnails or posters; body maps take the slots", async ({ page }) => {
  await page.route("**/anim/manifest.json", (r) => r.fulfill({ status: 404, body: "" }));
  await toSquat(page);
  await expect(page.getByRole("button", { name: "How to do Goblet squat, muscles" })).toBeVisible();
  await expect(thumb(page)).toHaveCount(0);
  await page.goto("/#/plan/A");
  await expect(page.getByTestId("clip-slot").locator("img")).toHaveCount(0);
});

test("offline, not cached: video shows 'Clip not available offline.' + Try again; poster failure keeps the box", async ({ page }) => {
  await page.route("**/anim/*.mp4", (r) => r.abort());
  await page.route("**/anim/*.jpg", (r) => r.abort());
  await toSquat(page);
  await expect(thumb(page)).toBeVisible();
  await expect(thumb(page)).toHaveAttribute("data-state", "failed");
  await thumb(page).click();
  await expect(page.getByText("Clip not available offline.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Steps · 3" })).toBeVisible(); // the steps stay one tap away
});
