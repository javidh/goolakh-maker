# Today (`#/today`)

The home tab. Answers in one glance: what do I do next, where am I in the program, am I keeping it up. Derived numbers: see [logic-for-ui.md](logic-for-ui.md).

## Modes on Today (D-013)

Today has two layouts, chosen by whether a session is in progress (README "Modes"). User feedback 2026-12-09-134928: "I don't know if I'm in a workout mode or another mode." Rule: the idle layout never shows a running clock, a live dot or "Resume"; the live layout never shows the Next-up card or the Free style button. Nothing on Today is ambiguous about which one you are in.

## Layout: idle, no session (390×844)

```
┌─────────────────────────────┐
│ Goolakh Maker      [fb][⚙]  │ top bar: brand mark left-aligned (not centered) on this screen only
├─────────────────────────────┤
│ (3/12)  [flame] 4 ●●○ [⌂Home⌄]│ status row 56: ring 56 = program week (logic: week / weeks,
│                             │   arc = program progress); flame + streak number --fs-title; week dots 14
│ ┌─────────────────────────┐ │ card --surface-1 r-lg padding 16
│ │ NEXT UP                 │ │ caption --fs-caption --fw-semi --text-2, 18 + 4 gap
│ │ Workout B    [clock] 50 │ │ --fs-h1 --fw-bold + meta pair (minutes)
│ │ ┌─────┐ [▣] Goblet squat│ │ left: workout body map sm (72); right: exercise rows 40:
│ │ │ map │      3 × 8–12   │ │   32 tile (clip poster, else equipment icon on --surface-2),
│ │ │ sm  │ [▣] Push-up     │ │   name --fs-small, "3 × 8–12" --fs-caption tabular --text-2
│ │ └─────┘ [▣] Row machine │ │ max 5 rows, then "+2" chip
│ │ [clock] Mon 1 Dec       │ │ last time, --fs-caption --text-3 (omit if never done)
│ └─────────────────────────┘ │
│ [free-style] Free style   ▶ │ Secondary 52, starts a free session in one tap (free-style.md)
│ [info] Breathe            ⌄ │ tip: one list row 56 (title only), tap expands text; rotates daily
│ ─ bottom third ──────────── │
│ [  ▶ Start workout B      ] │ Primary, 64 high, sticky: fixed 12 above tab bar, `play` icon
├─────────────────────────────┤
│ Today History Progress Plan │ tab bar
└─────────────────────────────┘
```

- The Start button is **fixed** (not in the scroll flow): bottom = tab bar top + 12, width column − 2×gutter, height `--tap-log`. The scroll area gets bottom padding 64 + 24 so the tip row can scroll above it.
- **Place chip** (D-010): right end of the status row, rules in [places.md](places.md) (max 50% of the row, min 96, name ellipsizes). Tap → place sheet; it does not trigger the status row's tap.
- **Next-up rows show the workout resolved for the current place** (places.md): a place swap shows the resolved name + `swap` 16 `--accent`; no fit shows the planned name `--text-3` + `alert` 16 `--warn`. Below 700 high the card shows max 4 rows (then "+N"), so the Free style button fits at 375×667 (rect check in free-style.md).
- Tapping the Next-up card body opens `#/plan/<workoutId>` (view only). Only the button starts. Tapping the status row opens `#/plan`.
- ~~Phase name as an accent chip under the ring~~: removed (D-013, user feedback 2026-12-09-135327 "Learn the moves button should be removed from this page": the phase name "Learn the moves" in an accent chip read as a button). The phase stays in the ring's `aria-label` ("Week 3 of 12 · Learn the moves") and is shown in the Plan tab's phase bar with its goal (plan.md). Learning a move stays reachable where the move is: How-to sheet from Plan → workout → exercise row, from the workout card thumbnail/body map/⋯, and from the free-style suggestion card `[i]` and row tiles. Rejected: a "Learn" entry or tutorial on Today (Today answers "what next", not "teach me").
- ~~Text lines "Week 3 of 12 · Build", "4-week streak", "2 of 3 done", restDays advice, tip text card~~: replaced by ring, flame number, dots, collapsed tip (D-008). Each visual keeps the old sentence as its `aria-label`.
- Rects at 375×667: status row 56 + card (16 + 22 + 36 + 8 + max(72, 4×40=160) + 26 + 16 ≈ 284) + 12 + Free style 52 + 12 + tip 56 fits above the fixed Start button with scrolling allowed; the Start button never moves.

## Layout: live, a session is in progress

```
┌─────────────────────────────┐
│ Goolakh Maker      [fb][⚙]  │
├─────────────────────────────┤
│ ┌─────────────────────────┐ │ live card: --accent-soft fill, 2px --accent border, r-lg, padding 16;
│ │ ● IN PROGRESS     12:34 │ │   whole card = button → #/workout. Row 18: live dot 8 --accent (pulse) +
│ │                         │ │   "IN PROGRESS" --fs-caption --fw-semi --accent; right: elapsed tabular --text-2,
│ │ Workout B        (5/14) │ │   or "Rest 0:47" --accent while a rest timer runs
│ │ [▣] Goblet squat        │ │ title --fs-h1 --fw-bold: workout name / "Free style"; right: ring 44 sets
│ │     set 3 of 3          │ │   logged / planned (free style: meta pair [sets] 9)
│ └─────────────────────────┘ │ now row 48: 40 tile + current move --fs-body + "set 3 of 3" --fs-caption --text-2
│ (3/12)  [flame] 4 ●●○ [⌂Home⌄]│ status row, as idle
│ [info] Breathe            ⌄ │ tip row
│ ─ bottom third ──────────── │
│ [  ▶ Back to workout B    ] │ Primary 64 fixed (free style: "Back to free style")
├─────────────────────────────┤
│ Today History Progress Plan │ no resume bar on Today: the live card + button do its job
└─────────────────────────────┘
```

- Card height 16+18+8+36+8+48+16 = 150. It is the first thing under the top bar, so the mode is the first thing read.
- Free style on the Choose step: now row = `free-style` tile + "Choosing next move" `--text-2`, no sub-line. Free style title meta: `[sets] 9` and `3 moves` pairs.
- Hidden while live: Next-up card, Free style button, "Done today" chip, update pill (README: never during a workout). The status row and place chip stay (place change mid-session: places.md).
- ~~Start button becomes "Resume workout B"~~: "Back to workout B" / "Back to free style" (D-013: "Resume" read as "something paused"; the session is running, the clock keeps going).
- Rejected: keeping the idle layout and only relabelling the button (that was v0.4.0 and the user could not tell the mode); a modal "You have a workout in progress" on opening Today (blocks browsing; the live card says it without a tap); a top banner over the status bar (iOS already uses that area for calls/recording).

## States

| State | What changes |
|---|---|
| Session in progress (plan or free style) | Live layout above (D-013). ~~"Resume workout B" + ring 32 on the Next-up card~~. |
| Done today already (idle only) | A `--success-soft` chip above the card: "[check] Workout A" (free style: "[check] Free style"). Button stays Primary "Start workout B" (people may train twice; no block). |
| Never trained | Flame shows 0 in `--text-3`, dots empty; no last-time line. |
| Program finished (completed sessions ≥ weeks × daysPerWeek) | Ring full in `--success` with `trophy`; one `--pr-soft` row "Program done. Keep going or restart in Settings." Rotation continues. |
| Backup overdue (no backup in 14 days and ≥ 3 sessions) | A `--warn-soft` row under the week line: "[alert] Back up your progress · last backup 18 days ago" (or "never"), tap → Settings, backup section. Dismissable × (comes back after 7 more days). |
| Storage not protected and ≥ 1 session | Same row style, lower priority than the backup row (only one row shows): "[alert] Your browser may clear this data. Back it up." → Settings. |
| Update ready | Pill under the week line: "Update ready · Reload". |

## Settings entry

Gear (top bar, right of feedback) → `#/settings`, pushed inside the Today tab stack (tab bar stays, back chevron returns).
