# Plan rationale (coach)

`plan.json` is the data the app reads (shape: `contract/PLAN.md`). This file explains why it looks the way it does.

## The split
Full body, 3 days a week, rest day between sessions. A beginner grows from practising each lift often; full body hits every muscle about three times a week, and a missed day costs little.

| Phase | Weeks | Rotation | What changes |
|---|---|---|---|
| 1 Learn the moves | 1–4 | 1A, 1B | Machines, dumbbells, cables. 2–3 sets, 10–15 reps, 2–3 reps in reserve. ~45 min. |
| 2 Barbell basics | 5–8 | 2A, 2B | Back squat, bench, overhead press, barbell RDL from the empty bar. 6–8 reps on barbell lifts, more sets. ~50 min. |
| 3 Stronger full body | 9–12 | 3A, 3B, 3C | Squat day / deadlift day / volume day. 4 sets on main lifts, deadlift and barbell row added, ~10–15 hard sets per big muscle a week. ~55 min. |

## Why these moves
- Compound first in every workout (squat or hinge, a press, a pull), small muscles last.
- Phase 1 uses movements that are hard to get badly wrong (goblet squat, leg press, machine press, pulldown, dumbbell RDL) so habit and confidence come first.
- Barbell lifts arrive once the patterns exist: goblet squat → back squat, dumbbell RDL → barbell RDL → deadlift, seated dumbbell press → standing press.
- Every exercise has an easier and harder swap (35 exercises, chains such as box squat → goblet squat → back squat → front squat). Use them when a machine is busy, something hurts, or a move is too easy.

## Progression
Double progression with reps in reserve (RIR 1–3): stay at a weight until every set hits the top of the range, then add the exercise's increment (barbell 2.5 kg, deadlift 5 kg, dumbbells 2 kg, machines 5 kg, cables 2.5 kg). Two missed sessions in a row → drop 10%. Starting loads are deliberately light: empty 20 kg bar, lightest machine plate for 12 clean reps.

## Sources leaned on
General evidence-based beginner programming: linear and double progression (Rippetoe's Starting Strength, the GZCLP/"novice linear" family), volume of roughly 10–20 weekly sets per muscle (Schoenfeld et al. dose-response meta-analyses), RIR-based effort (Helms, Zourdos), protein ~1.6 g/kg/day (Morton et al. 2018 meta-analysis), and ACSM guidance for novice resistance training (2–3 full-body days, 8–12 reps).

## Contract notes
- Each phase sets its own `rotation` (D-005); `program.rotation` stays as the phase 1 fallback.
- `perSide: true` marks one-arm rows, walking lunges and dead bugs: reps are per arm/leg/side.

## Contract requests
None open.
