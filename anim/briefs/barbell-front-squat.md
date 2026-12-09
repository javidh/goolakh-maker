# Motion brief: Barbell front squat (`barbell-front-squat`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: barbell.

## Camera
- View (manifest): `side`
- Side, 20° toward the front, hip height. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- Empty 45 lb barbell in the front-rack position; no rack drawn. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Start pose (poster frame)
- Standing tall, bar resting on the front of the shoulders, fingertips under the bar, elbows high and pointing forward, feet shoulder-width.

## Path of each moving part
- Hips: straight down between the heels to just below knee height.
- Torso: stays nearly upright (about 15–20° lean at the bottom).
- Elbows: stay high the whole time so the bar never rolls forward.
- Bar: straight vertical path over mid-foot.
- Knees: travel forward and out over the toes; heels flat.

## Tempo (one loop = 4.00 s)
1. 0.45 s: hold at the top
2. 2.00 s: lower
3. 0.25 s: pause at the bottom
4. 1.05 s: rise
5. 0.25 s: hold at the top

## Muscles that glow
- Primary: `quads`, `glutes`
- Secondary: `upper-back`, `abs`, `adductors`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Elbows high
- Cue: Stay tall
- Must NOT show: Elbows dropping, bar rolls forward
- Must NOT show: Gripping hard so wrists hurt

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
