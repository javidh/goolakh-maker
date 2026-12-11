# Motion brief: Bodyweight squat (`bodyweight-squat`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: bodyweight.

## Camera
- View (manifest): `side`
- Side, 20° toward the front, eye level with the hips.

## Props
- None.

## Start pose (poster frame)
- Standing tall, feet shoulder-width (ankles ±0.17 m), toes out ~14°, arms straight forward at shoulder height.

## Path of each moving part
- Hips: back first, then down, until the thighs are level (hip crease at knee height).
- Knees: track over the toes; shins lean forward moderately; heels stay down.
- Torso: leans from ~3° to ~34° at the bottom, spine neutral, chest up.
- Arms: stay straight forward at shoulder height the whole rep (counterbalance).

## Tempo (one loop = 4.00 s)
1. 0.45 s: hold at the top
2. 2.00 s: lower
3. 0.25 s: pause at the bottom
4. 1.05 s: rise
5. 0.25 s: hold at the top

## Muscles that glow
- Primary: `quads`, `glutes`
- Secondary: `adductors`, `abs`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Knees follow toes
- Cue: Whole foot down
- Must NOT show: Heels lifting
- Must NOT show: Knees caving in

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
