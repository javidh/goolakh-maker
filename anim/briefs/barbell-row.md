# Motion brief: Barbell row (`barbell-row`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: barbell.

## Camera
- View (manifest): `three-quarter`
- Front-side three-quarter, 50° around toward the front and 14° above, pulled back with a long lens, so the flat back, the lit lats/upper back and the bar path to the lower ribs are clear and no plate overlaps the head or torso. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Props
- Barbell with 25 lb iron plates (33 cm), a realistic beginner load; the bar stays horizontal. (Changed 2026-12-08 at render, director review; coach re-approved.)

## Start pose (poster frame)
- Hinged to about 45°, back flat, knees soft, arms straight with the bar hanging below the shoulders.

## Path of each moving part
- Bar: pulls to the lower ribs, then lowers until the arms are straight.
- Elbows: drive back, about 45° from the body.
- Torso: stays still at 45° (no standing up).

## Tempo (one loop = 4.10 s)
1. 0.35 s: hold, arms long
2. 1.10 s: pull
3. 0.40 s: squeeze
4. 2.00 s: return
5. 0.25 s: settle

## Muscles that glow
- Primary: `upper-back`, `lats`
- Secondary: `rear-delts`, `biceps`, `lower-back`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Torso still
- Cue: Pull with elbows
- Must NOT show: Standing up more each rep
- Must NOT show: Rounding your back

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
