# Workout in progress (`#/workout`)

Context: phone on a bench, sweaty thumb, 60–90 s rest. The default path for one set is **one tap** ("Log set") because the steppers come prefilled. Everything for logging lives in the bottom third (the **dock**); everything to read lives above it.

The in-progress session is saved after **every** change (set logged, edited, skipped, note typed with 500 ms debounce, step changed), so a killed app resumes exactly here.

## Steps

`Warm-up → Exercise 1 … Exercise N → Cooldown → Finish` (→ Done summary). The step strip shows where you are.

## Frame

```
┌─────────────────────────────┐ safe-area top
│ [‹]  Workout B  12:34 [fb][⋯]│ top bar: ‹ = leave (to Today); title = workout name + elapsed (--text-2, tabular)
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
- **Top bar ⋯** → Workout action sheet: "Finish workout" (`check`), "Workout note" (`note`), "Exercise list" (`plan`), "Discard workout" (`trash`, danger).
- **‹ (leave)** → `#/today`, workout stays in progress (resume bar elsewhere, Resume button on Today). No dialog.
- Scroll content bottom padding = dock height + 16, so the last content line is always visible above the dock.
- Screen awake: request a Wake Lock on entering workout mode when the setting is on (default on); re-request on `visibilitychange`; release on leaving workout mode.

## 1. Warm-up step

Content:
```
 WARM-UP · 7 min                         caption --text-2 (Σ seconds, rounded up to min)
 Get warm, then get strong.              --fs-h2
 ┌───────────────────────────────────┐
 │ [ ] Easy bike or brisk walk  5:00 │   checklist rows 56 high, list-row style
 │ [ ] Arm circles             0:30 │   checkbox 28, whole row toggles
 │ [ ] Bodyweight squats       1:00 │   text from plan warmup[].text, time m:ss right
 └───────────────────────────────────┘
 Coming up: Goblet squat, Push-up, Row machine, Plank     --fs-small --text-2
```
- A checked row: tick `--success`, text `--text-2` with no strikethrough.
- No timers per item in v1 (rejected: auto-advancing warm-up timers; beginners do these at their own pace and it adds sound noise).
- Dock: one Primary 64 button "Start lifting" (enabled always, even with unchecked items), plus above it a Ghost 44 "Skip warm-up" only when nothing is checked. Both go to Exercise 1. Warm-up dot = done if ≥ 1 item checked, else skipped.

## 2. Exercise step

### Content (above the dock)

```
 EXERCISE 2 OF 4 · dumbbell               caption --text-2 (equipment)
 Goblet squat                [i How-to]   --fs-h2 --fw-bold; How-to = secondary pill 36 high (44 touch)
 3 × 8–12 reps · rest 1:30                --fs-body --text-2
   with a clip, the header becomes:
 EXERCISE 2 OF 4 · dumbbell     ┌──────┐ thumbnail 72×72 (compact 64), poster only,
 Goblet squat                   │  ▶   │ play badge; tap = How-to sheet. Replaces the
 3 × 8–12 reps · rest 1:30      └──────┘ How-to pill. Adds 0 height (exercise-clip.md)
 ┌ suggestion ──────────────────────────┐ --accent-soft r-md padding 12
 │ Suggested 42.5 kg                    │ --fs-title --fw-semi --accent
 │ You hit 12, 12, 12 last time. Up 2.5 │ --fs-small --text-2 (reason, logic-for-ui.md)
 └──────────────────────────────────────┘
 Set 1   40 kg × 12     [check]          set rows 52 high, tabular
 Set 2   40 kg × 11     [check]          logged: --text, tick --success; tap = edit
 Set 3   42.5 × 8–12    ← now            current: --accent-soft fill, --accent left bar 4
                                           planned: --text-3 "— × 8–12"
 + Add set                                Ghost, only after all planned sets are logged
 Last time: 40 kg × 12, 12, 11 · Mon 1 Dec  --fs-small --text-3
 [note] "Seat on hole 4"                   last note for this exercise, if any, --text-2 italic
 [ Exercise note ]  [ ⋯ ]                  two Secondary pills 44, left-aligned
```

- `⋯` opens the **Exercise action sheet**: "How to do it" (`info`), "Swap for easier: <name>" (`swap`), "Swap for harder: <name>" (`swap`), "Skip this exercise" (`skip`), "Add a set" (`plus`), "Remove last set" (`minus`, only if ≥ 1 logged), "Exercise note" (`note`). Swap rows only appear when the plan gives `easier`/`harder` (non-null).
- The current set row is auto-scrolled into view (`block: nearest`) after each log and on entering the step; a clip thumbnail never changes this (rect rules in [exercise-clip.md](exercise-clip.md)).
- Exercise with a clip: the How-to pill is replaced by the thumbnail (the ⋯ "How to do it" row stays). Without a clip: header exactly as drawn above.
- Time-type exercises show "2 × 20–40 s" and set rows like "Set 1  35 s".
- Bodyweight (equipment `bodyweight`): no suggestion card number; card text "Bodyweight. Aim for 6–10 clean reps." Weight shown in rows only if added weight was used ("BW + 5 kg").
- Dumbbell: weight label "kg per dumbbell" (lb mode "lb per dumbbell"); volume uses the number as logged.

### Dock: logging state

```
┌─────────────────────────────┐  --surface-1, top border 1px --line, radius r-xl top corners
│ WEIGHT · kg per dumbbell    │  caption 18 high
│ [ − ]     42.5 kg     [ + ] │  stepper, --tap-log
│ REPS · target 8–12          │  caption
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
│ REST            Next: set 3 │  caption --text-2; right: "Next: set 3 · 42.5 kg × 8–12" or "Next: Push-up"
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

Bottom sheet, 92% height. From the How-to pill, the ⋯ menu, and exercise names in Plan.
```
 Goblet squat                         [×]   sticky header
 ┌───────────────┐                          clip player, only if the exercise has a clip:
 │  video loop   │                          square min(width, 40vh), autoplay muted loop
 └───────────────┘                          unless reduced motion / blocked (exercise-clip.md)
 Side view · loops 3 s                      --fs-caption --text-3
 quads · glutes · dumbbell                  chips neutral
 HOW TO                                     caption --text-2
 1  Hold a dumbbell at your chest.          numbered list, number in 24 circle --surface-3
 2  Sit down between your heels.            text --fs-body, 12 between items
 3  Stand up.
 THINK ABOUT                                caption
 • Chest up                                 bullets --accent dot
 AVOID                                      caption
 • Heels lifting                            bullets --danger dot
 ── sticky footer ──
 [ Easier: <name> ] [ Harder: <name> ]      two Secondary 52, only those that exist;
                                            hidden when opened outside a workout
```
- All text from plan.json `exercises[]`. ~~No images in v1 (rejected: GIFs/videos: licensing and offline size; the coach writes steps instead).~~ Superseded by D-007 (2026-12-08): our own Godot-rendered clips solve licensing, ≤ 400 KB each and cached on view; text steps stay and never depend on the clip. Player rules: [exercise-clip.md](exercise-clip.md).

## 4. Swap

From the sheet footer or ⋯ menu. Dialog-free, one confirm sheet:
```
 Swap Goblet squat for Leg press?            --fs-title
 Just for today, logged sets stay as they are.   --text-2
 [ ] Use Leg press every time from now       toggle row
 [ Swap ]                                    Primary
 [ Cancel ]                                  Ghost
```
- Swap replaces the exercise from the **current** set on; already logged sets stay under the old exercise (the session keeps both in History). Suggested weight recomputes for the new exercise. Swapping again from the new card offers its own easier/harder.
- "Use every time" stores a swap preference (plannedId → chosenId), shown in Plan under the planned exercise as "You use: Leg press" with a Ghost "Undo swap". No Settings entry.
- Toast: "Swapped to Leg press".

## 5. Skip exercise

From ⋯. No dialog if 0 sets logged: marks skipped, advances, toast "Skipped Plank · Undo" (5 s, Undo restores). With sets logged the label is "Done with this exercise" and it marks it done with the logged sets (no rest timer).

## 6. Notes

- **Exercise note**: sheet with a textarea (17 px, 4 lines visible, autofocus), title "Note for Goblet squat", hint placeholder "Seat height, grip, how it felt…", footer Primary "Save". Saved on the session's exercise entry; the newest note for that exercise shows on the card next time ("[note] Seat on hole 4") and in History.
- **Workout note** (⋯ menu, and on the Done summary): same sheet, title "Workout note", placeholder "How did today go?".

## 7. Exercise list sheet

From the step strip or ⋯. Rows (56): status icon (tick / skip / current dot / empty), name, "2 of 3 sets". Tapping a row jumps there (any order allowed; the strip reflects it). No reordering in v1.

## 8. Cooldown step

Same layout as warm-up with "COOL-DOWN · 3 min", headline "Nice work. Breathe it out.", plan `cooldown[]` checklist. Dock: Primary "Finish workout" (64). Optional, so no skip button needed.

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
