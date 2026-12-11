// ui/README.md layout rules: nothing overlaps the dock's controls; feedback button in the top bar; the current set
// row is visible above the dock; content above the dock keeps >= 300 px on a 375x667 phone.
import { test, expect } from "@playwright/test";
import { seed, dock, usePlacesPlan } from "./helpers.mjs";

test("workout dock: controls at least 56 px, not covered, current row visible above it", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  const d = await dock(page).boundingBox();
  const vp = page.viewportSize();
  expect(d.y + d.height).toBeLessThanOrEqual(vp.height + 1);
  expect(d.y).toBeGreaterThanOrEqual(300);
  for (const name of ["Decrease weight", "Increase weight", "Decrease reps", "Increase reps", "Log set 1 of 3"]) {
    const b = await dock(page).getByRole("button", { name }).boundingBox();
    expect(b.height, name).toBeGreaterThanOrEqual(56);
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    const top = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest("[data-testid=dock]") !== null; }, [cx, cy]);
    expect(top, `${name} is the topmost element at its centre`).toBe(true);
  }
  const row = await page.getByTestId("set-row-0").boundingBox();
  expect(row.y + row.height).toBeLessThanOrEqual(d.y);
  const fb = await page.getByRole("button", { name: "Send feedback" }).boundingBox();
  expect(fb.y + fb.height).toBeLessThanOrEqual(120);
});

test("today: Start button fixed above the tab bar; feedback and settings in the top bar", async ({ page }) => {
  await seed(page);
  const start = await page.getByRole("button", { name: "Start Workout A" }).boundingBox();
  const tabs = await page.getByRole("navigation", { name: "Tabs" }).boundingBox();
  expect(start.y + start.height).toBeLessThanOrEqual(tabs.y);
  const fb = await page.getByRole("button", { name: "Send feedback" }).boundingBox();
  const gear = await page.getByRole("button", { name: "Settings" }).boundingBox();
  expect(fb.x + fb.width).toBeLessThanOrEqual(gear.x);
  expect(Math.abs(fb.y - gear.y)).toBeLessThan(2);
});

test("compact phones: clip thumbnail is 64, never in the dock, current row still above the dock", async ({ page }) => {
  test.skip(page.viewportSize().height >= 700, "compact viewport only");
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  const t = await page.getByRole("button", { name: "How to do Goblet squat, video" }).boundingBox();
  expect(Math.round(t.height)).toBe(64);
  const d = await dock(page).boundingBox();
  expect(t.y + t.height).toBeLessThanOrEqual(d.y);
  for (let i = 1; i <= 2; i++) {
    await dock(page).getByRole("button", { name: `Log set ${i} of 3` }).click();
    await dock(page).getByRole("button", { name: "Skip" }).click();
    const row = await page.getByTestId(`set-row-${i}`).boundingBox();
    const d2 = await dock(page).boundingBox();
    expect(row.y + row.height).toBeLessThanOrEqual(d2.y + 1);
    expect(row.y).toBeGreaterThanOrEqual(52 + 44);
  }
});

test("today (D-010, D-013): place chip in the status row; the Free style button (52) is fully above the fixed Start button", async ({ page }) => {
  await usePlacesPlan(page);
  await seed(page);
  const chip = await page.getByRole("button", { name: /^Place: / }).boundingBox();
  const ring = await page.getByRole("img", { name: /^Week 1 of 2/ }).boundingBox();
  expect(chip.y).toBeLessThan(ring.y + ring.height);
  expect(chip.x + chip.width).toBeLessThanOrEqual(page.viewportSize().width);
  const row = await page.getByRole("button", { name: "Start free style at Full gym" }).boundingBox();
  const start = await page.getByRole("button", { name: "Start Workout A" }).boundingBox();
  expect(row.height).toBeGreaterThanOrEqual(52);
  expect(row.y + row.height).toBeLessThanOrEqual(start.y);
});
