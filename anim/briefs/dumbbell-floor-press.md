# Motion brief: Dumbbell floor press (`dumbbell-floor-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: dumbbell.

## Camera
- View (manifest): `three-quarter`
- Side, 42° toward the front, 24° above; chest, arms and dumbbells in frame.

## Props
- Floor mat; a dumbbell in each hand.

## Start pose (poster frame)
- Lying on the floor, knees bent and feet flat, dumbbells straight up over the chest, palms toward the feet.

## Path of each moving part
- Dumbbells: lower until the upper arms rest on the floor, elbows ~45° from the body, forearms vertical; pause; press back up to straight arms over the chest.
- Elbows: touch down softly (no slam).
- Wrists: straight, stacked over the elbows at the bottom.
- Hips, back and feet: still.

## Tempo (one loop = 4.20 s)
1. 0.30 s: hold at the top
2. 2.00 s: lower
3. 0.50 s: pause, elbows on the floor
4. 1.10 s: press
5. 0.30 s: settle

## Muscles that glow
- Primary: `chest`
- Secondary: `triceps`, `front-delts`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Pause, elbows on the floor
- Cue: Elbows at 45 degrees
- Must NOT show: Slamming elbows down
- Must NOT show: Wrists bent back

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
