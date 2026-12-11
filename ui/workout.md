# Workout in progress (`#/workout`)

Context: phone on a bench, sweaty thumb, 60–90 s rest. The default path for one set is **one tap** ("Log set") because the steppers come prefilled. Everything for logging lives in the bottom third (the **dock**); everything to read lives above it.

The in-progress session is saved after **every** change (set logged, edited, skipped, note typed with 500 ms debounce, step changed), so a killed app resumes exactly here.

## Steps

`Warm-up → Exercise 1 … Exercise N → Cooldown → Finish` (→ Done summary). The step strip shows where you are.

Exercises are the workout **resolved for the current place** (places.md, D-010). Free-style sessions (D-013) have no warm-up/cool-down; they alternate a Choose step and one exercise step per move, and end only by "Finish session": [free-style.md](free-style.md).

## Frame

```
┌─────────────────────────────┐ safe-area top
│ [‹] (● Workout B 12:34)[fb][⋯]│ top bar: ‹ = leave (to Today); title = session chip (components.md, D-013); 2px --accent bottom edge
│ ○ ● ● ◉ ○ ○ ○               │ step strip, 44 high
├─────────────────────────────┤
│                             │
│   step content (scrolls)    │
│                             │
├─────────────────────────────┤ dock top edge
│   DOCK (fixed, z-dock)      │ stepper / rest panel / step button
└─────────────────────────────┘ safe-area bottom
```

- **Step strip**: one dot per step (warm-up, each exercise, cooldown), 10 diameter, 12 apart, left-aligned under the bar, inside a 44-high tappable strip. Dot states: done `--success`, skipped `--text-3` hollow, current `--accent` 14 diameter, todo `--surface-3`. Tapping the strip opens the **Exercise list sheet**.
- **Top bar ⋯** → Workout action sheet: "Finish workout" (`check`), "Workout note" (`note`), "Exercise list" (`plan`), "Place: Home" (`place`, → place sheet; mid-workout rule in places.md), "Discard workout" (`trash`, danger).
- **‹ (leave)** → `#/today`, workout stays in progress (Today live card + "Back to workout B", resume bar elsewhere; README "Modes"). No dialog.
- Scroll content bottom padding = dock height + 16, so the last content line is always visible above the dock.
- Screen awake: request a Wake Lock on entering workout mode when the setting is on (default on); re-request on `visibilitychange`; release on leaving workout mode.

## 1. Warm-up step

Content:
```
 Warm-up   [clock] 7 min   (ring 32)     --fs-h2 + meta pair (Σ seconds, rounded up); ring = items checked / total
 ┌───────────────────────────────────┐
 │ [ ] Easy bike or brisk walk  5:00 │   checklist rows 56 high, list-row style
 │ [ ] Arm circles             0:30 │   checkbox 28, whole row toggles
 │ [ ] Bodyweight squats       1:00 │   text from plan warmup[].text, time m:ss right
 └───────────────────────────────────┘
 [▣][▣][▣][▣]   (workout map xs)       coming up: one 40×40 tile per exercise (clip poster, else
                                         equipment icon on --surface-2), then the workout body map xs
```
- ~~Headline "Get warm, then get strong." and the "Coming up: …" sentence~~: replaced by the ring and tiles (D-008). Tiles have `aria-label` = exercise name; not tappable.
- A checked row: tick `--success`, text `--text-2` with no strikethrough.
- No timers per item in v1 (rejected: auto-advancing warm-up timers; beginners do these at their own pace and it adds sound noise).
- Dock: one Primary 64 button "Start lifting" (enabled always, even with unchecked items), plus above it a Ghost 44 "Skip warm-up" only when nothing is checked. Both go to Exercise 1. Warm-up dot = done if ≥ 1 item checked, else skipped.

## 2. Exercise step

### Content (above the dock)

```
 ┌──────┐┌─────┐ Goblet squat              header row, height max(72, text column)
 │ clip ││ map │ [eq-dumbbell] [sets] 3 × 8–12    meta row (components.md), wraps by pair
 │  ▶   ││ sm  │ [clock] 1:30
 └──────┘└─────┘ thumb 72 (compact 64) + body map sm 72 high, 8 apart; name --fs-h2 --fw-bold
 ┌ target ─────────────────────────────┐ --accent-soft r-md padding 12, height 72
 │ 45 lb  [↑ +5 lb]     40 lb ▆▆▅      │ left: target --fs-stat --fw-bold --accent + delta chip
 │                           12 12 11  │ right: rep bars of last time (components.md)
 └─────────────────────────────────────┘
 (1)  40 lb × 12            [check]     set rows 52 high, tabular; set number in a 28 circle --surface-3
 (2)  40 lb × 11            [check]     logged: --text, tick --success; tap = edit
 (3)  45 lb × 8–12          ← now       current: --accent-soft fill, --accent left bar 4
                                        planned: --text-3 "— × 8–12"
 [+]                                    Ghost icon button 44 "Add set", only after all planned sets are logged
 [note] "Seat on hole 4"                last note for this exercise, if any, --text-2 italic (user's own words)
 [note] [more]                          two Icon buttons 44 (aria "Exercise note", "More"), left-aligned
```

- No caption "EXERCISE 2 OF 4" (the step strip shows it) and no sentences: the reason text from logic-for-ui.md becomes the delta chip + last-time rep bars, and is kept only as the target card's `aria-label`.
- Header slot rules: clip → thumbnail (tap = How-to sheet). No clip → no thumbnail; the body map moves to the left edge and the name column widens by 80. The body map is always shown (muscles come from the plan, not the clip) and is also a tap target for the How-to sheet (44 min, it is 69×72).
- `⋯` opens the **Exercise action sheet**: "How to do it" (`info`), "Swap for easier: <name>" (`arrow-down`), "Swap for harder: <name>" (`arrow-up`), "Pick another for <planned name>" (`swap`, plan sessions; opens the exercise picker, places.md §Override), "Skip this exercise" (`skip`), "Add a set" (`plus`), "Remove last set" (`minus`, only if ≥ 1 logged), "Exercise note" (`note`). Swap rows only appear when the plan gives `easier`/`harder` (non-null) **and that exercise fits the current place** (D-010); the How-to sheet footer follows the same rule.
- The current set row is auto-scrolled into view (`block: nearest`) after each log and on entering the step; header visuals never change this (rect rules in [exercise-clip.md](exercise-clip.md)). At 375×667 the content area is ≈ 299: header 72 + 12 + target 72 + 12 leaves 131 for set rows, so the "now" row (52) is visible without scrolling for set 1–2 and by auto-scroll after.
- Place swap or override (D-010): the meta row's first pair is a `swap` icon 20 `--accent` (no extra height; aria "Instead of Bench press: no barbell at Home"). A pick that doesn't fit the place adds a `--warn` `alert` 20 pair (aria "Not at Home").
- First time (no history): target card shows a `1st` chip and the plan's `start` text (`--fs-body`, coach content) instead of number + chip + bars.
- Time type: meta "2 × 20–40 s"; target card big number is the seconds target ("40 s"), bars are seconds; set rows "(1)  35 s".
- Bodyweight: target big number is the reps goal ("10 reps"), no weight; rows show weight only if added ("BW + 5 lb").
- Dumbbell: dock weight label "lb each" (kg mode "kg each"); volume uses the number as logged.
- ~~Text header with caption, How-to pill, suggestion sentence and "Last time" sentence~~: replaced by D-008 (user: too much text).

### 2a. No-fit step (D-010)

A planned exercise with no fitting alternative at this place (rare: the coach ends alternatives with a bodyweight option). Content: the normal header for the **planned** exercise with name `--text-3`, then a `--warn-soft` r-md band 56: `alert` 20 + the missing equipment as eq icons 24 `--warn` (aria "Needs barbell and bench, not at Home"). No target card, no set rows. Dock: Primary 64 "Pick another" (→ picker "Pick for <name>", single) and above it Ghost 44 "Skip" (same as Skip exercise). Height 12+44+8+64+12 = 140 + safe area. Step dot is todo until resolved.

### Dock: logging state

```
┌─────────────────────────────┐  --surface-1, top border 1px --line, radius r-xl top corners
│ WEIGHT · lb each            │  caption 18 high
│ [ − ]      45 lb      [ + ] │  stepper, --tap-log, step 5 lb (barbell 2.5 lb)
│ REPS · 8–12                 │  caption
│ [ − ]      12 reps    [ + ] │  stepper, --tap-log
│ [        Log set 3        ] │  Primary, --tap-log, label "Log set 3 of 3"
└─────────────────────────────┘  + safe-area bottom
```
- Padding 12 top, 16 sides, 12 + safe-area bottom; 8 between rows. Height at 390×844: 12 + 18+4+64 + 8 + 18+4+64 + 8 + 64 + 12 = 276 + 34 safe = 310 (37% of 844). At 375×667 compact: 12+18+4+56+8+18+4+56+8+56+12 = 252 (38%). Content above keeps ≥ 300 at 375×667.
- Bodyweight without added weight: the weight row is replaced by a 32-high Ghost "+ Add weight" (tap → weight row appears, step from 0).
- Time type: reps stepper becomes "SECONDS · target 20–40" stepper (step 5) and a Secondary 44 "Start hold timer" sits between it and Log set; tapping it counts up in the value (`--accent`) with a 3-2-1 beep if sound is on; tap again "Stop" → value set, user taps Log set.
- **Log set** tap: record set (save), the row ticks with a 200 ms `--success` flash, then:
  - more sets of this exercise → rest panel with this exercise's `restSeconds`, prefill for the next set.
  - last set of this exercise → card advances to the next exercise (content cross-fades `--dur-base`) and the rest panel starts with this exercise's `restSeconds`.
  - last set of the last exercise → no rest; go to Cooldown.
- PR live hint: if the logged set beats the heaviest-weight/most-reps PR, the row gets a `--pr` chip "PR" (trophy). No toast, no confetti mid-workout.

### Dock: rest state

The dock morphs (height animates `--dur-base`) into the rest panel. Same top edge position or lower, never taller than the logging dock.

```
┌─────────────────────────────┐
│ REST            Next: set 3 │  caption --text-2; right: "Next: (3) 45 lb × 8–12" or "Next: Push-up"
│          1:12               │  --fs-timer --fw-heavy tabular, centred
│ ━━━━━━━━━━━━━━━━░░░░░░░░░░  │  6 high progress, --accent shrinking to the left
│ [ −15 s ] [ +15 s ] [ Skip ]│  three buttons --tap-log high, equal width, 8 gap; Skip = Primary
└─────────────────────────────┘
```
- −15/+15 adjust `restEndsAt` (min 0, max 10:00 remaining). Skip → logging state now.
- At 0: if Sound is on, play a short 2-tone beep (Web Audio, generated, ≈ 0.4 s, unlocked by the first Log set tap); if Vibrate is on and `navigator.vibrate` exists, vibrate `[200, 100, 200]`. The timer text turns `--success` and reads "Go!" for 1.5 s, then the dock returns to logging state. Then a small line above the WEIGHT caption shows overtime "Rested 0:12 more" counting up in `--text-3` until the next set is logged.
- If the app was in the background at 0 (web apps can't alert while locked on iPhone), on return it simply shows logging state with the overtime line.
- During rest the content stays scrollable and set rows stay tappable to edit (edit sheet covers the dock; timer keeps running underneath; sound still plays).
- Resume bar elsewhere shows "Rest 0:47".

## 3. How-to sheet

Bottom sheet, 92% height. From the card thumbnail or body map, the ⋯ menu, and exercises in Plan. The clip is the how-to; words are the backup.
```
 Goblet squat  [eq-dumbbell]          [×]   sticky header (name --fs-title, equipment icon 20)
 ┌─────────────────────────────┐            clip player (exercise-clip.md), square min(width, 40vh)
 │       video loop            │            no clip → this block is absent
 └─────────────────────────────┘
 ┌────────────┐  MAIN                       body map lg (168 high), left
 │ front back │  [● Quads] [● Glutes]       muscle chips (components.md), right column, wrap;
 │  body map  │  HELPS                      captions --fs-caption --text-3, the only labels
 └────────────┘  [● Inner thighs] [● Abs]
 [chevron] Steps · 4                        accordion row 56: collapsed when a clip exists,
   1  Hold a dumbbell at your chest.        expanded when not; inside: numbered steps (24 circle),
   2  Sit down between your heels.          then cues with [check] --success, then mistakes with
   [check] Chest up                         [close] --danger: no "THINK ABOUT"/"AVOID" captions
   [close] Heels lifting
 ── sticky footer ──
 [arrow-down Leg press] [arrow-up Split squat]   two Secondary 52 (only those that exist),
                                            hidden when opened outside a workout
```
- All training text from plan.json `exercises[]`; muscle names from the components.md table.
- Accordion open/closed state is remembered per session (not per exercise). Expanding scrolls the steps into view.
- ~~No images in v1 (rejected: GIFs/videos: licensing and offline size; the coach writes steps instead).~~ Superseded by D-007/D-008: own Godot clips with glowing muscles; text steps stay and never depend on the clip. Player rules: [exercise-clip.md](exercise-clip.md).
- Rects at 375×667 (sheet ≈ 613): header 52 + clip 267 + 12 + map 168 = 499, so the Steps row starts at ≈ 511 and stays on screen without scrolling. At 390×844: 52 + 338 + 12 + 168 = 570 of 776.

## 4. Swap

From the sheet footer or ⋯ menu. Dialog-free, one confirm sheet:
```
 Swap Goblet squat for Leg press?            --fs-title
 Just for today, logged sets stay as they are.   --text-2
 [ ] Use Leg press every time at Home        toggle row (per place, D-010)
 [ Swap ]                                    Primary
 [ Cancel ]                                  Ghost
```
- Swap replaces the exercise from the **current** set on; already logged sets stay under the old exercise (the session keeps both in History). Suggested weight recomputes for the new exercise. Swapping again from the new card offers its own easier/harder.
- ~~"Use every time" stores a swap preference (plannedId → chosenId), shown in Plan as "You use: Leg press" + "Undo swap".~~ Superseded by D-010: it stores the **current place's** override (plannedId → chosenId), shown in Plan as "your pick" with Ghost "Back to auto" (places.md). No Settings entry.
- Toast: "Swapped to Leg press".

## 5. Skip exercise

From ⋯. No dialog if 0 sets logged: marks skipped, advances, toast "Skipped Plank · Undo" (5 s, Undo restores). With sets logged the label is "Done with this exercise" and it marks it done with the logged sets (no rest timer).

## 6. Notes

- **Exercise note**: sheet with a textarea (17 px, 4 lines visible, autofocus), title "Note for Goblet squat", hint placeholder "Seat height, grip, how it felt…", footer Primary "Save". Saved on the session's exercise entry; the newest note for that exercise shows on the card next time ("[note] Seat on hole 4") and in History.
- **Workout note** (⋯ menu, and on the Done summary): same sheet, title "Workout note", placeholder "How did today go?".

## 7. Exercise list sheet

From the step strip or ⋯. Rows (56): status icon (tick / skip / current dot / empty), name, then line 2: "2 of 3 sets" for current/partial rows, the set summary (components.md, D-014) for done rows, in plan workouts and free style alike. Plan workouts get **no** done list on screen (D-014: fixed order already shown by the strip and "coming up" tiles; the exercise step needs its ≥ 300 content). Free style: rows of moves done, last row "[plus] Next move" (→ Choose step); ~~first row "Add exercise" (multi picker)~~ (D-013). Tapping a row jumps there (any order allowed; the strip reflects it). No reordering in v1.

## 8. Cooldown step

Same layout as warm-up: "Cool-down [clock] 3 min (ring)", plan `cooldown[]` checklist, no tiles. Dock: Primary "Finish workout" (64). Optional, so no skip button needed.

## 9. Finish and discard

- "Finish workout" (Cooldown dock or ⋯): if any planned exercise has 0 sets and is not skipped, dialog: "Finish with 2 exercises not done?" / "They'll be marked skipped." / Primary-style "Finish" / "Keep going". Otherwise finish immediately → save session → `#/done/<id>`.
- 0 sets logged at all: dialog "Nothing logged yet" / "Finish without saving?" / Danger "Discard" / "Keep going".
- "Discard workout": dialog "Discard this workout?" / "The 7 sets you logged will be deleted." / Danger "Discard" / "Cancel" → `#/today`, toast "Workout discarded".

## 10. Edit a logged set

Tap a logged row → sheet "Set 2 · Goblet squat" with the same two steppers (64 high), Primary "Save", Danger-text Ghost "Delete set". Deleting renumbers later sets. Edits never restart the rest timer.

## What must never happen here

- A toast, banner, button or the feedback button inside the dock area.
- A clip playing anywhere except the How-to sheet, or any clip element inside or over the dock.
- The dock covering the current set row (auto-scroll guarantees it is visible).
- Any confirmation for logging a set (it is undone by editing the row).
- Accidental double logs: Log set ignores a second tap within 600 ms.
