// ui/free-style.md (D-013): one tap on Today starts a free session on the Choose step (one suggested move + a
// grouped, searchable single-select list); a move brings its defaults; after its last set the rest runs over the next
// Choose step (done list with [+], D-014); the session ends only by "Finish session". Free style doesn't advance the program week.
import { test, expect } from "@playwright/test";
import { seed, session, dock, usePlacesPlan, logAll } from "./helpers.mjs";

const day = (n) => new Date(Date.now() - n * 86400000).toISOString();
const chip = (page) => page.getByRole("img", { name: /^Free style in progress, \d+:\d\d$/ });

test("Free style tap -> Choose -> move -> last set -> Choose (rest, done list [+]) -> move -> Finish; week unchanged", async ({ page }) => {
  await usePlacesPlan(page);
  // two plan sessions 12 and 10 days ago (legs + core trained, upper body never): week 1; one more would make week 2
  await seed(page, { sessions: [session("a", day(12)), session("b", day(10))] });
  await page.getByRole("button", { name: "Start free style at Full gym" }).click();
  await expect(page).toHaveURL(/#\/workout$/);
  await expect(chip(page)).toBeVisible();
  await expect(page.getByText("NEXT MOVE")).toBeVisible();
  const card = page.getByTestId("suggestion");
  await expect(card).toContainText("Barbell bench press"); // never-trained upper body ranks first
  await expect(dock(page).getByRole("button", { name: "Start Barbell bench press" })).toBeVisible();
  await expect(dock(page).getByRole("button", { name: "Finish session" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search moves at Full gym" }).fill("push");
  await page.getByRole("button", { name: "Push-up", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Push-up" })).toBeVisible();
  await expect(page.getByLabel("3 sets of 6 to 15 reps")).toBeVisible(); // the move's defaults
  await logAll(page, 3);
  await expect(page.getByText("NEXT MOVE")).toBeVisible(); // straight back to Choose
  await expect(dock(page).getByText("REST")).toBeVisible(); // the rest runs over Choose
  await expect(dock(page).getByText("Next: Goblet squat")).toBeVisible();
  await expect(page.getByTestId("suggestion")).toContainText("Goblet squat");
  // leaving keeps the session: Today live layout, resume bar elsewhere
  await page.getByRole("button", { name: "Leave workout" }).click();
  await expect(page.getByTestId("live-card")).toContainText("Free style");
  await expect(page.getByTestId("live-card")).toContainText("Choosing next move");
  await expect(page.getByRole("button", { name: "Back to free style" })).toBeVisible();
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("button", { name: /^Free style in progress/ }).click();
  await page.getByRole("button", { name: "One more set of Push-up" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Log set 4 of 4" }).click();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Start Goblet squat" }).click();
  await logAll(page, 3);
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Finish session" }).click();

  await expect(page.getByRole("heading", { name: "Free style done" })).toBeVisible();
  await expect(page.getByTestId("stat-sets")).toHaveAttribute("aria-label", "7 of 7 sets logged");
  await page.getByRole("button", { name: "Back to Today" }).click();
  await expect(page.getByRole("img", { name: "Week 1 of 2 · Learn" })).toBeVisible(); // program week did not advance
  await expect(page.getByRole("img", { name: "1 of 3 done" })).toBeVisible(); // but it counts for this week's dots
  await expect(page.getByLabel("Done today: Free style")).toBeVisible();
  await page.goto("/#/history");
  await expect(page.getByTestId("history-row").first()).toContainText("Free style");
});

test("an accidental Free style tap leaves no trace; #/free redirects", async ({ page }) => {
  await usePlacesPlan(page);
  await seed(page);
  await page.getByRole("button", { name: /^Start free style/ }).click();
  await expect(page.getByText("NEXT MOVE")).toBeVisible();
  await page.getByRole("button", { name: "Leave workout" }).click();
  await expect(page).toHaveURL(/#\/today$/);
  await expect(page.getByTestId("live-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Start Workout A" })).toBeVisible();
  await page.goto("/#/free");
  await expect(page).toHaveURL(/#\/today$/);
});

test("No equipment: bodyweight moves by group; other-equipment search results stay choosable; Remove this move", async ({ page }) => {
  await usePlacesPlan(page);
  await seed(page);
  await page.getByRole("button", { name: /^Place: / }).click();
  await page.getByRole("dialog", { name: "Where are you?" }).getByRole("button", { name: "No equipment" }).click();
  await page.getByRole("button", { name: "Start free style at No equipment" }).click();
  await expect(page.getByTestId("suggestion")).toContainText("Bodyweight squat");
  const legs = page.getByRole("button", { name: /^Legs · 2/ });
  await expect(legs).toHaveAttribute("aria-expanded", "true"); // the suggested group is open
  await expect(page.getByRole("button", { name: "Split squat", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Upper body · 2/ })).toHaveAttribute("aria-expanded", "false");

  await page.getByRole("searchbox").fill("chest");
  await expect(page.getByRole("button", { name: "Push-up", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /NEEDS OTHER EQUIPMENT \(1\)/ }).click();
  await page.getByRole("button", { name: "Barbell bench press, not at No equipment" }).click();
  await expect(page.getByRole("heading", { name: "Barbell bench press" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Not at No equipment" })).toBeVisible();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Remove this move" }).click();
  await expect(page.getByText("NEXT MOVE")).toBeVisible();
  await page.getByRole("button", { name: "Exercise list" }).click();
  await expect(page.getByRole("dialog", { name: "Exercises" }).getByRole("button", { name: "Next move" })).toBeVisible();
});
