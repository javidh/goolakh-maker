# Motion brief: Seated dumbbell shoulder press (`seated-dumbbell-shoulder-press`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: dumbbell.

## Camera
- View (manifest): `three-quarter`
- Front three-quarter (48° from the side), slightly above shoulder height; dumbbells at the top fully in frame.

## Props
- Adjustable bench, back pad 82° (one notch back); a dumbbell in each hand.

## Start pose (poster frame)
- Seated, back against the pad, feet flat and wide, dumbbells at ear height, palms forward, forearms vertical (wrists over elbows), upper arms ~24° below horizontal in the scapular plane (30° forward of the side).

## Path of each moving part
- Elbows: rise in the scapular plane from 24° below to 80° above horizontal.
- Forearms: stay vertical (wrists stacked over elbows) the whole way.
- Dumbbells: travel straight up to almost-straight arms overhead, ~0.2 m apart at the top (no clanking), then back to ear height.
- Back: stays on the pad, no arch; slight natural shoulder elevation at the top.

## Tempo (one loop = 4.00 s)
1. 0.35 s: hold at the start
2. 1.10 s: press
3. 0.30 s: hold at lockout, elbows soft
4. 2.00 s: lower
5. 0.25 s: settle

## Muscles that glow
- Primary: `front-delts`
- Secondary: `side-delts`, `triceps`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Wrists over elbows
- Cue: Back on the pad
- Must NOT show: Arching your back
- Must NOT show: Cutting the range short

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
