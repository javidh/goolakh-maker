# Today (`#/today`)

The home tab. Answers in one glance: what do I do next, where am I in the program, am I keeping it up. Derived numbers: see [logic-for-ui.md](logic-for-ui.md).

## Layout (390×844)

```
┌─────────────────────────────┐
│ Goolakh Maker      [fb][⚙]  │ top bar: brand mark left-aligned (not centered) on this screen only
├─────────────────────────────┤
│ Week 3 of 12 · Build        │ --fs-small --text-2: week + phase.name
│ ━━━━━━━━░░░░░░░░░░░░░░░░    │ program progress bar 6 high r-pill, --accent on --surface-2
│                             │
│ ┌ Next up ────────────────┐ │ card --surface-1 r-lg padding 20
│ │ NEXT UP          ~50 min│ │ caption --text-2 / chip
│ │ Workout B               │ │ --fs-h1 --fw-bold
│ │ Goblet squat   3 × 8–12 │ │ one row per exercise: name --fs-body, right "sets × reps"
│ │ Push-up        3 × 6–10 │ │   (time type: "2 × 20–40 s"), --text-2
│ │ Row machine    3 × 10–12│ │ max 6 rows, then "+2 more"
│ │ Plank          2 × 20–40s│ │
│ │ Last time: Mon 1 Dec    │ │ --fs-caption --text-3 (omit if never done)
│ └─────────────────────────┘ │
│                             │
│ ┌ This week ──────────────┐ │ card
│ │ [flame] 4-week streak   │ │ --fs-title, flame --accent
│ │ ● ● ○   2 of 3 done     │ │ dots 14 diameter: done --success, todo --surface-3
│ │ <restDays advice>       │ │ --fs-small --text-2 (program.restDays) only when a
│ └─────────────────────────┘ │   workout was done today or yesterday
│                             │
│ ┌ Tip ────────────────────┐ │ one tip from plan.tips, rotates daily
│ │ Breathe                 │ │ title --fw-semi, text --text-2
│ └─────────────────────────┘ │
│ ─ bottom third ──────────── │
│ [     Start workout B     ] │ Primary, 64 high, sticky: fixed 12 above tab bar
├─────────────────────────────┤
│ Today History Progress Plan │ tab bar
└─────────────────────────────┘
```

- The Start button is **fixed** (not in the scroll flow): bottom = tab bar top + 12, width column − 2×gutter, height `--tap-log`. The scroll area gets bottom padding 64 + 24 so the Tip card can scroll above it.
- Tapping the Next-up card body opens `#/plan/<workoutId>` (view only). Only the button starts.

## States

| State | What changes |
|---|---|
| Workout in progress | Start button becomes **"Resume workout B"** (`play` icon). The resume bar is **not** shown on Today (the button does the job). Next-up card shows "In progress · 3 of 12 sets" in `--accent` instead of "NEXT UP". |
| Done today already | Card caption "NEXT TIME" and a `--success-soft` line above the card: "[check] Done today: Workout A. Rest up, goolakh." Button stays Primary "Start workout B" (people may train twice; no block). |
| Never trained | Streak card shows "Your streak starts today." and 0 of 3 dots; no "Last time". |
| Program finished (completed sessions ≥ weeks × daysPerWeek) | Week line: "Program done · 12 of 12 weeks". Card on top: `--pr-soft` "You finished the program. Keep going with the same rotation, or start over in Settings." Rotation continues. |
| Backup overdue (no backup in 14 days and ≥ 3 sessions) | A `--warn-soft` row under the week line: "[alert] Back up your progress · last backup 18 days ago" (or "never"), tap → Settings, backup section. Dismissable × (comes back after 7 more days). |
| Storage not protected and ≥ 1 session | Same row style, lower priority than the backup row (only one row shows): "[alert] Your browser may clear this data. Back it up." → Settings. |
| Update ready | Pill under the week line: "Update ready · Reload". |

## Settings entry

Gear (top bar, right of feedback) → `#/settings`, pushed inside the Today tab stack (tab bar stays, back chevron returns).
