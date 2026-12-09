# Motion brief: Barbell back squat (`barbell-back-squat`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: barbell.

## Camera
- View (manifest): `side`
- Side, 20° toward the front, hip height. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- Empty 45 lb barbell on the upper back; no rack drawn, so the body and lit muscles stay clear. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Start pose (poster frame)
- Standing tall a step back from the rack, bar on the upper back (on the traps, not the neck), hands just outside shoulders, elbows under the bar, feet shoulder-width, toes slightly out, belly braced.

## Path of each moving part
- Hips: down and back until the hip crease is at or just below knee height.
- Knees: out over the toes, no caving.
- Torso: leans forward to about 40° at the bottom, spine neutral.
- Bar: moves straight up and down over mid-foot.
- Rise: chest and hips rise together (no hips-first good morning).
- Feet: flat.

## Tempo (one loop = 4.00 s)
1. 0.45 s: hold at the top
2. 2.00 s: lower
3. 0.25 s: pause at the bottom
4. 1.05 s: rise
5. 0.25 s: hold at the top

## Muscles that glow
- Primary: `quads`, `glutes`
- Secondary: `adductors`, `lower-back`, `abs`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Big breath, brace hard
- Cue: Chest up out of the bottom
- Must NOT show: No safety pins set
- Must NOT show: Hips shooting up first

## Notes
- Safety pins visible just under the bottom bar position.

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
