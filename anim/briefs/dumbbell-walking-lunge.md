# Motion brief: Dumbbell walking lunge (`dumbbell-walking-lunge`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: dumbbell.

## Camera
- View (manifest): `side`
- Side, follows the hips so the body stays centred (the backdrop has no texture, so the walk reads in place).

## Props
- A dumbbell in each hand at the sides.

## Start pose (poster frame)
- Standing tall, dumbbells hanging at the sides, mid-stride with the left foot forward and both knees bent at the bottom of a lunge.

## Path of each moving part
- Two steps per loop (left then right) so the loop closes on the same pose.
- Each step: push through the front foot, bring the back leg through into a long step, lower the new back knee to just above the floor.
- Torso: tall throughout; arms hang straight with the dumbbells.
- Back knee: never touches the floor.

## Tempo (one loop = 4.70 s)
1. 0.30 s: bottom, left forward
2. 1.00 s: rise and step through
3. 1.20 s: lower, right forward
4. 1.00 s: rise and step through
5. 1.20 s: lower, left forward

## Muscles that glow
- Primary: `quads`, `glutes`
- Secondary: `adductors`, `hamstrings`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Long steps
- Cue: Tall torso
- Must NOT show: Short, choppy steps
- Must NOT show: Knee slamming the floor

## Notes
- Loop is two steps (4.7 s); the camera tracks the hips.

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
