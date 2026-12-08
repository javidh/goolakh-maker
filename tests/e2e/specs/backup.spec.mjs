// ui/settings.md: Email backup (download fallback when the share sheet can't take files) and Restore from file.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { seed, session } from "./helpers.mjs";

test("backup downloads goolakh-backup-YYYY-MM-DD.json; restore replaces data after a preview", async ({ page }) => {
  await page.addInitScript(() => { navigator.canShare = () => false; });
  await seed(page, { sessions: [session("a", new Date(Date.now() - 86400000).toISOString())] });
  await page.goto("/#/settings");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Email backup" }).click()]);
  const y = new Date();
  const name = `goolakh-backup-${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}.json`;
  expect(dl.suggestedFilename()).toBe(name);
  const text = readFileSync(await dl.path(), "utf8");
  expect(JSON.parse(text).data.sessions).toHaveLength(1);
  await expect(page.getByText("Backup saved to Downloads")).toBeVisible();
  await page.waitForTimeout(800); // the mailto draft opens 500 ms after the download; let it pass before navigating

  // wipe, then restore the file
  await page.getByRole("button", { name: "Reset everything" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page).toHaveURL(/#\/welcome$/);
  await seed(page);
  await page.goto("/#/settings");
  await page.locator("input[type=file]").setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(text) });
  await expect(page.getByText("Restore this backup?")).toBeVisible();
  await expect(page.getByText(/1 workout/).first()).toBeVisible();
  await page.getByRole("button", { name: "Replace my data" }).click();
  await expect(page.getByText("Backup restored · 1 workout")).toBeVisible();
  await expect(page).toHaveURL(/#\/today$/);
  await page.getByRole("link", { name: "History" }).click();
  await expect(page.getByTestId("history-row")).toHaveCount(1);
});

test("restore rejects a file that is not a backup", async ({ page }) => {
  await seed(page);
  await page.goto("/#/settings");
  await page.locator("input[type=file]").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{\"hi\":1}") });
  await expect(page.getByText("That's not a Goolakh Maker backup.")).toBeVisible();
});
