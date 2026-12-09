# Motion brief: Glute bridge (`glute-bridge`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: bodyweight.

## Camera
- View (manifest): `side`
- Pure side at hip height, about 10° above, close, so the hip rises into a straight line from knee to shoulder and the lit glutes and hamstrings show in profile; feet flat, shins vertical at the top. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- Floor mat.

## Start pose (poster frame)
- Lying on the back, knees bent, feet flat hip-width, arms on the floor, lower back gently pressed down.

## Path of each moving part
- Hips: rise until the body is a straight line from knees to shoulders, 1 s squeeze, then lower slowly.
- Ribs: stay down (no low-back arch at the top).
- Feet: flat, pushing through the heels; shoulders stay on the floor.

## Tempo (one loop = 4.60 s)
1. 0.30 s: rest on the floor
2. 1.00 s: lift
3. 1.00 s: squeeze at the top
4. 2.00 s: lower
5. 0.30 s: rest

## Muscles that glow
- Primary: `glutes`
- Secondary: `hamstrings`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Squeeze glutes at top
- Cue: Ribs down
- Must NOT show: Arching your lower back
- Must NOT show: Pushing through your toes

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
