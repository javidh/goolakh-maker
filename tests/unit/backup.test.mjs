import test from "node:test";
import assert from "node:assert/strict";
import { makeBackup, parseBackup, backupFilename, counts } from "../../app/js/backup.js";
import { mailtoHref } from "../../app/js/backup-io.js";
import { emptyState, putSession, withSettings } from "../../app/js/store.js";
import { done } from "./helpers.mjs";

const state = () => {
  let s = emptyState(new Date("2026-01-01T00:00:00Z"));
  s = withSettings(s, { units: "kg", swaps: { "goblet-squat": "plank" } });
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
