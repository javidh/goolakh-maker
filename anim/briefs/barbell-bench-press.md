# Motion brief: Barbell bench press (`barbell-bench-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: barbell.

## Camera
- View (manifest): `three-quarter`
- Three-quarter from the foot end, above bench height.

## Props
- Flat bench with head-end uprights (J-hooks) and safety arms toward the feet just below chest height; barbell with plates. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Start pose (poster frame)
- Lying, eyes under the bar, grip a bit wider than shoulders, shoulder blades pinched, feet planted, bar held over the shoulders.

## Path of each moving part
- Bar: lowers to the lower chest, touches lightly, then presses up and slightly back over the shoulders (a gentle J).
- Elbows: about 45–60° from the body.
- Glutes: stay on the bench, feet push into the floor.

## Tempo (one loop = 3.90 s)
1. 0.30 s: hold at the top
2. 2.00 s: lower
3. 0.20 s: touch
4. 1.10 s: press
5. 0.30 s: hold at the top

## Muscles that glow
- Primary: `chest`
- Secondary: `front-delts`, `triceps`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Feet drive into the floor
- Cue: Touch, don't bounce
- Must NOT show: Benching without safeties
- Must NOT show: Butt lifting off the bench

## Notes
- Safety arms visible.

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
