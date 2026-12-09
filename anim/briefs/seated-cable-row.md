# Motion brief: Seated cable row (`seated-cable-row`)

Status: awaiting coach review in `plan/anim-review.md`. Equipment: cable.

## Camera
- View (manifest): `three-quarter`
- Rear three-quarter: about 38° behind the side view, shoulder height, so the upper back, lats and the handle pull all show; seat, foot plates and stack in frame. (Changed 2026-12-08, director round 2: the side view hid the upper back, the primary muscle.)

## Props
- Low-pulley row station: low seat (top 0.42 m), angled foot plates, low pulley, V-handle, weight stack on a tower (2:1, top plates lift).

## Start pose (poster frame)
- Seated tall, feet on the plates with knees slightly bent, arms straight holding the V-handle toward the pulley, shoulder blades slightly forward, torso ~9° forward.

## Path of each moving part
- Handle: travels in a straight line along the cable to the belly, then back.
- Elbows: go back close to the body, past the torso at the squeeze.
- Shoulder blades: from forward (protracted) to squeezed together (retracted); no shrug.
- Torso: from ~9° forward to ~3° back only (sit tall, no rocking).
- Stack: top plates rise as the handle comes in.

## Tempo (one loop = 4.10 s)
1. 0.35 s: hold, arms long
2. 1.10 s: pull
3. 0.40 s: squeeze
4. 2.00 s: return
5. 0.25 s: settle

## Muscles that glow
- Primary: `upper-back`, `lats`
- Secondary: `rear-delts`, `biceps`
- Source: from plan/plan.json (v2)

## Form the clip must show (from the plan)
- Cue: Sit tall, no rocking
- Cue: Squeeze shoulder blades
- Must NOT show: Rocking to move the weight
- Must NOT show: Shrugging instead of pulling

Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction (brow/nose hint) that follows the cue on gaze.
