// ui/workout.md + ui/today.md + ui/workout-done.md: the main loop, one tap per set, survives reloads.
import { test, expect } from "@playwright/test";
import { seed, session, dock } from "./helpers.mjs";

test("start, log every set with one tap each, rest, reload mid-workout, finish, summary, back to Today", async ({ page }) => {
  await seed(page);
  await expect(page.getByText("Week 1 of 2 · Learn")).toBeVisible();
  await expect(page.getByText("Your streak starts today.")).toBeVisible();
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await expect(page).toHaveURL(/#\/workout$/);
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();

  // Exercise 1: first time -> plan start text, prefilled 0 kg x 8
  await expect(page.getByText("EXERCISE 1 OF 2 · dumbbell")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Goblet squat" })).toBeVisible();
  await expect(page.getByText("8 kg dumbbell")).toBeVisible();
  await expect(page.getByText("First time: pick a weight you could do 2–3 more reps with.")).toBeVisible();
  const plus = dock(page).getByRole("button", { name: "Increase weight" });
  for (let i = 0; i < 5; i++) await plus.click(); // 0 -> 10 kg (increment 2)
  await expect(dock(page).getByTestId("weight-value")).toHaveText(/10/);
  await dock(page).getByRole("button", { name: "Increase reps" }).click(); // 8 -> 9
  await dock(page).getByRole("button", { name: "Log set 1 of 3" }).click();
  await expect(page.getByTestId("set-row-0")).toContainText("10 kg × 9");
  await expect(dock(page).getByText("REST")).toBeVisible();
  await expect(page.getByTestId("rest-clock")).toHaveText(/1:(30|29|28)/);

  // reload keeps the workout, the set and the running rest
  await page.reload();
  await expect(page).toHaveURL(/#\/workout$/);
  await expect(page.getByTestId("set-row-0")).toContainText("10 kg × 9");
  await expect(dock(page).getByText("REST")).toBeVisible();
  await dock(page).getByRole("button", { name: "Skip" }).click();

  // prefill: weight from the previous set
  await expect(dock(page).getByTestId("weight-value")).toHaveText(/10/);
  await dock(page).getByRole("button", { name: "Log set 2 of 3" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Log set 3 of 3" }).click();

  // advanced to the plank (time type) with the rest panel running
  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
  await expect(page.getByText("2 × 20–40 s")).toBeVisible();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await expect(dock(page).getByText("SECONDS · target 20–40")).toBeVisible();
  await dock(page).getByRole("button", { name: "Log set 1 of 2" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Log set 2 of 2" }).click();

  // cooldown -> finish -> done
  await expect(page.getByText("Nice work. Breathe it out.")).toBeVisible();
  await dock(page).getByRole("button", { name: "Finish workout" }).click();
  await expect(page).toHaveURL(/#\/done\//);
  await expect(page.getByRole("heading", { name: "Workout A done" })).toBeVisible();
  await expect(page.getByTestId("stat-sets")).toContainText("5");
  await expect(page.getByTestId("stat-volume")).toContainText("250"); // 10x9 + 10x8 + 10x8 (sets 2-3 prefill reps[0])
  await expect(page.getByText("Volume counts weighted sets only.")).toBeVisible();
  await page.getByRole("button", { name: "Back to Today" }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.getByText(/Done today: Workout A/)).toBeVisible();
  await expect(page.getByText("1 of 3 done")).toBeVisible();
});

test("suggestion after a perfect session: up by the increment", async ({ page }) => {
  await seed(page, { sessions: [session("s1", new Date(Date.now() - 2 * 86400000).toISOString())] });
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await expect(page.getByText("Suggested 12 kg")).toBeVisible();
  await expect(page.getByText("You hit 12, 12, 12 last time. Up 2 kg.")).toBeVisible();
  await expect(dock(page).getByTestId("weight-value")).toHaveText(/12/);
  await expect(dock(page).getByTestId("reps-value")).toHaveText(/12/);
});

test("leave keeps the workout: resume bar on other tabs, Resume on Today; discard deletes it", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await dock(page).getByRole("button", { name: "Log set 1 of 3" }).click();
  await page.getByRole("button", { name: "Leave workout" }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.getByRole("button", { name: "Resume Workout A" })).toBeVisible();
  await expect(page.getByText("In progress · 1 of 5 sets")).toBeVisible();
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByRole("button", { name: /Workout A in progress/ })).toBeVisible();
  await page.getByRole("button", { name: /Workout A in progress/ }).click();
  await expect(page).toHaveURL(/#\/workout$/);
  await page.getByRole("button", { name: "Workout menu" }).click();
  await page.getByRole("button", { name: "Discard workout" }).click();
  await expect(page.getByText("The 1 set you logged will be deleted.")).toBeVisible();
  await page.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.getByRole("button", { name: "Start Workout A" })).toBeVisible();
});

test("swap, skip with undo, edit a logged set", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await dock(page).getByRole("button", { name: "Log set 1 of 3" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  // edit set 1
  await page.getByTestId("set-row-0").click();
  await expect(page.getByRole("dialog", { name: "Set 1 · Goblet squat" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Increase reps" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("set-row-0")).toContainText("× 9");
  // skip the exercise ("Done with this exercise" with sets) -> plank
  await page.getByRole("button", { name: "Exercise menu" }).click();
  await page.getByRole("button", { name: "Done with this exercise" }).click();
  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
  // skip plank with no sets -> cooldown, toast with Undo
  await page.getByRole("button", { name: "Exercise menu" }).click();
  await page.getByRole("button", { name: "Skip this exercise" }).click();
  await expect(page.getByText("Skipped Plank")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
});

test("how-to sheet shows steps, cues and mistakes from the plan", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await page.getByRole("button", { name: "Exercise menu" }).click(); // the card's How-to pill is a clip thumbnail now (D-007)
  await page.getByRole("button", { name: "How to do it" }).click();
  const sheet = page.getByRole("dialog", { name: "Goblet squat" });
  await expect(sheet.getByText("Hold a dumbbell at your chest.")).toBeVisible();
  await expect(sheet.getByText("Chest up")).toBeVisible();
  await expect(sheet.getByText("Heels lifting")).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toHaveCount(0);
});
