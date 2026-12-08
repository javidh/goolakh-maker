# Progress (`#/progress`, `#/progress/<exerciseId>`)

## Exercise list

```
 Progress                                 --fs-h1
 ┌──────────────────────────────────────┐
 │ Goblet squat               45 kg  ↑ ›│ title; right: latest best set weight (or reps/seconds) + trend
 │ 9 sessions · PR 45 kg × 9            │ subtitle --text-2
 ├──────────────────────────────────────┤
 │ Push-up                   10 reps  → ›│
 └──────────────────────────────────────┘
```
- One row per exercise with ≥ 1 logged set, ordered by most recently trained. Swapped-in exercises appear under their own name.
- Trend icon (16, after the value): ↑ `--success` if the last best set beats the one from the session before; → `--text-3` if equal; ↓ `--text-3` (not red: a down day is normal). No trend with 1 session.
- Empty: icon `progress`, "Nothing to chart yet", "Log a workout and your lifts show up here."

## Exercise detail

Top bar: back, title = exercise name, feedback.

```
 Goblet squat                             --fs-h1
 Best: 45 kg × 9 · Mon 7 Dec              --fs-body --pr (trophy 16)
 [ 3 months | All ]                       segmented, default 3 months (All if < 3 months of data)

 ┌──────────────────────────────────────┐ chart card --surface-1 r-lg, padding 16
 │ 45 ┤                          ●      │ height 220 at 390 wide (aspect ≈ 16:10), 180 compact
 │    │                ●───●───●        │
 │ 40 ┤   ●───●───●───╯                 │
 │    │ ●╯                              │
 │ 35 ┼──────────────────────────────── │
 │     3 Nov      17 Nov     1 Dec      │
 └──────────────────────────────────────┘
 Tap a point to see the set.              --fs-caption --text-3

 SESSIONS                                 caption
 Mon 7 Dec    45 kg × 12, 11, 9    [PR]   rows 52, newest first; tap → History session detail
 Fri 4 Dec    42.5 kg × 12, 12, 10
```

### Chart rules (inline SVG, no library)

- One point per session = that session's best set (see logic-for-ui.md). Y = weight in display units (reps type with weight), reps (bodyweight), seconds (time). Y-axis label in the caption under the title: "Heaviest set, kg" / "Most reps" / "Longest hold, s".
- X = date, proportional to time (not evenly spaced by session).
- Line: 2.5 px `--chart-line`, round joins, no smoothing. Points: 8 diameter `--chart-line` with 2 px `--surface-1` ring; PR points 10 diameter `--pr`.
- Y range: min/max of visible data padded 10%, rounded to the increment; 3 gridlines (`--chart-grid`, 1 px) with labels `--fs-caption --text-3` left. X labels: 3 evenly spaced dates "3 Nov".
- 1 session: a single point centred plus text "One down. Log more to see a line."
- Tap/hover a point (hit area 44 around it): a tooltip card above the point (`--surface-3`, r-sm, `--fs-small`): "Fri 4 Dec · 42.5 kg × 12". Tap elsewhere hides it. The tooltip never extends outside the chart card (flip/shift horizontally).
- Weight changes in units re-render; no stored conversions.
- Rejected: e1RM charts (confusing for beginners), volume charts (noisy with deloads), a charting library (no-build, offline size).
