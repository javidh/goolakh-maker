# Motion brief: Lying leg curl (`lying-leg-curl`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: machine.

## Camera
- View (manifest): `side`
- Pure side, slightly above the bench.

## Props
- Lying leg-curl bench: flat thigh pad, torso pad angled down 12° toward the head; lever pivoting at the knee with the ankle roller; hand grips under the front. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Start pose (poster frame)
- Face down, knees lined up with the pivot, pad just above the heels, hands on the grips, hips on the pad, knees straight but not hyperextended (about 5° of bend).

## Path of each moving part
- Knees: flex from about 5° to about 120° (heels toward the glutes), then extend slowly back to about 5°.
- Roller pad: rotates around the pivot with the lower legs.
- Hips: stay glued to the pad (no lift).

## Tempo (one loop = 3.90 s)
1. 0.30 s: hold, legs long
2. 1.00 s: curl
3. 0.35 s: squeeze, heels toward glutes
4. 2.00 s: lower
5. 0.25 s: settle

## Muscles that glow
- Primary: `hamstrings`
- Secondary: `calves`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Hips glued to the pad
- Cue: Slow on the way down
- Must NOT show: Hips lifting to cheat
- Must NOT show: Dropping the weight

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
