# Motion brief: Dumbbell shrug (`dumbbell-shrug`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: dumbbell.

## Camera
- View (manifest): `three-quarter`
- Rear three-quarter, 38° from the side toward the back, 12° above; traps and shoulders in frame.

## Props
- A dumbbell in each hand.

## Start pose (poster frame)
- Standing tall, dumbbells at the sides, palms in, arms long.

## Path of each moving part
- Shoulders: rise straight up toward the ears (~6 cm), pause one second, lower slowly; no rolling.
- Arms: stay straight and long, the dumbbells rise only with the shoulders.
- Head and torso: still.

## Tempo (one loop = 4.00 s)
1. 0.30 s: hold, shoulders down
2. 0.80 s: shrug up
3. 1.00 s: pause at the top
4. 1.60 s: lower
5. 0.30 s: settle

## Muscles that glow
- Primary: `traps`
- Secondary: `forearms`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Up, not rolled
- Cue: Arms stay long
- Must NOT show: Rolling your shoulders
- Must NOT show: Bending your elbows

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
