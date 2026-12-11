// ui/workout.md + ui/today.md + ui/workout-done.md (D-008 visuals, lb): the main loop, one tap per set, reloads.
import { test, expect } from "@playwright/test";
import { seed, session, dock } from "./helpers.mjs";

test("start, log every set with one tap each, rest, reload mid-workout, finish, summary, back to Today", async ({ page }) => {
  await seed(page);
  await expect(page.getByRole("img", { name: "Week 1 of 2 · Learn" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Your streak starts today." })).toBeVisible();
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await expect(page).toHaveURL(/#\/workout$/);
  await expect(page.getByRole("heading", { name: "Warm-up" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Goblet squat" })).toBeVisible(); // coming-up tile
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();

  // Exercise 1: first time -> 1st chip + plan start text; meta row instead of sentences
  await expect(page.getByRole("heading", { name: "Goblet squat" })).toBeVisible();
  await expect(page.getByLabel("3 sets of 8 to 12 reps")).toBeVisible();
  await expect(page.getByLabel("rest 1 minute 30")).toBeVisible();
  await expect(page.getByRole("img", { name: "Dumbbell" }).first()).toBeVisible();
  const target = page.getByTestId("target");
  await expect(target).toContainText("1st");
  await expect(target).toContainText("15 lb dumbbell");
  await expect(target).toHaveAttribute("aria-label", /First time: pick a weight you could do 2–3 more reps with/);
  await expect(page.getByText("EXERCISE 1 OF 2")).toHaveCount(0);
  await expect(dock(page).getByText("lb each")).toBeVisible();
  const plus = dock(page).getByRole("button", { name: "Increase weight" });
  for (let i = 0; i < 2; i++) await plus.click(); // 0 -> 10 lb (step 5)
  await expect(dock(page).getByTestId("weight-value")).toHaveText(/10/);
  await dock(page).getByRole("button", { name: "Increase reps" }).click(); // 8 -> 9
  await dock(page).getByRole("button", { name: "Log set 1 of 3" }).click();
  await expect(page.getByTestId("set-row-0")).toContainText("10 lb × 9");
  await expect(dock(page).getByText("REST")).toBeVisible();
  await expect(page.getByTestId("rest-clock")).toHaveText(/1:(30|29|28)/);

  await page.reload();
  await expect(page).toHaveURL(/#\/workout$/);
  await expect(page.getByTestId("set-row-0")).toContainText("10 lb × 9");
  await expect(dock(page).getByText("REST")).toBeVisible();
  await dock(page).getByRole("button", { name: "Skip" }).click();

  await expect(dock(page).getByTestId("weight-value")).toHaveText(/10/);
  await dock(page).getByRole("button", { name: "Log set 2 of 3" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Log set 3 of 3" }).click();

  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
  await expect(page.getByLabel("2 sets of 20 to 40 seconds")).toBeVisible();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await expect(dock(page).getByText("SECONDS · target 20–40")).toBeVisible();
  await dock(page).getByRole("button", { name: "Log set 1 of 2" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Log set 2 of 2" }).click();

  await expect(page.getByRole("heading", { name: "Cool-down" })).toBeVisible();
  await dock(page).getByRole("button", { name: "Finish workout" }).click();
  await expect(page).toHaveURL(/#\/done\//);
  await expect(page.getByRole("heading", { name: "Workout A done" })).toBeVisible();
  await expect(page.getByTestId("stat-sets")).toHaveAttribute("aria-label", "5 of 5 sets logged");
  await expect(page.getByTestId("stat-volume")).toContainText("250"); // 10x9 + 10x8 + 10x8 lb
  await expect(page.getByTestId("stat-volume")).toHaveAttribute("aria-label", /Volume 250 lb.*weighted sets only/);
  await expect(page.getByRole("img", { name: /^Works quads, glutes and abs/ })).toBeVisible(); // workout map md
  await expect(page.getByTestId("done-row").first().getByTestId("rep-bars")).toBeVisible();
  await page.getByRole("button", { name: "Back to Today" }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.getByLabel("Done today: Workout A")).toBeVisible();
  await expect(page.getByRole("img", { name: "1 of 3 done" })).toBeVisible();
});

test("suggestion after a perfect session: target number, +5 lb delta chip, last-time rep bars", async ({ page }) => {
  await seed(page, { sessions: [session("s1", new Date(Date.now() - 2 * 86400000).toISOString())] });
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  const target = page.getByTestId("target");
  await expect(target).toContainText("15 lb");
  await expect(target.getByTestId("delta")).toHaveText("+5 lb");
  await expect(target.getByTestId("rep-bars")).toBeVisible();
  await expect(target).toHaveAttribute("aria-label", "Suggested 15 lb. You hit 12, 12, 12 last time. Up 5 lb.");
  await expect(dock(page).getByTestId("weight-value")).toHaveText(/15/);
  await expect(dock(page).getByTestId("reps-value")).toHaveText(/12/);
});

test("modes (D-013): leave keeps the workout: Today live card + Back to, resume bar elsewhere, session chip; discard deletes it", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await dock(page).getByRole("button", { name: "Log set 1 of 3" }).click();
  await page.getByRole("button", { name: "Leave workout" }).click();
  await expect(page).toHaveURL(/#\/today$/);
  const live = page.getByTestId("live-card");
  await expect(live).toContainText("IN PROGRESS");
  await expect(live).toContainText("Workout A");
  await expect(live.getByRole("img", { name: "1 of 5 sets" })).toBeVisible();
  await expect(live).toContainText("set 2 of 3");
  await expect(page.getByRole("button", { name: "Back to Workout A" })).toBeVisible();
  await expect(page.getByTestId("next-up")).toHaveCount(0); // idle-only things are hidden while live
  await expect(page.getByRole("button", { name: /^Start free style/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /in progress, .*Open$/ })).toHaveCount(0); // no resume bar on Today
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("button", { name: /^Workout A in progress, .*Open$/ })).toBeVisible();
  await page.getByRole("button", { name: /Workout A in progress/ }).click();
  await expect(page).toHaveURL(/#\/workout$/);
  await expect(page.getByRole("img", { name: /^Workout A in progress, \d+:\d\d$/ })).toBeVisible(); // session chip
  await page.getByRole("button", { name: "Workout menu" }).click();
  await page.getByRole("button", { name: "Discard workout" }).click();
  await expect(page.getByText("The 1 set you logged will be deleted.")).toBeVisible();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.getByRole("button", { name: "Start Workout A" })).toBeVisible();
  await expect(page.getByTestId("live-card")).toHaveCount(0);
});

test("skip with undo, edit a logged set", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await dock(page).getByRole("button", { name: "Log set 1 of 3" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await page.getByTestId("set-row-0").click();
  await expect(page.getByRole("dialog", { name: "Set 1 · Goblet squat" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Increase reps" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("set-row-0")).toContainText("× 9");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Done with this exercise" }).click();
  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Skip this exercise" }).click();
  await expect(page.getByText("Skipped Plank")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
});

test("how-to sheet: body map + muscle chips, steps collapsed under the clip and expandable", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "How to do it" }).click();
  const sheet = page.getByRole("dialog", { name: "Goblet squat" });
  await expect(sheet.getByRole("img", { name: "Works quads and glutes; helps inner thighs and abs" })).toBeVisible();
  await expect(sheet.getByText("MAIN")).toBeVisible();
  await expect(sheet.getByText("Quads", { exact: true })).toBeVisible();
  await expect(sheet.getByText("Inner thighs", { exact: true })).toBeVisible();
  await expect(sheet.getByText("Hold a dumbbell at your chest.")).toBeHidden(); // collapsed: this exercise has a clip
  await sheet.getByRole("button", { name: "Steps · 3" }).click();
  await expect(sheet.getByText("Hold a dumbbell at your chest.")).toBeVisible();
  await expect(sheet.getByText("Chest up")).toBeVisible();
  await expect(sheet.getByText("Heels lifting")).toBeVisible();
  await expect(sheet.getByText("THINK ABOUT")).toHaveCount(0);
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toHaveCount(0);
});

test("body map: primary and secondary muscle groups are highlighted", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  const map = page.getByRole("button", { name: "How to do Goblet squat, muscles" });
  await expect(map.locator('[data-muscle="quads"]')).toHaveAttribute("data-state", "primary");
  await expect(map.locator('[data-muscle="adductors"]')).toHaveAttribute("data-state", "secondary");
  await expect(map.locator('[data-muscle="chest"]')).not.toHaveAttribute("data-state", /./);
  await map.click();
  await expect(page.getByRole("dialog", { name: "Goblet squat" })).toBeVisible();
});
