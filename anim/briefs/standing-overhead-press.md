# Motion brief: Standing barbell overhead press (`standing-overhead-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: barbell.

## Camera
- View (manifest): `side`
- Side, 25° toward the front, head height.

## Props
- Empty 45 lb barbell (no plates, so the body stays visible from this camera). (Changed 2026-12-08 at render, director review; coach re-approved.)

## Start pose (poster frame)
- Standing, feet hip-width, glutes squeezed, bar on the front shoulders, grip just outside the shoulders, forearms vertical.

## Path of each moving part
- Bar: straight vertical path from the shoulders to overhead lockout above mid-foot.
- Head: moves back slightly to let the bar pass, then through once it is past the forehead.
- Torso: tall, no lean back; legs straight, still.
- Lower: same path back to the shoulders.

## Tempo (one loop = 4.00 s)
1. 0.35 s: hold at the start
2. 1.10 s: press
3. 0.30 s: hold at lockout, elbows soft
4. 2.00 s: lower
5. 0.25 s: settle

## Muscles that glow
- Primary: `front-delts`
- Secondary: `side-delts`, `triceps`, `traps`, `abs`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Squeeze glutes, stay tall
- Cue: Bar straight up
- Must NOT show: Leaning far back
- Must NOT show: Pressing out in front

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
