# Numbers the UI shows

These are display rules, so the screens agree with each other. The swe owns the code and storage shape; implement these as pure functions in a headless module (testable with the fixture plan) and let screens only render the results. Training rules in words come from `plan.progression`; where the plan's wording and this file disagree, ask the coach and director, do not improvise.

~~All stored weights are **kg**…~~ Superseded by D-008: the plan is in lb and **lb is the default display**. Display rule: lb as logged; kg = lb × 0.45359237 rounded to the nearest 0.25 kg. A value typed in kg must round-trip to the same kg display (store full precision). Storage unit and migrating sets already stored in kg are the swe's call; the display must never show odd conversions like 26.5 lb for a 12 kg dumbbell that was logged in lb.

## Session and set

- A **session** = one started workout: id, workoutId, startedAt, endedAt, per exercise (in done order) the exerciseId actually used (after swaps), the planned exerciseId, status (done / skipped), logged sets, note; plus a workout note.
- A **set** = weight (null for bodyweight without added load), reps (reps type) or seconds (time type), loggedAt.
- A session counts as **completed** when finished via "Finish workout" with ≥ 1 logged set. Discarded sessions are deleted. Sessions finished with 0 sets are not saved.

## Next workout and week

- Next workout = `rotation[completedCount % rotation.length]`, where `completedCount` = number of completed sessions. (Skipping a workout in the rotation is not a feature; the user can just do it.)
- Week = `min(floor(completedCount / daysPerWeek) + 1, weeks)`. Session-based, not calendar-based, so a missed week does not push a beginner into a harder phase. Phase = the phase whose `fromWeek ≤ week ≤ toWeek`.
- Program progress bar = `min(completedCount / (weeks × daysPerWeek), 1)`.

## Streak and this week

- Week boundaries: Monday 00:00 local time.
- A calendar week is **hit** if it has ≥ `min(2, daysPerWeek)` completed sessions.
- Streak = number of consecutive hit weeks ending with last week; the current week adds 1 if it is already hit, and never breaks the streak while it is still running. Display "N-week streak" (N ≥ 1) or "Your streak starts today." (N = 0).
- "This week" dots = `daysPerWeek` dots, filled for completed sessions this calendar week (extra sessions beyond daysPerWeek add filled dots, max 7).

## Suggested weight (per exercise, shown on the exercise card)

Uses the last completed session that contains this exerciseId (status done, ≥ 1 set):
1. No history → no number. Show the `1st` chip and the plan's `start` text ("15–25 lb dumbbell") and prefill weight with 0 (bodyweight/time: no weight row).
2. Every set planned last time was logged and every set reached `reps[1]` (time: `seconds[1]`) → last top weight + `increment` (lb; kg mode shows the converted, rounded value). Delta chip `arrow-up` "+5 lb".
3. Otherwise → same weight as last time's heaviest set. Delta chip `arrow-flat` "same".
4. If the last two sessions with this exercise both fell into case 3 with **no** set reaching `reps[0]` → suggest last weight × 0.9, rounded down to the stepper step (5 lb, barbell 2.5 lb). Delta chip `arrow-down` "−10%". (Follows `progression.deload`.)

Prefill per set: weight = the previous logged set in this session for this exercise if any, else the suggestion. Reps = last time's reps for the same set number if any, else `reps[0]`. Time type: `reps[0]` seconds.

## Volume and PRs

- Volume (session) = Σ weight × reps over reps-type sets with weight > 0. Shown in display units, rounded to whole numbers, thousands separator ("9,520 lb"). Bodyweight and time sets don't count; the summary says so in a footnote only if the session has such sets.
- **Best set** of an exercise in a session (used by Progress and PRs): reps type with weight → the set with the highest weight; ties → most reps. Bodyweight reps → most reps. Time → longest seconds.
- PR types checked at "Finish workout", against all earlier completed sessions:
  - **Heaviest weight**: the session's best weight > every earlier weight for this exercise.
  - **Most reps at a weight**: reps at weight W > every earlier set with weight ≥ W (only if not already a heaviest-weight PR for the same set).
  - Bodyweight: **most reps**. Time: **longest hold**.
  - The first ever session for an exercise is not a PR (nothing to beat). Max one PR line per exercise (the first type that applies, in the order above).
- History edits recompute PR markers for all sessions (PRs are derived, never stored).

## Durations

- Session duration = endedAt − startedAt, shown `h:mm` if ≥ 1 h, else `mm min` ("47 min"). Elapsed clock in workout = `mm:ss`, `h:mm:ss` after an hour.
- Rest timer is timestamp-based (`restEndsAt`), so it is correct after the screen was locked or the app backgrounded.

Visual form of these numbers (D-008): the reason sentences are gone from the screen; each number shows as a delta chip, rep bars, ring or sparkline (components.md). The old sentence stays as the element's `aria-label`, built from the same numbers.
