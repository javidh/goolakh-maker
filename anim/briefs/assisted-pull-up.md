# Motion brief: Assisted pull-up (machine) (`assisted-pull-up`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: machine.

## Camera
- View (manifest): `three-quarter`
- Front three-quarter (50° toward the front), shoulder height, framed on the body, handles and knee platform; legs clear of the stack. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- Assisted pull-up machine: knee platform, high handles, counterweight stack.

## Start pose (poster frame)
- Kneeling on the platform, full hang from the handles a bit wider than shoulders.

## Path of each moving part
- Body: rises until the chin clears the handles, then lowers slowly to a full hang.
- Elbows: down and back; chest up.
- Legs: still on the platform (no kicking); the platform rises with the body.
- Stack: the counterweight moves opposite to the body.

## Tempo (one loop = 4.10 s)
1. 0.35 s: full hang
2. 1.20 s: pull up
3. 0.30 s: chin over
4. 2.00 s: lower
5. 0.25 s: full hang

## Muscles that glow
- Primary: `lats`
- Secondary: `biceps`, `upper-back`, `forearms`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Chest up to the bar
- Cue: Full hang at the bottom
- Must NOT show: Half reps
- Must NOT show: Kicking to get up

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
