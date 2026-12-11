// ui/places.md (D-010): place chip + sheet, No equipment preset (a full bodyweight workout), place editor from
// Settings (doesn't become current), switching, discard dialog, delete; Plan swaps, override and Back to auto.
import { test, expect } from "@playwright/test";
import { seed, dock, usePlacesPlan, logAll } from "./helpers.mjs";

const chip = (page) => page.getByRole("button", { name: /^Place: .*Change place$/ });
const sheet = (page) => page.getByRole("dialog", { name: "Where are you?" });
const card = (page) => page.getByTestId("next-up");

test("No equipment preset: one tap, becomes current, a full bodyweight workout from start to History", async ({ page }) => {
  await usePlacesPlan(page);
  await seed(page);
  await expect(chip(page)).toHaveAccessibleName("Place: Full gym. Change place");
  await expect(card(page).getByText("Barbell bench press")).toBeVisible();
  await expect(card(page).getByRole("img", { name: /instead of/ })).toHaveCount(0);

  await chip(page).click();
  await expect(sheet(page).getByRole("radio", { name: "Full gym" })).toHaveAttribute("aria-checked", "true");
  await sheet(page).getByRole("button", { name: "No equipment" }).click();
  await expect(page.getByText("At No equipment · 2 swaps")).toBeVisible();
  await expect(chip(page)).toHaveAccessibleName("Place: No equipment. Change place");
  await expect(card(page).getByText("Split squat")).toBeVisible();
  await expect(card(page).getByText("Push-up")).toBeVisible();
  await expect(card(page).getByRole("img", { name: "instead of Goblet squat: no dumbbells at No equipment" })).toBeVisible();

  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await expect(page.getByRole("heading", { name: "Split squat" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Instead of Goblet squat: no dumbbells at No equipment" })).toBeVisible();
  await expect(page.getByLabel("3 sets of 8 to 12 reps per side")).toBeVisible();
  await expect(page.getByTestId("target")).toContainText("Bodyweight");
  await logAll(page, 3);
  await expect(page.getByRole("heading", { name: "Push-up" })).toBeVisible();
  await expect(page.getByLabel("rest 2 minutes 30")).toBeVisible(); // sets and rest from the bench slot
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await logAll(page, 3);
  await expect(page.getByRole("heading", { name: "Plank" })).toBeVisible();
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await logAll(page, 2);
  await dock(page).getByRole("button", { name: "Finish workout" }).click();
  await expect(page.getByRole("heading", { name: "Workout A done" })).toBeVisible();

  await page.goto("/#/history");
  await page.getByTestId("history-row").first().click();
  await expect(page.getByText("Split squat (for Goblet squat at No equipment)")).toBeVisible();
  await expect(page.getByLabel("Place: No equipment")).toBeVisible();
});

test("a place made in Settings doesn't become current; pick it from the sheet; edit with discard; delete", async ({ page }) => {
  await usePlacesPlan(page);
  await seed(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: "Places, 1" }).click();
  await expect(page).toHaveURL(/#\/places$/);
  await page.getByRole("button", { name: "New place" }).click();
  await expect(page).toHaveURL(/#\/places\/new/);
  const save = page.getByRole("button", { name: "Save" });
  await expect(save).toBeDisabled();
  await page.getByLabel("Name").fill("Home");
  await expect(page.getByRole("img", { name: "1 of 3 exercises as planned, 2 swapped, 0 with no fit" })).toBeVisible();
  await page.getByRole("checkbox", { name: "Dumbbells" }).click();
  await expect(page.getByRole("checkbox", { name: "Dumbbells" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("img", { name: "2 of 3 exercises as planned, 1 swapped, 0 with no fit" })).toBeVisible();
  await save.click();
  await expect(page.getByText("Saved Home")).toBeVisible();
  await expect(page).toHaveURL(/#\/places$/);
  await expect(page.getByRole("link", { name: "Full gym, current" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Home", exact: true })).toBeVisible();

  // duplicate names are refused
  await page.getByRole("button", { name: "New place" }).click();
  await page.getByLabel("Name").fill("home");
  await expect(page.getByText("You already have Home.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Discard changes?" })).toBeVisible();
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(page).toHaveURL(/#\/places$/);

  await page.goto("/#/today");
  await expect(chip(page)).toHaveAccessibleName("Place: Full gym. Change place");
  await chip(page).click();
  await sheet(page).getByRole("radio", { name: "Home" }).click();
  await expect(page.getByText("At Home · 1 swap")).toBeVisible();
  await expect(chip(page)).toHaveAccessibleName("Place: Home. Change place");

  // delete the current place -> the most recently used other place becomes current
  await chip(page).click();
  await sheet(page).getByRole("button", { name: "Edit Home" }).click();
  await expect(page).toHaveURL(/#\/places\/.+/);
  await page.getByRole("button", { name: "Delete place" }).click();
  await page.getByRole("dialog", { name: "Delete Home?" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("At Full gym")).toBeVisible();
  await page.goto("/#/today");
  await expect(chip(page)).toHaveAccessibleName("Place: Full gym. Change place");
});

test("Plan: swaps per place, pick another (override) and Back to auto", async ({ page }) => {
  await usePlacesPlan(page);
  await seed(page);
  await chip(page).click();
  await sheet(page).getByRole("button", { name: "No equipment" }).click();
  await page.goto("/#/plan");
  await expect(page.getByRole("button", { name: "Place: No equipment. Change place" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Workout A/ }).getByLabel("2 swapped")).toBeVisible();
  await page.getByRole("link", { name: /Workout A/ }).click();
  await expect(page.getByText("for Goblet squat")).toBeVisible();
  await expect(page.getByRole("img", { name: "Dumbbells" }).first()).toBeVisible(); // missing item as an icon
  await page.getByRole("button", { name: "Pick another for Goblet squat" }).click();
  const picker = page.getByRole("dialog", { name: "Pick for Goblet squat" });
  await expect(picker.getByText("ALTERNATIVES")).toBeVisible();
  await expect(picker.getByRole("button", { name: "Goblet squat, not at No equipment" })).toBeVisible();
  await picker.getByRole("button", { name: "Bodyweight squat", exact: true }).click();
  await expect(page.getByText("Swapped to Bodyweight squat")).toBeVisible();
  await expect(page.getByText("your pick for Goblet squat")).toBeVisible();
  await page.getByRole("button", { name: "Back to auto" }).click();
  await expect(page.getByText("your pick for Goblet squat")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Split squat/ })).toBeVisible();
});
