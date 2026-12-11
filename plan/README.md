# Plan rationale (coach)

`plan.json` is the data the app reads (shape: `contract/PLAN.md`, v2 since D-008). This file explains why it looks the way it does.

## The split
Full body, 3 days a week, rest day between sessions. A beginner grows from practising each lift often; full body hits every muscle about three times a week, and a missed day costs little.

| Phase | Weeks | Rotation | What changes |
|---|---|---|---|
| 1 Learn the moves | 1–4 | 1A, 1B | Machines, dumbbells, cables. 2–3 sets, 10–15 reps, 2–3 reps in reserve. ~45 min. |
| 2 Barbell basics | 5–8 | 2A, 2B | Back squat, bench, overhead press, barbell RDL from the empty 45 lb bar. 6–8 reps on barbell lifts, more sets. ~50 min. |
| 3 Stronger full body | 9–12 | 3A, 3B, 3C | Squat day / deadlift day / volume day. 4 sets on main lifts, deadlift and barbell row added, ~10–15 hard sets per big muscle a week. ~55 min. |

## Why these moves
- Compound first in every workout (squat or hinge, a press, a pull), small muscles last.
- Phase 1 uses movements that are hard to get badly wrong (goblet squat, leg press, machine press, pulldown, dumbbell RDL) so habit and confidence come first.
- Barbell lifts arrive once the patterns exist: goblet squat → back squat, dumbbell RDL → barbell RDL → deadlift, seated dumbbell press → standing press.
- Every exercise has an easier and harder swap where one makes sense (86 exercises since D-011, chains such as box squat → goblet squat → back squat → front squat). Use them when a machine is busy, something hurts, or a move is too easy.

## Units and increments (US gym, lb)
- Barbell: empty 45 lb bar to start. +5 lb per step (a 2.5 lb plate each side) on squat, bench, press, rows and RDL; +10 lb on deadlift.
- Dumbbells: +5 lb (the usual rack step). Lateral raises also go up 5 lb, so the double-progression rep range matters most there.
- Machines: +10 lb (one or two stack pins, stacks run in 5–15 lb steps). Cables: +5 lb. The assisted pull-up "increment" means 10 lb less assistance.
- Deadlift start: 95–135 lb. Under 135 lb the small plates leave the bar too low, so raise them on blocks or use bumper plates to get the bar to mid-shin.

## Muscles (primary / secondary)
These drive the glowing muscles in the clips, so they list only what does the work. Primary = the target movers (e.g. squat: quads, glutes). Secondary = real helpers or stabilisers under load (e.g. squat: adductors, lower back, abs). Presses: chest or front delts primary, triceps secondary. Rows: upper back and lats primary, rear delts and biceps secondary. Pulldowns: lats primary. Hip hinges: hamstrings and glutes primary (the deadlift also lower back), forearms secondary for grip. Muscles that barely contribute are left out, so nothing glows that isn't working.

## Wording
Per D-008 the UI shows visuals instead of paragraphs, so each exercise has at most 4 steps of 8 words or fewer, 2 cues and 2 mistakes.

## Progression
Double progression with reps in reserve (RIR 1–3): stay at a weight until every set hits the top of the range, then add the exercise's increment. Two missed sessions in a row: drop 10%, rounded to 5 lb. Starting loads are deliberately light.

## Sources leaned on
General evidence-based beginner programming: linear and double progression (Rippetoe's Starting Strength, the GZCLP/"novice linear" family), volume of roughly 10–20 weekly sets per muscle (Schoenfeld et al. dose-response meta-analyses), RIR-based effort (Helms, Zourdos), protein ~1.6 g/kg (~0.7 g/lb) a day (Morton et al. 2018 meta-analysis), and ACSM guidance for novice resistance training (2–3 full-body days, 8–12 reps). Bodyweight progressions follow common calisthenics practice (e.g. the incline-to-decline push-up ladder). Muscle roles follow standard EMG and kinesiology references (e.g. NSCA *Essentials of Strength Training and Conditioning*).

## Places: the plan adapts to your equipment (D-011, contract minor 1)
- **Equipment checklist** (`equipmentItems`, 19 items): dumbbells, kettlebells, barbell and plates, squat rack, flat bench, adjustable bench (counts as a flat bench too), pull-up bar, back extension bench, cable station, lat pulldown, seated cable row, leg press, leg curl, leg extension, chest press, shoulder press, assisted pull-up, hip adductor/abductor machine, resistance bands. Named machines instead of "machines" because a gym with a leg press may have no leg curl.
- **Always there, never ticked**: the floor, a wall, a sturdy chair, step or stair, a solid door frame, a towel. Exercises that need only these have `needs: []` and fit every place. No checklist item is "always present": even a flat bench is missing in a hotel room.
- **What each exercise needs** (`needs`): every item listed, e.g. barbell bench press = barbell + bench + rack. An inner list means any one of them: goblet squat and farmer carry work with a dumbbell or a kettlebell. The old single `equipment` field stays as the icon and weight-step category.
- **Swaps** (`alternatives`): ordered best-first. Rule of thumb for the order: same movement with a similar load first (dumbbell bench for barbell bench), then a machine or cable version, then bands, then bodyweight. Every list ends with a bodyweight move, so a "No equipment" place gets a complete plan: squats become split squats, presses become push-ups (incline for phase 1 slots, decline for incline-press slots), pulldowns and rows become door-frame rows, RDLs become single-leg RDLs, leg curls become sliding towel curls, curls become door-frame curls, pushdowns become bodyweight triceps extensions. A substitute keeps the slot's sets and rest; it keeps the slot's reps unless it is timed or per side, then it uses its own defaults.
- Known limit: a bench-press station with built-in uprights isn't its own item; tick "Squat rack" if you have one (it would also allow squats, which a bench station can't).

## Free style (D-011)
- **Groups** (`muscleGroups`): Legs (quads, adductors, calves), Back (lats, upper back, traps, lower back), Chest, Glutes & hamstrings, Shoulders, Arms, Core. Recovery: 72 h for the two leg groups (big muscles, most soreness), 48 h for the upper body, 24 h for core. Weekly targets 6–12 hard sets: the lower end of the 10–20 range, right for a beginner who also does planned sessions.
- **Suggestion**: the group that is recovered and furthest below its weekly target; ties go to the one trained longest ago. Rule in exact steps: `contract/PLAN.md`, "Places and free style". Only groups with an exercise that fits the place are suggested.
- **Exercise order**: what fits your current phase first, compound before isolation, easiest level first. Preselect 2–4 that cover the group's muscles (e.g. Legs: a squat pattern, then a calf raise).
- **Prescription**: each exercise's `defaults` (3 sets; reps, rest and per-side set by the move) and `start` text. Same double progression as the plan; history is shared by exercise.
- **Warm-up and cool-down**: yes, a generic one in `freestyle` (5 min easy cardio or marching, mobility, one light ramp-up set; easy walk and stretches). Skipping the warm-up is the most common way beginners tweak something.

## Bodyweight library
31 of 86 exercises need nothing. Every group has bodyweight moves with easier/harder steps:
- Chest: wall push-up → incline push-up → push-up → decline push-up.
- Shoulders: push-up → pike push-up → feet-up pike push-up; Y raise for rear delts.
- Back: Y raise → door frame row → one-arm door frame row (→ inverted row at a rack); bird dog → superman (→ back extension).
- Arms: door frame curl; bodyweight triceps extension → close-grip push-up.
- Core: dead bug → plank (→ hanging knee raise); dead bug → reverse crunch; side plank.
- Legs: box squat → bodyweight squat → split squat → Bulgarian split squat; split squat → reverse lunge; step-up; lateral lunge; calf raise → single-leg calf raise.
- Glutes & hamstrings: glute bridge → single-leg glute bridge; single-leg RDL; sliding towel leg curl.
Bodyweight too easy at the top of the range: use the harder swap, or slow the lowering to 3 seconds.
Door frame moves: grip the frame, never the door, and start with a small lean.

## Library additions needing clips (51, for the animator)
Bodyweight: `bodyweight-squat`, `reverse-lunge`, `step-up`, `lateral-lunge`, `standing-calf-raise`, `single-leg-calf-raise`, `single-leg-glute-bridge`, `single-leg-romanian-deadlift`, `towel-leg-curl`, `superman`, `wall-push-up`, `push-up`, `decline-push-up`, `pike-push-up`, `elevated-pike-push-up`, `prone-y-raise`, `doorway-row`, `one-arm-doorway-row`, `doorframe-curl`, `bodyweight-triceps-extension`, `close-grip-push-up`, `side-plank`, `reverse-crunch`, `bird-dog`.
Equipment: `leg-extension`, `hip-adduction-machine`, `leg-press-calf-raise`, `dumbbell-hip-thrust`, `kettlebell-swing`, `hip-abduction-machine`, `back-extension`, `dumbbell-floor-press`, `cable-chest-fly`, `standing-dumbbell-shoulder-press`, `cable-lateral-raise`, `band-lateral-raise`, `reverse-dumbbell-fly`, `face-pull`, `band-pull-apart`, `chest-supported-dumbbell-row`, `band-row`, `inverted-row`, `straight-arm-pulldown`, `band-lat-pulldown`, `chin-up`, `dumbbell-shrug`, `farmer-carry`, `hammer-curl`, `band-curl`, `band-triceps-pushdown`, `pallof-press`.

## Contract notes
- Each phase sets its own `rotation` (D-005); `program.rotation` stays as the phase 1 fallback.
- `perSide: true` marks one-arm rows, walking lunges and dead bugs: reps are per arm/leg/side.
- Minor 1 (D-011) adds `equipmentItems`, `muscleGroups`, `freestyle` and per-exercise `needs`, `alternatives`, `start`, `defaults`, `kind`, `level`, `aliases`. Version stays 2 so the deployed app keeps loading the plan.

## Contract requests
- Minor 1 (D-011, proposed): written into `contract/PLAN.md`, `contract/validate.mjs` and `contract/fixtures/plan.places.json` by the coach at the director's request; director to review. The app's mirror validator (`app/js/plan.js`) does not check the new fields yet (swe).
