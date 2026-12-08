// Backup and restore (D-003, ui/settings.md). Pure: build the backup file text, parse + validate a picked file,
// preview counts, replace. Browser glue (share sheet, download, mailto, file picking) is in backup-io.js.

import { migrate, validateState, SCHEMA } from "./store.js";
import { dayKey, completed } from "./schedule.js";

export const BACKUP_FORMAT = "goolakh-backup";

export function backupFilename(now = new Date()) {
  return `goolakh-backup-${dayKey(now)}.json`;
}

export function makeBackup(state, { now = new Date(), appVersion = "" } = {}) {
  const doc = { format: BACKUP_FORMAT, formatVersion: 1, exportedAt: now.toISOString(), appVersion, schema: SCHEMA, data: state };
  return { filename: backupFilename(now), text: JSON.stringify(doc, null, 1), mime: "application/json" };
}

/** Preview numbers: completed workouts, their sets, the newest one, and whether a workout is in progress. */
export function counts(state) {
  const done = completed(state.sessions);
  return {
    sessions: done.length,
    inProgress: state.sessions.some((s) => !s.endedAt),
    sets: done.reduce((n, s) => n + s.entries.reduce((m, e) => m + e.sets.length, 0), 0),
    last: done.length ? done[done.length - 1].startedAt : null,
  };
}

/** Parse a backup file's text. Returns { ok, problems, data (migrated state), counts, exportedAt, appVersion }. */
export function parseBackup(text) {
  let doc;
  try { doc = JSON.parse(text); } catch (e) { return { ok: false, problems: ["not a JSON file"] }; }
  if (!doc || doc.format !== BACKUP_FORMAT) return { ok: false, problems: ["not a Goolakh Maker backup"] };
  let data;
  try { data = migrate(doc.data); } catch (e) { return { ok: false, problems: [e.message] }; }
  const problems = validateState(data);
  if (problems.length) return { ok: false, problems };
  return { ok: true, problems: [], data, counts: counts(data), exportedAt: doc.exportedAt || null, appVersion: doc.appVersion || "" };
}

/** Restore = replace everything (ui/settings.md: merging was rejected). */
export function replaceState(_current, incoming) {
  return { ...incoming };
}
