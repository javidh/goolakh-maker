# Motion brief: Barbell Romanian deadlift (`barbell-romanian-deadlift`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: barbell.

## Camera
- View (manifest): `three-quarter`
- Side, turned 32° toward the front, hip height, so the near plate doesn't hide the legs; bar on the legs the whole rep. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- Barbell with plates.

## Start pose (poster frame)
- Standing tall, bar at the thighs, hands just outside the thighs, knees slightly bent.

## Path of each moving part
- Hips: back; torso hinges to about 60°, back flat, neck long.
- Bar: touches the legs all the way down to just below the knees / mid-shin and back up.
- Knees: same slight bend throughout.
- Top: stand tall without leaning back.

## Tempo (one loop = 4.00 s)
1. 0.40 s: stand tall
2. 2.00 s: hinge down
3. 0.25 s: pause at the stretch
4. 1.10 s: drive hips forward
5. 0.25 s: stand tall

## Muscles that glow
- Primary: `hamstrings`, `glutes`
- Secondary: `lower-back`, `forearms`, `upper-back`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Bar touches legs
- Cue: Flat back
- Must NOT show: Rounding to touch the floor
- Must NOT show: Leaning back at the top

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
