# Motion brief: Dumbbell bench press (`dumbbell-bench-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: dumbbell.

## Camera
- View (manifest): `three-quarter`
- Three-quarter from the foot end, above bench height.

## Props
- Flat bench; a dumbbell in each hand.

## Start pose (poster frame)
- Lying on the bench, feet planted, shoulder blades pinched, dumbbells pressed up over the chest.

## Path of each moving part
- Dumbbells: lower to the sides of the chest and stop level with the chest (upper arms just below the bench line), no bounce, then press back up over the chest.
- Elbows: about 45° from the body.
- Feet and hips: planted, still.

## Tempo (one loop = 3.90 s)
1. 0.30 s: hold at the top
2. 2.00 s: lower
3. 0.20 s: pause at the bottom
4. 1.10 s: press
5. 0.30 s: hold at the top

## Muscles that glow
- Primary: `chest`
- Secondary: `front-delts`, `triceps`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Shoulder blades pinched
- Cue: Feet planted
- Must NOT show: Dropping dumbbells to the sides
- Must NOT show: Elbows flared straight out

## Notes
- Shows the working rep only, not the get-into/out-of position steps.

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
