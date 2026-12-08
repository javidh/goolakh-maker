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
- Every exercise has an easier and harder swap (35 exercises, chains such as box squat → goblet squat → back squat → front squat). Use them when a machine is busy, something hurts, or a move is too easy.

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
General evidence-based beginner programming: linear and double progression (Rippetoe's Starting Strength, the GZCLP/"novice linear" family), volume of roughly 10–20 weekly sets per muscle (Schoenfeld et al. dose-response meta-analyses), RIR-based effort (Helms, Zourdos), protein ~1.6 g/kg (~0.7 g/lb) a day (Morton et al. 2018 meta-analysis), and ACSM guidance for novice resistance training (2–3 full-body days, 8–12 reps). Muscle roles follow standard EMG and kinesiology references (e.g. NSCA *Essentials of Strength Training and Conditioning*).

## Contract notes
- Each phase sets its own `rotation` (D-005); `program.rotation` stays as the phase 1 fallback.
- `perSide: true` marks one-arm rows, walking lunges and dead bugs: reps are per arm/leg/side.

## Contract requests
None open.
