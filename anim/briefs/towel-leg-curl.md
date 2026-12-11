# Motion brief: Sliding leg curl (towel) (`towel-leg-curl`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: bodyweight.

## Camera
- View (manifest): `side`
- Pure side, hip height, 10° above.

## Props
- Floor mat under the upper back; a folded towel under the heels on the bare floor (it slides).

## Start pose (poster frame)
- On the back, heels on the towel, legs long, hips lifted so shoulders, hips and heels make a straight line, arms on the floor.

## Path of each moving part
- Heels: pull in toward the glutes (~0.6 m of slide) in ~1.1 s; the towel slides with them.
- Hips: stay up and rise into a full bridge as the knees bend (knees ~90° at the end).
- Out: slide the heels back out slowly (2 s), hips staying up; feet on the heels, toes up.

## Tempo (one loop = 4.00 s)
1. 0.30 s: legs long, hips up
2. 1.10 s: curl the heels in
3. 0.30 s: hold
4. 2.00 s: slide out slowly
5. 0.30 s: legs long

## Muscles that glow
- Primary: `hamstrings`
- Secondary: `glutes`, `calves`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Hips stay high
- Cue: Slow on the way out
- Must NOT show: Hips dropping
- Must NOT show: Rushing the slide out

## Notes
- Shows the full curl; the plan's beginner option (only the slide out) is the same clip without the pull-in.

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
