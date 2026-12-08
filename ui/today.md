# Today (`#/today`)

The home tab. Answers in one glance: what do I do next, where am I in the program, am I keeping it up. Derived numbers: see [logic-for-ui.md](logic-for-ui.md).

## Layout (390×844)

```
┌─────────────────────────────┐
│ Goolakh Maker      [fb][⚙]  │ top bar: brand mark left-aligned (not centered) on this screen only
├─────────────────────────────┤
│ (3/12)  [flame] 4   ●●○     │ status row 56: ring 56 = program week (logic: week / weeks,
│  Build                      │   arc = program progress); flame + streak number --fs-title;
│                             │   week dots 14; phase name as accent chip under the ring
│ ┌ Next up ────────────────┐ │ card --surface-1 r-lg padding 16
│ │ Workout B    [clock] 50 │ │ --fs-h1 --fw-bold + meta pair (minutes)
│ │ ┌─────┐ [▣] Goblet squat│ │ left: workout body map sm (72); right: exercise rows 40:
│ │ │ map │      3 × 8–12   │ │   32 tile (clip poster, else equipment icon on --surface-2),
│ │ │ sm  │ [▣] Push-up     │ │   name --fs-small, "3 × 8–12" --fs-caption tabular --text-2
│ │ └─────┘ [▣] Row machine │ │ max 5 rows, then "+2" chip
│ │ [clock] Mon 1 Dec       │ │ last time, --fs-caption --text-3 (omit if never done)
│ └─────────────────────────┘ │
│ [info] Breathe            ⌄ │ tip: one list row 56 (title only), tap expands text; rotates daily
│ ─ bottom third ──────────── │
│ [     Start workout B     ] │ Primary, 64 high, sticky: fixed 12 above tab bar
├─────────────────────────────┤
│ Today History Progress Plan │ tab bar
└─────────────────────────────┘
```

- The Start button is **fixed** (not in the scroll flow): bottom = tab bar top + 12, width column − 2×gutter, height `--tap-log`. The scroll area gets bottom padding 64 + 24 so the tip row can scroll above it.
- Tapping the Next-up card body opens `#/plan/<workoutId>` (view only). Only the button starts. Tapping the status row opens `#/plan`.
- ~~Text lines "Week 3 of 12 · Build", "4-week streak", "2 of 3 done", restDays advice, tip text card~~: replaced by ring, flame number, dots, collapsed tip (D-008). Each visual keeps the old sentence as its `aria-label`.
- Rects at 375×667: status row 56 + card (16 + 36 + 8 + max(72, 5×40=200) + 26 + 16 ≈ 302) + tip 56 fits above the fixed Start button with scrolling allowed; the Start button never moves.

## States

| State | What changes |
|---|---|
| Workout in progress | Start button becomes **"Resume workout B"** (`play` icon). The resume bar is **not** shown on Today (the button does the job). Next-up card title row gets a ring 32 (sets logged / planned) in place of the minutes pair. |
| Done today already | A `--success-soft` chip above the card: "[check] Workout A". Button stays Primary "Start workout B" (people may train twice; no block). |
| Never trained | Flame shows 0 in `--text-3`, dots empty; no last-time line. |
| Program finished (completed sessions ≥ weeks × daysPerWeek) | Ring full in `--success` with `trophy`; one `--pr-soft` row "Program done. Keep going or restart in Settings." Rotation continues. |
| Backup overdue (no backup in 14 days and ≥ 3 sessions) | A `--warn-soft` row under the week line: "[alert] Back up your progress · last backup 18 days ago" (or "never"), tap → Settings, backup section. Dismissable × (comes back after 7 more days). |
| Storage not protected and ≥ 1 session | Same row style, lower priority than the backup row (only one row shows): "[alert] Your browser may clear this data. Back it up." → Settings. |
| Update ready | Pill under the week line: "Update ready · Reload". |

## Settings entry

Gear (top bar, right of feedback) → `#/settings`, pushed inside the Today tab stack (tab bar stays, back chevron returns).
