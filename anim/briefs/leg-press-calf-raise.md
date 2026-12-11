# Motion brief: Leg press calf raise (`leg-press-calf-raise`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: machine.

## Camera
- View (manifest): `side`
- Side, 8° from behind, 14° above; feet, platform and lower legs in frame.

## Props
- The same 45° leg-press machine as the leg press (seat, reclined back pad, sled with platform on rails, weight plate on the far side).

## Start pose (poster frame)
- Seated in the leg press, back and hips on the pad, hands on the side handles, legs straight with the knees soft, balls of the feet on the platform's bottom edge, heels back in a full stretch (~16° past flat).

## Path of each moving part
- Ankles: point from the stretch (~16° dorsiflexion) to ~32° plantar flexion, pushing the platform away with the toes, then let the heels come back slowly.
- Knees: keep the same soft bend the whole time (they never bend to help, never lock).
- Platform: moves a few centimetres up the rails with the ankles only.
- Torso and hips: still on the pad.

## Tempo (one loop = 4.15 s)
1. 0.30 s: hold in the stretch
2. 1.00 s: push with the toes
3. 0.60 s: pause at the top
4. 2.00 s: heels back slowly
5. 0.25 s: settle

## Muscles that glow
- Primary: `calves`
- Secondary: none
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Knees straight, not locked
- Cue: Full stretch
- Must NOT show: Bending knees to help
- Must NOT show: Feet slipping: go slow

## Notes
- Safety stops are part of the machine but not drawn (simplified).

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
