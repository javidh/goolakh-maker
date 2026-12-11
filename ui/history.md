# History (`#/history`, `#/history/<sessionId>`)

## List

```
┌─────────────────────────────┐
│               [fb]          │ top bar (title appears on scroll)
│ History                     │ --fs-h1
│ ▪▪▫▪▪▫▫ ... (12 weeks)      │ activity grid: 12 columns (weeks) × 7 rows (Mon–Sun), cells 10, gap 3,
│                             │   done --success, empty --surface-2, today outlined --accent; no text
│ DECEMBER 2026               │ month header: caption --text-2, sticky under the top bar
│ ┌─────────────────────────┐ │ inset-grouped list
│ │ Mon 7 [map] Workout B › │ │ "Mon 7" (tabular, --fw-semi, 56 col) + body map xs + workout name
│ │   [clock]47 [sets]12 [weight]9,520 [trophy]2 │ meta row (icon + number pairs), PR pair only if any
│ ├─────────────────────────┤ │
│ │ Fri 4  Workout A     ›  │ │
│ │ Thu 3 [map] Free style · Legs › │ │ free-style session (free-style.md): "Free style", group if one
│ └─────────────────────────┘ │
│ NOVEMBER 2026               │
│ ...                         │
└─────────────────────────────┘
```
- Newest first, grouped by month. Rows 64 high (two lines). Tap → detail.
- In-progress workout is not listed (resume bar covers it).
- Render the first 50 rows, then more as the user nears the end (sessions are small; a plain list is fine).
- Empty: icon `history`, "No workouts yet", "Your sessions will show up here.", Primary "Start workout A" (only if none in progress).

## Session detail

Pushed in the History stack. Top bar: back, title "Mon 7 Dec", right: feedback, then **Edit** (text button `--accent` `--fw-semi`, 44 high).

```
 Workout B                         --fs-h1
 [clock] 18:02 · 47  [sets] 12  [weight] 9,520  [trophy] 2  [place] Home   meta row (place = session snapshot)
 [map md]                          workout body map md (exercises done)
 [note] "Felt strong, gym busy"    workout note, if any

 [▣] Goblet squat                  exercise header: 32 tile (poster or equipment icon) + name --fw-semi;
                                   if swapped: "Leg press (swapped from Goblet squat)"; place swap or override:
                                   "Push-up (for Bench press at Home)"; no fit: "Bench press · no fit" --text-3
 1   90 lb × 12
 2   95 lb × 11
 3   95 lb × 9        [trophy]
 [note] "Seat on hole 4"
 PLANK · skipped                   --text-3
```
Set rows 44 high, tabular, weights in display units.

### Edit mode

Tapping Edit switches the same screen (no new route) to edit mode; top-bar button reads **Done**.
- Date/time row at top: "Started  Mon 7 Dec, 18:02" → native `<input type="datetime-local">` (duration is kept; endedAt moves with it).
- Every set row gets a trailing `trash` icon button (44) in `--danger` and the row itself opens the set edit sheet (same as in workout: two steppers + Save).
- Under each exercise: Ghost "+ Add set" (prefills the last set's values).
- Notes become tappable (note sheet).
- At the bottom: Danger button "Delete workout".
- Deleting a set: immediate, toast "Set deleted · Undo" (5 s). An exercise with 0 sets shows "no sets" and still counts as done only if the session has other sets.
- "Delete workout": dialog "Delete this workout?" / "Mon 7 Dec · Workout B · 12 sets. This can't be undone." / Danger "Delete" / "Cancel" → back to list, toast "Workout deleted".
- Leaving with Back while editing saves (edits are saved as they happen; there is no Cancel). PRs, streak, week and next workout recompute after any edit or delete (they are derived).
- Deleting a plan session changes `completedCount` (free style doesn't, logic-for-ui.md), so the next workout in the rotation may change; no warning needed.

~~Subtitle sentences ("23 workouts · since 3 Nov", "47 min · 12 sets · 4,320 kg")~~: replaced by the activity grid and meta rows (D-008).
