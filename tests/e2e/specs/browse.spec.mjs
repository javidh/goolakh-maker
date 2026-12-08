// ui/history.md, ui/progress.md, ui/plan.md, ui/today.md: browse mode from seeded sessions.
import { test, expect } from "@playwright/test";
import { seed, session } from "./helpers.mjs";

const day = (n) => new Date(Date.now() - n * 86400000).toISOString();

test("tabs and Today: week, streak dots, next up, tip", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(1))] });
  const tabs = page.getByRole("navigation", { name: "Tabs" });
  await expect(tabs.getByRole("link")).toHaveText(["Today", "History", "Progress", "Plan"]);
  await expect(page.getByText("NEXT UP")).toBeVisible();
  await expect(page.getByText("Goblet squat").first()).toBeVisible();
  await expect(page.getByText("3 × 8–12")).toBeVisible();
  await expect(page.getByText("Breathe")).toBeVisible();
});

test("history list -> detail -> edit: delete a set with undo, delete the workout", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(3)), session("b", day(1), [[12, 12], [12, 10], [12, 9]])] });
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  await expect(page.getByText(/^2 workouts · since /)).toBeVisible();
  const rows = page.getByTestId("history-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("PR"); // 12 kg beats 10 kg
  await rows.first().click();
  await expect(page).toHaveURL(/#\/history\/b$/);
  await expect(page.getByText("12 kg × 12")).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Delete set 3", exact: true }).first().click();
  await expect(page.getByText("Set deleted")).toBeVisible();
  await expect(page.getByText("12 kg × 9")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("12 kg × 9")).toBeVisible();
  await page.getByRole("button", { name: "Delete workout" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL(/#\/history$/);
  await expect(page.getByTestId("history-row")).toHaveCount(1);
});

test("progress list and exercise chart", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(5)), session("b", day(3), [[12, 12], [12, 10], [12, 9]])] });
  await page.getByRole("link", { name: "Progress" }).click();
  const row = page.getByTestId("progress-row").filter({ hasText: "Goblet squat" });
  await expect(row).toContainText("12 kg");
  await row.click();
  await expect(page).toHaveURL(/#\/progress\/goblet-squat$/);
  await expect(page.getByText("Heaviest set, kg")).toBeVisible();
  await expect(page.locator("svg[data-chart] circle[data-point]")).toHaveCount(2);
});

test("plan tab: program, phases with 'You're here', workouts, progression, tips", async ({ page }) => {
  await seed(page);
  await page.getByRole("navigation", { name: "Tabs" }).getByRole("link", { name: "Plan" }).click();
  await expect(page.getByText("Fixture plan")).toBeVisible();
  await expect(page.getByText("You're here")).toBeVisible();
  await expect(page.getByText("Hit the top of the rep range on every set, then add weight.")).toBeVisible();
  await page.getByRole("link", { name: /Workout A/ }).click();
  await expect(page).toHaveURL(/#\/plan\/A$/);
  await expect(page.getByText("Easy bike")).toBeVisible();
});

test("settings: units switch to lb changes displayed weights", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(1), [[20, 12], [20, 12], [20, 12]])] });
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page).toHaveURL(/#\/settings$/);
  await page.getByRole("radio", { name: "lb" }).check({ force: true });
  await page.getByRole("link", { name: "History" }).click();
  await page.getByTestId("history-row").first().click();
  await expect(page.getByText("44 lb × 12").first()).toBeVisible();
});
