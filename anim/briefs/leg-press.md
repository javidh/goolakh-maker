# Motion brief: Leg press (`leg-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: machine.

## Camera
- View (manifest): `side`
- Side, raised to 34° above, so the quads and glutes show. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- 45° leg-press machine; hands on the handles beside the seat, behind the thighs; weight plate on the far side only. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Start pose (poster frame)
- Back and hips flat on the pad, hands on the side handles, feet shoulder-width in the middle of the platform, knees soft at the top.

## Path of each moving part
- Platform/sled: travels down the 45° rails toward the chest, then back up; the feet ride on it.
- Knees: bend to about 90°, tracking over the toes, then extend to almost straight (never snapped).
- Hips: stay down on the seat; the pelvis does not curl up off the pad at the bottom.
- Torso and head: still against the pad.

## Tempo (one loop = 4.00 s)
1. 0.45 s: hold at the top
2. 2.00 s: lower
3. 0.25 s: pause at the bottom
4. 1.05 s: rise
5. 0.25 s: hold at the top

## Muscles that glow
- Primary: `quads`, `glutes`
- Secondary: `adductors`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Hips stay on the seat
- Cue: Push through whole foot
- Must NOT show: Hips curling off the seat
- Must NOT show: Snapping knees straight

## Notes
- Platform stops at knees ~90° so the hips stay down.

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
