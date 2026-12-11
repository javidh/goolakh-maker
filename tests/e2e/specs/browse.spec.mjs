// ui/history.md, ui/progress.md, ui/plan.md, ui/today.md (D-008 visuals, lb): browse mode from seeded sessions.
import { test, expect } from "@playwright/test";
import { seed, session } from "./helpers.mjs";

const day = (n) => new Date(Date.now() - n * 86400000).toISOString();
const tabs = (page) => page.getByRole("navigation", { name: "Tabs" });

test("Today: ring, streak, dots, next-up card with body map and exercise tiles, collapsed tip", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(1))] });
  await expect(tabs(page).getByRole("link")).toHaveText(["Today", "History", "Progress", "Plan"]);
  await expect(page.getByRole("img", { name: "Week 1 of 2 · Learn" })).toBeVisible();
  await expect(page.getByText("Learn", { exact: true })).toHaveCount(0); // no phase chip on Today (D-013)
  await expect(page.getByTestId("next-up").getByText("NEXT UP")).toBeVisible();
  await expect(page.getByRole("img", { name: /week streak|streak starts/ })).toBeVisible();
  const card = page.getByTestId("next-up");
  await expect(card.getByRole("img", { name: /^Works quads, glutes and abs/ })).toBeVisible();
  await expect(card.getByText("Goblet squat")).toBeVisible();
  await expect(card.getByText("3 × 8–12")).toBeVisible();
  await expect(card.getByLabel("about 30 minutes")).toBeVisible();
  await expect(page.getByText("Do not hold your breath for long.")).toBeHidden();
  await page.getByRole("button", { name: "Breathe" }).click();
  await expect(page.getByText("Do not hold your breath for long.")).toBeVisible();
});

test("history: activity grid, meta rows; detail -> edit: delete a set with undo, delete the workout", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(3)), session("b", day(1), [[12, 12], [12, 10], [12, 9]])] });
  await tabs(page).getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Last 12 weeks: 2 workouts" })).toBeVisible();
  const rows = page.getByTestId("history-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first().getByLabel("1 PR")).toBeVisible(); // 12 lb beats 10 lb
  await expect(rows.first().getByLabel("5 sets")).toBeVisible();
  await rows.first().click();
  await expect(page).toHaveURL(/#\/history\/b$/);
  await expect(page.getByText("12 lb × 12")).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Delete set 3", exact: true }).first().click();
  await expect(page.getByText("Set deleted")).toBeVisible();
  await expect(page.getByText("12 lb × 9")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("12 lb × 9")).toBeVisible();
  await page.getByRole("button", { name: "Delete workout" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL(/#\/history$/);
  await expect(page.getByTestId("history-row")).toHaveCount(1);
});

test("progress list with sparklines, exercise chart with axis chip", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(5)), session("b", day(3), [[12, 12], [12, 10], [12, 9]])] });
  await tabs(page).getByRole("link", { name: "Progress" }).click();
  const row = page.getByTestId("progress-row").filter({ hasText: "Goblet squat" });
  await expect(row).toContainText("12 lb");
  await expect(row.locator("svg[data-spark]")).toHaveCount(1);
  await row.click();
  await expect(page).toHaveURL(/#\/progress\/goblet-squat$/);
  await expect(page.getByLabel("Heaviest set, lb")).toBeVisible();
  await expect(page.locator("svg[data-chart] circle[data-point]")).toHaveCount(2);
});

test("plan tab: phase bar with current marker, workout tiles, collapsed coach text", async ({ page }) => {
  await seed(page);
  await tabs(page).getByRole("link", { name: "Plan" }).click();
  await expect(page.getByText("Fixture plan")).toBeVisible();
  await expect(page.getByRole("img", { name: "You're here: Learn, week 1 of 2" })).toBeVisible();
  await expect(page.getByText("Hit the top of the rep range on every set, then add weight.")).toBeHidden();
  await page.getByRole("button", { name: "How you progress" }).click();
  await expect(page.getByText("Hit the top of the rep range on every set, then add weight.")).toBeVisible();
  await page.getByRole("link", { name: /Workout A/ }).click();
  await expect(page).toHaveURL(/#\/plan\/A$/);
  await expect(page.getByText("Easy bike")).toBeHidden();
  await page.getByRole("button", { name: /Warm-up/ }).click();
  await expect(page.getByText("Easy bike")).toBeVisible();
});

test("settings: lb is the default; switching to kg converts displayed weights", async ({ page }) => {
  await seed(page, { sessions: [session("a", day(1), [[20, 12], [20, 12], [20, 12]])] });
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("radio", { name: "lb" })).toBeChecked();
  await page.getByRole("radio", { name: "kg" }).check({ force: true });
  await tabs(page).getByRole("link", { name: "History" }).click();
  await page.getByTestId("history-row").first().click();
  await expect(page.getByText("9 kg × 12").first()).toBeVisible(); // 20 lb = 9.07 kg -> 9
});
