// ui/feedback.md: button in every top bar, overlay, send, offline queue + badge, my notes.
import { test, expect } from "@playwright/test";
import { seed, dock } from "./helpers.mjs";

test("feedback from the workout: note + kind + app state reaches the Mac inbox", async ({ page, request }) => {
  await seed(page);
  await page.getByRole("button", { name: "Start Workout A" }).click();
  await dock(page).getByRole("button", { name: "Skip warm-up" }).click();
  await page.getByRole("button", { name: "Send feedback" }).click();
  const ov = page.getByRole("dialog", { name: "Feedback" });
  await expect(ov).toBeVisible();
  await expect(ov.getByText(/About: Workout A · Goblet squat · set 1 of 3/)).toBeVisible();
  const text = `e2e note: bigger log button ${Math.random().toString(36).slice(2, 8)}`;
  await ov.getByRole("textbox").fill(text);
  await ov.getByRole("combobox").selectOption("ask");
  const posted = page.waitForRequest((r) => r.method() === "POST" && new URL(r.url()).pathname === "/feedback");
  await ov.getByRole("button", { name: "Send" }).click();
  await expect(ov).toHaveCount(0);
  await expect(page.getByText("Sent ✓")).toBeVisible();
  const st = (await posted).postDataJSON().state; // attached state includes the session kind (ui/feedback.md, D-013)
  expect([st.session, st.kind, st.workoutId, st.exerciseId]).toEqual(["plan", "plan", "A", "goblet-squat"]);
  const list = await (await request.get("/feedback/list")).json();
  const mine = list.items.find((i) => i.text === text);
  expect(mine && mine.kind).toBe("ask");
});

test("offline: the note queues (badge), sends when back online, then shows in My notes", async ({ page, context, request }) => {
  const text = `e2e offline note ${Math.random().toString(36).slice(2, 8)}`; // the inbox is shared across runs
  await seed(page);
  await context.setOffline(true);
  await page.getByRole("button", { name: "Send feedback" }).click();
  const ov = page.getByRole("dialog", { name: "Feedback" });
  await ov.getByRole("textbox").fill(text);
  await ov.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Saved, will send when online")).toBeVisible();
  await expect(page.getByTestId("feedback-badge")).toBeVisible();
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByTestId("feedback-badge")).toHaveCount(0, { timeout: 10000 });
  const list = await (await request.get("/feedback/list")).json();
  expect(list.items.some((i) => i.text === text)).toBe(true);
  await page.getByRole("button", { name: "Send feedback" }).click();
  await page.getByRole("button", { name: "My notes" }).click();
  await expect(page.getByText(text)).toBeVisible();
});

test("closing with text asks first", async ({ page }) => {
  await seed(page);
  await page.getByRole("button", { name: "Send feedback" }).click();
  const ov = page.getByRole("dialog", { name: "Feedback" });
  await ov.getByRole("textbox").fill("half a thought");
  await ov.getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("Discard this note?")).toBeVisible();
  await page.getByRole("button", { name: "Keep writing" }).click();
  await expect(ov.getByRole("textbox")).toHaveValue("half a thought");
});
