# Motion brief: Machine chest press (`machine-chest-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: machine.

## Camera
- View (manifest): `three-quarter`
- Front three-quarter (45°), chest height, so the machine arms don't hide the body.

## Props
- Seated chest-press machine: back pad, seat, two handles on lever arms, weight stack.

## Start pose (poster frame)
- Seated, back against the pad, feet flat, handles at mid-chest height, hands on the handles with a stretch across the chest.

## Path of each moving part
- Hands/handles: push forward on the lever path until the arms are straight but not locked, then return slowly to the stretch.
- Elbows: about 45° from the body.
- Shoulders: stay down and back against the pad (no shrug).
- Stack: lifts with the push.

## Tempo (one loop = 4.00 s)
1. 0.35 s: hold at the start
2. 1.10 s: press
3. 0.30 s: hold at lockout, elbows soft
4. 2.00 s: lower
5. 0.25 s: settle

## Muscles that glow
- Primary: `chest`
- Secondary: `front-delts`, `triceps`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Shoulders down and back
- Cue: Control the return
- Must NOT show: Seat at the wrong height
- Must NOT show: Shrugging toward your ears

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
