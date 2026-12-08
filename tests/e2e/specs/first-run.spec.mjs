// ui/first-run.md: Welcome -> (iPhone Safari tab) Install first -> warm-up, at most 2 screens.
import { test, expect } from "@playwright/test";

test("fresh install opens Welcome with the plan, kg/lb choice and a start button", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/#\/welcome$/);
  await expect(page.getByText("Fixture plan")).toBeVisible();
  await expect(page.getByText("Tiny plan for app tests.")).toHaveCount(0); // summary sentence dropped (D-008)
  await expect(page.getByLabel("3 days a week")).toBeVisible();
  await expect(page.getByLabel("2 weeks")).toBeVisible();
  await expect(page.getByRole("radio", { name: "lb" })).toBeChecked(); // US default (D-008)
  await expect(page.getByRole("button", { name: "Start Workout A" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send feedback" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Tabs" })).toHaveCount(0);
});

test("iPhone Safari tab: install hint, then keep going lands on the warm-up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "kg" }).check({ force: true });
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await expect(page.getByRole("heading", { name: "Put it on your Home Screen" })).toBeVisible();
  await expect(page.getByText("Safari and the Home Screen app keep separate data.")).toBeVisible();
  await page.getByRole("button", { name: "Done, I'll open it there" }).click();
  await expect(page.getByText("Now open Goolakh Maker from your Home Screen.")).toBeVisible();
  await page.getByRole("button", { name: "Keep going in Safari" }).click();
  await expect(page).toHaveURL(/#\/workout$/);
  await expect(page.getByRole("heading", { name: "Warm-up" })).toBeVisible();
  await expect(page.getByText("Easy bike")).toBeVisible();
  // settings were saved: reload resumes the workout, not Welcome
  await page.reload();
  await expect(page).toHaveURL(/#\/workout$/);
});
