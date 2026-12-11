// D-014 (ui/free-style.md §Done list, components.md "Set summary", workout.md §7): the free-style Choose step lists
// the moves done, oldest -> newest above NEXT MOVE, each with its set summary and a [+] "one more set"; a row opens
// the move in review (dock "One more set" / "Next move"); collapsed to 3 rows (2 below 700 high).
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { seed, dock, usePlacesPlan, logAll, expectInViewport } from "./helpers.mjs";

const PLAN = JSON.parse(readFileSync(new URL("../../../contract/fixtures/plan.places.json", import.meta.url), "utf8"));
const exOf = (id) => PLAN.exercises.find((e) => e.id === id);

/** An in-progress free session on the Choose step: moves = [[exerciseId, [[weight, reps], ...]]]. */
function freeSession(moves) {
  const t = new Date(Date.now() - 20 * 60000).toISOString();
  return {
    id: "free1", kind: "free", workoutId: null, week: null, placeId: null, placeName: null, startedAt: t, endedAt: null, updatedAt: t, note: "",
    entries: moves.map(([id, sets], slot) => {
      const d = exOf(id).defaults;
      return { slot, plannedId: id, exerciseId: id, how: "free", status: "done", extra: 0, note: "",
        rx: { exerciseId: id, sets: d.sets, type: d.type, reps: d.reps, restSeconds: d.restSeconds, perSide: !!d.perSide, start: exOf(id).start },
        sets: sets.map(([weight, reps]) => ({ weight, reps, seconds: null, loggedAt: t })) };
    }),
    live: { step: "choose", warmup: [], cooldown: [], restEndsAt: null, restTotal: 0, lastLogAt: 0, open: {}, doneOpen: false },
  };
}
const FOUR = [
  ["goblet-squat", [[35, 10], [35, 9], [35, 8]]],
  ["push-up", [[null, 12], [null, 12]]],
  ["leg-press", [[180, 10], [200, 8], [200, 8]]],
  ["incline-push-up", [[null, 10]]],
];
const rows = (page) => page.getByTestId("done-row");
// The iPhone 13 profile's viewport is 390x664 (Safari chrome); the home-screen app gets the full 390x844.
const tall = (page) => page.setViewportSize({ width: 390, height: 844 });

test("finish a move -> done row with its summary -> [+] logs one more set -> summary updates; no 'One more set ·' row", async ({ page }) => {
  await usePlacesPlan(page);
  await seed(page);
  await page.getByRole("button", { name: /^Start free style/ }).click();
  await expect(page.getByText(/^DONE · /)).toHaveCount(0); // nothing done: the first Choose step looks as before
  await page.getByRole("searchbox").fill("push");
  await page.getByRole("button", { name: "Push-up", exact: true }).click();
  await logAll(page, 3);
  await expect(page.getByText("NEXT MOVE")).toBeVisible();
  await expect(page.getByText("DONE · 1")).toBeVisible();
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText("Push-up");
  await expect(rows(page).first()).toContainText("3 × 6");
  await expect(page.getByRole("button", { name: "Push-up, 3 sets, 6 reps, review" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^One more set · / })).toHaveCount(0); // D-014 replaced it
  await expect(page.getByRole("button", { name: "Show all" })).toHaveCount(0);
  await expect(dock(page).getByText("REST")).toBeVisible();

  await page.getByRole("button", { name: "One more set of Push-up" }).click();
  await expect(page.getByRole("heading", { name: "Push-up" })).toBeVisible();
  await expect(dock(page).getByText("REST")).toBeVisible(); // the running rest keeps running
  await dock(page).getByRole("button", { name: "Skip" }).click();
  await dock(page).getByRole("button", { name: "Log set 4 of 4" }).click();
  await expect(page.getByText("NEXT MOVE")).toBeVisible(); // logging it returns to Choose
  await expect(rows(page).first()).toContainText("4 × 6");
});

test("row tap reviews the move (One more set / Next move); the Exercise list shows set summaries", async ({ page }) => {
  await tall(page);
  await usePlacesPlan(page);
  await seed(page, { sessions: [freeSession(FOUR)], activeSessionId: "free1" });
  await page.goto("/#/workout");
  await page.getByRole("button", { name: "Leg press, 3 sets, top set 200 pounds for 8 reps, review" }).click();
  await expect(page.getByRole("heading", { name: "Leg press" })).toBeVisible();
  await expect(page.getByTestId("set-row-2")).toBeVisible();
  await expect(page.getByTestId("set-row-3")).toHaveCount(0); // no planned rows, nothing "now"
  await expect(page.getByText("← now")).toHaveCount(0);
  await expect(dock(page).getByRole("button", { name: /^Log set/ })).toHaveCount(0);
  await expect(dock(page).getByRole("button", { name: "One more set" })).toBeVisible();
  await dock(page).getByRole("button", { name: "Next move" }).click();
  await expect(page.getByText("NEXT MOVE")).toBeVisible();

  await page.getByRole("button", { name: "Exercise list" }).click();
  const sheet = page.getByRole("dialog", { name: "Exercises" });
  await expect(sheet).toContainText("3 × 8–10 @ 35 lb");
  await expect(sheet).toContainText("3 sets · top 200 lb × 8");
  await expect(sheet).toContainText("2 × 12");
  await sheet.getByRole("button", { name: /^Push-up/ }).click();
  await expect(page.getByRole("heading", { name: "Push-up" })).toBeVisible();
  await dock(page).getByRole("button", { name: "One more set" }).click();
  await expect(dock(page).getByRole("button", { name: "Log set 3 of 3" })).toBeVisible(); // one more than logged
});

test("collapse: newest 3 rows at 390x844, Show all / Show less persists for the session", async ({ page }) => {
  await tall(page);
  await usePlacesPlan(page);
  await seed(page, { sessions: [freeSession(FOUR)], activeSessionId: "free1" });
  await page.goto("/#/workout");
  await expect(page.getByText("DONE · 4")).toBeVisible();
  await expect(rows(page)).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Goblet squat, 3 sets, 8 to 10 reps at 35 pounds, review" })).toHaveCount(0);
  await expect(rows(page).first()).toContainText("Push-up"); // oldest hidden, newest at the bottom
  await expect(rows(page).last()).toContainText("Incline push-up");
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(rows(page)).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Goblet squat, 3 sets, 8 to 10 reps at 35 pounds, review" })).toBeVisible();
  await expect(rows(page).first()).toContainText("Goblet squat");
  await page.reload();
  await expect(rows(page)).toHaveCount(4); // session state
  await page.getByRole("button", { name: "Show less" }).click();
  await expect(rows(page)).toHaveCount(3);
  await expectInViewport(page, page.getByTestId("suggestion"));
});

test("collapse: newest 2 rows at 375x667; suggestion card and the search field's top stay on screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await usePlacesPlan(page);
  await seed(page, { sessions: [freeSession(FOUR)], activeSessionId: "free1" });
  await page.goto("/#/workout");
  await expect(page.getByText("DONE · 4")).toBeVisible();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).first()).toContainText("Leg press");
  await expect(rows(page).first()).toContainText("3 sets · top 200 lb × 8");
  await expectInViewport(page, page.getByTestId("suggestion"));
  const search = await page.getByRole("searchbox").boundingBox();
  const dockBox = await dock(page).boundingBox();
  expect(search.y).toBeLessThan(dockBox.y);
  // rows: 56 high, [+] 48
  const row = await rows(page).first().boundingBox();
  expect(Math.round(row.height)).toBe(56);
  const plus = await page.getByRole("button", { name: "One more set of Leg press" }).boundingBox();
  expect(Math.round(plus.height)).toBe(48);
});
