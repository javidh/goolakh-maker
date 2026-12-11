# Settings (`#/settings`)

Pushed from the Today gear. Top bar: back, title "Settings", feedback. Inset-grouped list sections, in this order.

```
 DISPLAY
 │ Units                    [ lb | kg ] │ segmented inside the row, default lb (D-008)
 │ Appearance      [ Dark | Light | System ] │ default Dark

 WORKOUT
 │ Rest timer sound                [on] │ toggle, default on
 │ Vibrate when rest ends          [on] │ toggle, default on; see below
 │ Keep screen awake               [on] │ toggle, default on (Wake Lock during workouts)

 PLACES
 │ [place] Places              2     › │ → #/places (places.md); value = count; --warn chip "1 new" if any place has unseen equipment

 YOUR DATA
 │ [shield] Storage    Protected        │ status row, see below
 │ Last backup         18 days ago      │ --warn when > 14 days or never (with ≥ 3 sessions)
 │ [ Email backup ]                     │ Primary 52 (inside the section, full width)
 │ [ Restore from file ]                │ Secondary 52
 │ ┌ info card (--surface-2) ─────────┐ │
 │ │ On iPhone, Safari and the Home   │ │ iOS note, always shown on iOS (any context),
 │ │ Screen app keep separate data.   │ │ hidden on other platforms
 │ │ Use one. To move: Email backup   │ │
 │ │ here, then Restore from file in  │ │
 │ │ the other one.                   │ │
 │ │ You're in: Home Screen app       │ │ --fw-semi: "Home Screen app" | "Safari tab"
 │ └──────────────────────────────────┘ │

 ABOUT
 │ Version          1.0.0 (a1b2c3d)     │ from the build stamp
 │ Plan             Beginner full body v1│ program.name + plan version
 │ Send feedback                      › │ opens the feedback overlay (same as top-bar button)

 DANGER ZONE
 │ [ Reset everything ]                 │ Danger 52
```

## Vibrate row

If `navigator.vibrate` is missing (all iPhones), the row is disabled (opacity .4, toggle off) with subtitle "Not supported on this phone" `--text-3`. Rest-end sound is then the only alert.

## Storage status row

From `navigator.storage.persisted()` at screen open:
- `true` → `shield` `--success`, value "Protected", subtitle "Your browser won't clear this data on its own."
- `false` → `alert` `--warn`, value "Not protected", subtitle "Your browser may clear it if the phone runs low on space. Back up often." Plus a Ghost "Ask again" (calls `persist()`; result toast "Storage protected" / "Your browser said no. Keep backups.").
- API missing → row hidden.
- Optional second line when `navigator.storage.estimate()` exists: "Using 0.4 MB" `--text-3`.

## Email backup

1. Build `goolakh-backup-YYYY-MM-DD.json` (all sessions, settings, places with their overrides and the current place (D-010); app version and export time in the file).
2. If `navigator.canShare({files:[file]})` → `navigator.share({files:[file], title: "Goolakh Maker backup", text: "Goolakh Maker backup from 7 Dec 2026. Open the app, Settings, Restore from file."})`. The iOS share sheet offers Mail, Files, AirDrop.
3. Else (desktop, older browsers) → download the file, then open `mailto:?subject=Goolakh%20Maker%20backup%207%20Dec%202026&body=...` whose body says "Attach the file goolakh-backup-2026-12-07.json from your Downloads." and a toast "Backup saved to Downloads".
4. On a successful share (promise resolves) or download, store "Last backup" = now. A user-cancelled share (AbortError) changes nothing, no toast.

## Restore from file

1. Hidden `<input type="file" accept="application/json,.json">`, opened by the button.
2. Parse and validate. Invalid → dialog "That's not a Goolakh Maker backup." / "Pick a file named goolakh-backup-….json." / "OK".
3. Valid → confirm sheet:
```
 Restore this backup?
 From 7 Dec 2026 · 23 workouts · last on Mon 7 Dec
 This replaces everything on this phone (18 workouts now).
 [ Replace my data ]   Danger 52
 [ Cancel ]            Ghost
```
4. On replace: write, reload state, toast "Backup restored · 23 workouts", go to `#/today`. A workout in progress is discarded by restore (the sheet adds the line "Your workout in progress will be lost." when one exists).
- Rejected: merging backups (duplicate and conflicting sessions are hard to explain; the move-between-contexts case only needs replace).

## Reset everything

Dialog: "Reset everything?" / "Deletes all workouts, notes and settings on this phone. Email a backup first if you might want them." / Secondary "Email backup first" (runs backup, keeps dialog open after) / Danger "Delete everything" / "Cancel". Deletes places too; the next start recreates "Full gym". After delete → `#/welcome`. Feedback queue is not deleted (it belongs to the feedback module).
