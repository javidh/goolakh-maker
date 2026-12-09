# Motion brief: Barbell deadlift (`barbell-deadlift`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: barbell.

## Camera
- View (manifest): `three-quarter`
- Side, turned 32° toward the front, hip height, so the near plate doesn't hide the legs; bar on the shins and thighs the whole rep. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- Barbell with full-size plates on the floor.

## Start pose (poster frame)
- Set-up at the floor: mid-foot under the bar, shins touching the bar, hands just outside the legs, chest up, back flat, hips above the knees.

## Path of each moving part
- Bar: drags straight up the shins and thighs to lockout, then back down the same vertical line.
- Hips and shoulders: rise together off the floor; hips and knees lock out together at the top.
- Spine: neutral throughout.
- Lowering: hips back first until the bar passes the knees, then knees bend to return the bar to the floor.

## Tempo (one loop = 4.10 s)
1. 0.40 s: set at the floor
2. 1.30 s: pull
3. 0.35 s: stand tall
4. 1.80 s: lower under control
5. 0.25 s: bar on the floor

## Muscles that glow
- Primary: `glutes`, `hamstrings`, `lower-back`
- Secondary: `quads`, `traps`, `lats`, `forearms`, `adductors`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Push the floor away
- Cue: Bar drags up your legs
- Must NOT show: Rounding your back off the floor
- Must NOT show: Jerking the bar up

## Notes
- Starts and ends with the plates on the floor.

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
