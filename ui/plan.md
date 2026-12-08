# Plan (`#/plan`, `#/plan/<workoutId>`)

Read-only view of `plan/plan.json`. All text here is coach content, rendered as is (plain text, no HTML).

## Plan root

```
 Plan                                         --fs-h1
 <program.name>                               --fs-title --fw-semi
 <program.summary>                            --text-2
 [today] 3/wk  [clock] 12 wk  [A → B]         meta pairs; summary collapsed under a chevron row "About"

 ┌──Learn──┬───Build────┬──Strong──┐         phase bar: one segment per phase, width ∝ weeks, height 32,
 │ ✓       │  ▲ wk 3    │          │           past --success-soft, current --accent-soft + marker at the
 └─────────┴────────────┴──────────┘           current week, future --surface-2; names --fs-caption inside
 <current phase goal>                         --fs-body, one line (coach text); notes under a chevron
                                              tap a segment: shows that phase's goal + notes instead

 ┌ Workout A ──────┐ ┌ Workout B ──────┐      2-column tiles (1 column < 360 wide), r-lg --surface-1:
 │ [map sm]        │ │ [map sm]  [Next]│        workout body map sm, name --fs-title,
 │ [clock]50 [▣]5  │ │ [clock]50 [▣]5  │        meta: minutes, exercise count; tap → detail
 └─────────────────┘ └─────────────────┘

 [arrow-up] How you progress              ⌄  accordion rows 56, collapsed: rule, then
                                                "If you stall" deload, missed session, rest days

 TIPS                                         caption
 │ Breathe                                 ⌄ │ accordion rows 56; tap expands text (--text-2)
```

## Workout detail (`#/plan/<workoutId>`)

Top bar: back, title = workout name, feedback.

```
 Workout B   [clock] 50                       --fs-h1 + meta pair
 [map md]                                     workout body map md
 [clock] Warm-up 7 min                     ⌄  collapsed row; expands to the warm-up items + times
 │ [▣] Goblet squat                3 × 8–12  │ rows 64: 48 tile (poster, else body map xs) + name;
 │     [eq-dumbbell] [clock] 1:30            │   meta row; start load (coach text) only in the How-to sheet
 │ You use: Leg press   [Undo swap]           │ only when a permanent swap exists (workout.md §4)
 [clock] Cool-down 3 min                   ⌄  collapsed row
```
- Tapping an exercise opens the How-to sheet (without swap footer), which plays the clip if one exists.
- Every exercise row has a 48×48 left tile (12 gap): the clip poster (static, never plays) or the body map at 48 high, so names stay aligned. Rules: [exercise-clip.md](exercise-clip.md).
- ~~Vertical phase timeline with goal and notes per card; "WORKOUTS"/"HOW YOU PROGRESS" captioned text blocks; "rest 1:30 · start: …" subtitles~~: replaced by the phase bar, workout tiles, accordions and meta rows (D-008). Coach text is still all reachable, one tap away.
- No Start button here (rejected: starting a non-next workout breaks the rotation logic; the user starts from Today).
