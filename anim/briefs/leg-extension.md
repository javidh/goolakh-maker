# Motion brief: Leg extension (`leg-extension`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: machine.

## Camera
- View (manifest): `side`
- Side, 18° toward the front, slightly above the knees; seat, lever and stack in frame.

## Props
- Leg-extension machine: seat with a back pad reclined 12°, pivot hub level with the knees, lever with a roller pad on the lower shins, side handles by the hips, weight stack behind the seat.

## Start pose (poster frame)
- Seated, back on the pad, knees at the seat's front edge in line with the pivot, knees bent ~90°, roller on the lower shins just above the ankles, hands on the handles.

## Path of each moving part
- Knees: straighten from ~90° to almost straight (about 4° short of locked), then bend back to ~90°.
- Lever and roller: swing with the shins about the pivot at the knee; the stack rises as the legs straighten.
- Hips and back: stay on the seat and pad; thighs do not lift.
- Feet: relaxed, toes up, perpendicular to the shins.

## Tempo (one loop = 4.15 s)
1. 0.30 s: hold, knees bent
2. 1.00 s: straighten
3. 0.60 s: pause at the top, squeeze
4. 2.00 s: lower
5. 0.25 s: settle

## Muscles that glow
- Primary: `quads`
- Secondary: none
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Squeeze at the top
- Cue: Hold the handles
- Must NOT show: Kicking the weight up
- Must NOT show: Hips lifting off the seat

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
