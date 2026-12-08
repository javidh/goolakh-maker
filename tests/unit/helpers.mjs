// Shared test helpers: fixtures and a session builder (session shape: app/js/log.js header).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const ROOT = here("../../");
export const loadJSON = (rel) => JSON.parse(readFileSync(here("../../" + rel), "utf8"));
export const fixture = () => loadJSON("contract/fixtures/plan.min.json");
export const phasesFixture = () => loadJSON("tests/fixtures/plan.phases.json");

/** A completed session with explicit sets per entry: sets = [[{weight, reps|seconds}, ...], ...]. */
export function done(id, workoutId, startedAt, sets = [], exerciseIds = ["goblet-squat", "plank"]) {
  const t = Date.parse(startedAt);
  const end = Number.isNaN(t) ? startedAt : new Date(t + 45 * 60000).toISOString();
  return {
    id, workoutId, week: 1, startedAt, endedAt: end, updatedAt: end, note: "",
    entries: exerciseIds.map((ex, slot) => ({
      slot, plannedId: ex, exerciseId: ex, note: "", extra: 0,
      status: (sets[slot] || []).length ? "done" : "skipped",
      sets: (sets[slot] || []).map((s) => ({ weight: s.weight ?? null, reps: s.reps ?? null, seconds: s.seconds ?? null, loggedAt: startedAt })),
    })),
  };
}

/** n completed sessions following a rotation, one every 2 days from 2026-01-05. */
export function many(n, rotation = ["A"]) {
  return Array.from({ length: n }, (_, i) =>
    done(String(i + 1), rotation[i % rotation.length], new Date(Date.UTC(2026, 0, 5 + 2 * i, 10)).toISOString(), [[{ weight: 10, reps: 8 }]]));
}

/** Local-time ISO for a calendar day (10:00). */
export const local = (y, m, d, h = 10) => new Date(y, m - 1, d, h).toISOString();
