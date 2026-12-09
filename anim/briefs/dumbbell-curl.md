# Motion brief: Dumbbell curl (`dumbbell-curl`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: dumbbell.

## Camera
- View (manifest): `three-quarter`
- Front three-quarter, elbow height.

## Props
- A dumbbell in each hand.

## Start pose (poster frame)
- Standing tall, dumbbells hanging, palms forward, elbows at the sides.

## Path of each moving part
- Dumbbells: both curl up to the shoulders, then lower slowly to straight arms.
- Elbows: still at the sides.
- Body: still, no back swing.

## Tempo (one loop = 3.90 s)
1. 0.30 s: hold, arms long
2. 1.00 s: curl
3. 0.35 s: squeeze at the top
4. 2.00 s: lower
5. 0.25 s: settle

## Muscles that glow
- Primary: `biceps`
- Secondary: `forearms`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Elbows still
- Cue: Slow down
- Must NOT show: Swinging with your back
- Must NOT show: Half reps

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
