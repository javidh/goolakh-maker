# Plan (`#/plan`, `#/plan/<workoutId>`)

Read-only view of `plan/plan.json`. All text here is coach content, rendered as is (plain text, no HTML).

## Plan root

```
 Plan                                         --fs-h1
 <program.name>                               --fs-title --fw-semi
 <program.summary>                            --text-2
 [3 days/week] [12 weeks] [A → B]             chips; rotation shown as "A → B" with workout ids

 PHASES                                       caption
 ┌──────────────────────────────────────────┐ vertical timeline, one card per phase
 │ ● Learn            weeks 1–4   [You're here] │ current: --accent dot 14 + accent chip; past: --success tick; future: --surface-3 dot
 │   <goal>                                  │ --text-2
 │   • <notes[]>                             │ only on the current phase by default;
 │                                           │ other phases expand on tap (chevron), one open at a time
 └──────────────────────────────────────────┘

 WORKOUTS                                     caption
 │ Workout A   ~50 min · 5 exercises       › │ list rows → detail
 │ Workout B   ~50 min · 5 exercises       › │ "Next" chip (accent) on the next one

 HOW YOU PROGRESS                             caption
 <progression.rule>                           card, --fs-body
 If you stall: <progression.deload>           --text-2, label --fw-semi
 Missed a session? <progression.missedSession>
 Rest days: <program.restDays>

 TIPS                                         caption
 │ Breathe                                 ⌄ │ accordion rows 56; tap expands text (--text-2)
```

## Workout detail (`#/plan/<workoutId>`)

Top bar: back, title = workout name, feedback.

```
 Workout B · ~50 min                          --fs-h1 / --text-2
 WARM-UP                                      caption
 Easy bike or brisk walk              5:00    rows 44, --text-2
 EXERCISES
 │ Goblet squat                      3 × 8–12 │ rows 64: name; subtitle "rest 1:30 · start: 8–12 kg dumbbell"
 │ You use: Leg press   [Undo swap]           │ only when a permanent swap exists (workout.md §4)
 COOL-DOWN
 Walk                                 2:00
```
- Tapping an exercise opens the How-to sheet (without swap footer), which plays the clip if one exists.
- Clip thumbnails: if at least one exercise in this workout has a clip, every exercise row gets a 48×48 left slot (12 gap to the text): the poster (static, never plays) or, without a clip, `--surface-2` with `info` 20 `--text-3`, so names stay aligned. No exercise has a clip → no slot. Rules: [exercise-clip.md](exercise-clip.md).
- No Start button here (rejected: starting a non-next workout breaks the rotation logic; the user starts from Today).
