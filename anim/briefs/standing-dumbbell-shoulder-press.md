# Motion brief: Standing dumbbell shoulder press (`standing-dumbbell-shoulder-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: dumbbell.

## Camera
- View (manifest): `three-quarter`
- Front three-quarter, 48° from the side toward the front, shoulder height.

## Props
- A dumbbell in each hand.

## Start pose (poster frame)
- Standing, feet hip-width, glutes and belly braced, dumbbells at shoulder height, palms forward, wrists over the elbows.

## Path of each moving part
- Dumbbells: press straight up until the arms are straight overhead (biceps by the ears), then lower back to the shoulders.
- Elbows: in the scapular plane (~30° forward of the side) under the wrists.
- Torso: tall, ribs down, no lean back; legs still.

## Tempo (one loop = 4.00 s)
1. 0.35 s: hold at the start
2. 1.10 s: press
3. 0.30 s: hold at lockout, elbows soft
4. 2.00 s: lower
5. 0.25 s: settle

## Muscles that glow
- Primary: `front-delts`
- Secondary: `side-delts`, `triceps`, `abs`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Ribs down
- Cue: Biceps by your ears
- Must NOT show: Leaning back
- Must NOT show: Pressing forward, not up

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
