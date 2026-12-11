import test from "node:test";
import assert from "node:assert/strict";
import { makeBackup, parseBackup, backupFilename, counts } from "../../app/js/backup.js";
import { mailtoHref } from "../../app/js/backup-io.js";
import { emptyState, putSession, withSettings, setOverride, putPlace, currentPlace, SCHEMA } from "../../app/js/store.js";
import { done } from "./helpers.mjs";

const state = () => {
  let s = emptyState(new Date("2026-01-01T00:00:00Z"));
  s = withSettings(s, { units: "kg" });
  s = setOverride(s, s.currentPlaceId, "goblet-squat", "plank");
  s = putPlace(s, { id: "home", name: "Home", ticked: ["dumbbells"], seen: ["dumbbells"], overrides: {}, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", lastUsedAt: "2026-01-01T00:00:00.000Z" });
  s = putSession(s, done("1", "A", "2026-01-05T10:00:00Z", [[{ weight: 10, reps: 12 }, { weight: 10, reps: 11 }], [{ seconds: 30 }]]));
  s = putSession(s, done("2", "A", "2026-01-07T10:00:00Z", [[{ weight: 10, reps: 12 }]]));
  s = putSession(s, { ...done("3", "A", "2026-01-09T10:00:00Z", [[{ weight: 10, reps: 12 }]]), endedAt: null });
  return s;
};

test("filename is goolakh-backup-YYYY-MM-DD.json (local date)", () => {
  assert.equal(backupFilename(new Date(2026, 11, 7, 23, 59)), "goolakh-backup-2026-12-07.json");
});

test("backup round trip: export -> parse gives the same state and counts", () => {
  const s = state();
  const b = makeBackup(s, { now: new Date(2026, 0, 8), appVersion: "0.1.0" });
  assert.equal(b.filename, "goolakh-backup-2026-01-08.json");
  const r = parseBackup(b.text);
  assert.equal(r.ok, true, r.problems.join(", "));
  assert.deepEqual(r.data, s);
  assert.deepEqual(r.counts, { sessions: 2, inProgress: true, sets: 4, last: "2026-01-07T10:00:00Z" });
  assert.equal(r.appVersion, "0.1.0");
});

test("parseBackup rejects junk, other JSON, broken data and newer schemas", () => {
  assert.equal(parseBackup("not json").ok, false);
  assert.match(parseBackup(JSON.stringify({ hello: 1 })).problems[0], /not a Goolakh/);
  const broken = JSON.parse(makeBackup(state()).text);
  broken.data.sessions[0].startedAt = "never";
  assert.equal(parseBackup(JSON.stringify(broken)).ok, false);
  const newer = JSON.parse(makeBackup(state()).text);
  newer.data.schema = 999;
  assert.match(parseBackup(JSON.stringify(newer)).problems[0], /newer app/);
});

test("mailto fallback names the file", () => {
  const h = mailtoHref("goolakh-backup-2026-01-08.json");
  assert.match(h, /^mailto:\?subject=/);
  assert.match(decodeURIComponent(h), /goolakh-backup-2026-01-08\.json/);
});

test("backups carry places, overrides and the current place (D-010)", () => {
  const r = parseBackup(makeBackup(state()).text);
  assert.deepEqual(r.data.places.map((p) => p.name), ["Full gym", "Home"]);
  assert.deepEqual(currentPlace(r.data).overrides, { "goblet-squat": "plank" });
});

test("an old backup (schema 2, global swaps) restores with Full gym holding the swaps", () => {
  const old = { format: "goolakh-backup", formatVersion: 1, exportedAt: "2026-11-01T00:00:00.000Z", appVersion: "0.3.0", schema: 2,
    data: { schema: 2, createdAt: "2026-01-01T00:00:00.000Z", activeSessionId: null, settings: { units: "lb", swaps: { "goblet-squat": "leg-press" } },
      sessions: [done("1", "A", "2026-01-05T10:00:00Z", [[{ weight: 10, reps: 12 }]])] } };
  const r = parseBackup(JSON.stringify(old));
  assert.equal(r.ok, true, (r.problems || []).join(", "));
  assert.equal(r.data.schema, SCHEMA);
  assert.equal(r.data.places[0].name, "Full gym");
  assert.deepEqual(r.data.places[0].overrides, { "goblet-squat": "leg-press" });
  assert.equal(r.data.sessions[0].kind, "plan");
});
