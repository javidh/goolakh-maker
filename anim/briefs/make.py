#!/usr/bin/env python3
"""Write anim/briefs/<id>.md for every exercise in plan/plan.json (contract/ANIM.md, D-008).

Usage (repo root): python3 anim/briefs/make.py
Motion specs live here (one entry per id). Muscles come from plan.json primary/secondary (plan v2);
until the plan has them, the brief shows the animator's proposal, marked as such.
Re-run after the plan changes; it overwrites the .md files.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "anim", "briefs")

# Shared conventions printed in every brief.
CONVENTIONS = (
    "Conventions: one rep per clip at 24 fps, loop seamless (the clip starts and ends on the same pose in a hold, "
    "so the first frame = the last frame). Lowering (eccentric) about 2 s, lifting about 1 s. "
    "Background `--bg`, a seamless backdrop (no horizon). Camera framed tight on the body and the moving prop. "
    "Mannequin: one mesh per muscle id; primary muscles glow in the primary highlight colour, secondary in the "
    "dimmer one, all others neutral; colours stay fixed for the whole clip. The head has a face direction "
    "(brow/nose hint) that follows the cue on gaze."
)

# Tempo phases: (seconds, label). Total must be 2–5 s.
SQUAT_T = [(0.45, "hold at the top"), (2.0, "lower"), (0.25, "pause at the bottom"), (1.05, "rise"), (0.25, "hold at the top")]
PRESS_T = [(0.35, "hold at the start"), (1.1, "press"), (0.3, "hold at lockout, elbows soft"), (2.0, "lower"), (0.25, "settle")]
PULL_T = [(0.35, "hold, arms long"), (1.1, "pull"), (0.4, "squeeze"), (2.0, "return"), (0.25, "settle")]
CURL_T = [(0.3, "hold, arms long"), (1.0, "curl"), (0.35, "squeeze at the top"), (2.0, "lower"), (0.25, "settle")]
HINGE_T = [(0.4, "stand tall"), (2.0, "hinge down"), (0.25, "pause at the stretch"), (1.1, "drive hips forward"), (0.25, "stand tall")]

S = {}  # id -> spec


def ex(id_, view, cam, props, start, path, tempo, notes=(), proposed=((), ())):
    S[id_] = dict(view=view, cam=cam, props=props, start=start, path=path, tempo=tempo, notes=list(notes),
                  proposed=proposed)


# ---------------- legs: squat pattern ----------------
ex("bodyweight-box-squat", "side", "Side, 20° toward the front, eye level with the hips; body and bench in frame.",
   "Flat bench (seat top 17 in / 0.43 m) behind the heels.",
   "Standing tall in front of the bench, feet shoulder-width, toes slightly out, arms relaxed at the sides.",
   ["Hips: back first, then down, until the glutes lightly touch the bench (no weight shift onto it), then up the same path.",
    "Knees: track over the toes (out, never in); shins angle forward moderately.",
    "Torso: hinges forward to about 30° at the touch, spine neutral.",
    "Arms: rise straight forward to shoulder height as the hips go down (counterbalance), lower as you stand.",
    "Feet: flat, heels down throughout."],
   SQUAT_T, ["Touch the bench lightly: no drop, no sitting."],
   (["quads", "glutes"], ["adductors", "abs"]))

ex("goblet-squat", "side", "Side, 22° toward the front, slightly above hip height; full body from feet to the dumbbell.",
   "One hex dumbbell held vertically against the chest.",
   "Standing tall, feet a bit wider than shoulders (ankles ±0.21 m), toes out ~22°, dumbbell vertical against the "
   "sternum, palms cupping the top head, elbows down and in front of the ribs.",
   ["Hips: down and slightly back (about 0.47 m down, 0.11 m back) to hip crease below the knee.",
    "Knees: push out over the toes; at the bottom the elbows sit inside the knees.",
    "Torso: leans from ~4° to ~33° at the bottom, spine neutral (pelvis, lower and upper back move together).",
    "Dumbbell: stays against the chest the whole time, path close to vertical over mid-foot.",
    "Feet: whole foot flat, heels never lift."],
   SQUAT_T, [],
   (["quads", "glutes"], ["adductors", "abs", "lower-back"]))

ex("leg-press", "side", "Pure side, slightly above the sled; seat, sled and full legs in frame.",
   "45° leg-press machine: reclined back pad, seat, sled with a foot platform on rails, safety handles.",
   "Back and hips flat on the pad, hands on the side handles, feet shoulder-width in the middle of the platform, "
   "knees soft at the top.",
   ["Platform/sled: travels down the 45° rails toward the chest, then back up; the feet ride on it.",
    "Knees: bend to about 90°, tracking over the toes, then extend to almost straight (never snapped).",
    "Hips: stay down on the seat; the pelvis does not curl up off the pad at the bottom.",
    "Torso and head: still against the pad."],
   SQUAT_T, ["Platform stops at knees ~90° so the hips stay down."],
   (["quads", "glutes"], ["adductors", "hamstrings"]))

ex("barbell-back-squat", "side", "Side, 20° toward the front, hip height; body, bar and rack upright in frame.",
   "Empty 45 lb barbell on the upper back (the plan starts there; plates hid the body from the side); squat rack uprights with safety pins set just below the bottom position. (Changed 2026-12-08 at render: empty bar instead of plates. coach re-approved.)",
   "Standing tall a step back from the rack, bar on the upper back (on the traps, not the neck), hands just outside "
   "shoulders, elbows under the bar, feet shoulder-width, toes slightly out, belly braced.",
   ["Hips: down and back until the hip crease is at or just below knee height.",
    "Knees: out over the toes, no caving.",
    "Torso: leans forward to about 40° at the bottom, spine neutral.",
    "Bar: moves straight up and down over mid-foot.",
    "Rise: chest and hips rise together (no hips-first good morning).",
    "Feet: flat."],
   SQUAT_T, ["Safety pins visible just under the bottom bar position."],
   (["quads", "glutes"], ["adductors", "lower-back", "abs"]))

ex("barbell-front-squat", "side", "Side, 20° toward the front, hip height.",
   "Empty 45 lb barbell in the front rack; rack uprights with safety pins. (Changed 2026-12-08 at render: empty bar instead of plates. coach re-approved.)",
   "Standing tall, bar resting on the front of the shoulders, fingertips under the bar, elbows high and pointing "
   "forward, feet shoulder-width.",
   ["Hips: straight down between the heels to just below knee height.",
    "Torso: stays nearly upright (about 15–20° lean at the bottom).",
    "Elbows: stay high the whole time so the bar never rolls forward.",
    "Bar: straight vertical path over mid-foot.",
    "Knees: travel forward and out over the toes; heels flat."],
   SQUAT_T, [],
   (["quads", "glutes"], ["abs", "upper-back", "adductors"]))

ex("split-squat", "side", "Pure side, hip height; both feet in frame.",
   "None (bodyweight).",
   "Long split stance, left foot forward flat, right foot back on the ball with heel up, torso tall, hands on hips.",
   ["Back knee: drops straight down to about 2 in (5 cm) above the floor, then back up.",
    "Front knee: bends to ~90°, shin stays fairly vertical; front heel stays down.",
    "Hips: move straight down and up, not forward.",
    "Torso: upright."],
   SQUAT_T, ["Shows one side (left leg forward); reps are per side."],
   (["quads", "glutes"], ["adductors", "hamstrings"]))

ex("dumbbell-walking-lunge", "side", "Side, follows the hips so the body stays centred (the backdrop has no texture, so the walk reads in place).",
   "A dumbbell in each hand at the sides.",
   "Standing tall, dumbbells hanging at the sides, mid-stride with the left foot forward and both knees bent at the bottom of a lunge.",
   ["Two steps per loop (left then right) so the loop closes on the same pose.",
    "Each step: push through the front foot, bring the back leg through into a long step, lower the new back knee to just above the floor.",
    "Torso: tall throughout; arms hang straight with the dumbbells.",
    "Back knee: never touches the floor."],
   [(0.3, "bottom, left forward"), (1.0, "rise and step through"), (1.2, "lower, right forward"), (1.0, "rise and step through"), (1.2, "lower, left forward")],
   ["Loop is two steps (4.7 s); the camera tracks the hips."],
   (["quads", "glutes"], ["adductors", "hamstrings", "forearms"]))

ex("bulgarian-split-squat", "side", "Pure side, hip height; bench and both feet in frame.",
   "Flat bench behind; a dumbbell in each hand.",
   "Standing a big step in front of the bench, facing away, top of the right foot on the bench, left foot flat, "
   "dumbbells at the sides, torso tall.",
   ["Front knee: bends until the front thigh is about level with the floor.",
    "Hips: straight down, then up; most weight on the front foot.",
    "Back leg: knee bends toward the floor, foot stays on the bench.",
    "Torso: tall, slight forward lean allowed (~10°)."],
   SQUAT_T, ["Shows one side (left leg working); reps are per side."],
   (["quads", "glutes"], ["adductors", "hamstrings"]))

ex("glute-bridge", "side", "Pure side, low camera near floor level.",
   "Floor mat.",
   "Lying on the back, knees bent, feet flat hip-width, arms on the floor, lower back gently pressed down.",
   ["Hips: rise until the body is a straight line from knees to shoulders, 1 s squeeze, then lower slowly.",
    "Ribs: stay down (no low-back arch at the top).",
    "Feet: flat, pushing through the heels; shoulders stay on the floor."],
   [(0.3, "rest on the floor"), (1.0, "lift"), (1.0, "squeeze at the top"), (2.0, "lower"), (0.3, "rest")],
   [],
   (["glutes"], ["hamstrings", "lower-back"]))

# ---------------- hinges ----------------
ex("dumbbell-romanian-deadlift", "side", "Pure side, hip height; dumbbells and shins in frame.",
   "A dumbbell in each hand.",
   "Standing tall, dumbbells in front of the thighs, knees softly bent.",
   ["Hips: push back; the torso hinges forward to about 60° from vertical, spine neutral, neck long.",
    "Knees: keep the same soft bend the whole time (no squat).",
    "Dumbbells: slide down the front of the thighs to about mid-shin, staying close to the legs.",
    "Up: drive the hips forward to stand tall, no lean back at the top."],
   HINGE_T, [],
   (["hamstrings", "glutes"], ["lower-back", "forearms", "traps"]))

ex("barbell-romanian-deadlift", "three-quarter", "Side, turned 32° toward the front, hip height. (Changed 2026-12-08 at render: pure side hid the legs behind the near plate. coach re-approved.)",
   "Barbell with plates.",
   "Standing tall, bar at the thighs, hands just outside the thighs, knees slightly bent.",
   ["Hips: back; torso hinges to about 60°, back flat, neck long.",
    "Bar: touches the legs all the way down to just below the knees / mid-shin and back up.",
    "Knees: same slight bend throughout.",
    "Top: stand tall without leaning back."],
   HINGE_T, [],
   (["hamstrings", "glutes"], ["lower-back", "forearms", "traps"]))

ex("barbell-deadlift", "three-quarter", "Side, turned 32° toward the front, hip height; bar and plates on the floor in frame. (Changed 2026-12-08 at render: pure side hid the legs behind the near plate. coach re-approved.)",
   "Barbell with full-size plates on the floor.",
   "Set-up at the floor: mid-foot under the bar, shins touching the bar, hands just outside the legs, chest up, back flat, hips above the knees.",
   ["Bar: drags straight up the shins and thighs to lockout, then back down the same vertical line.",
    "Hips and shoulders: rise together off the floor; hips and knees lock out together at the top.",
    "Spine: neutral throughout.",
    "Lowering: hips back first until the bar passes the knees, then knees bend to return the bar to the floor."],
   [(0.4, "set at the floor"), (1.3, "pull"), (0.35, "stand tall"), (1.8, "lower under control"), (0.25, "bar on the floor")],
   ["Starts and ends with the plates on the floor."],
   (["glutes", "hamstrings", "lower-back"], ["quads", "traps", "forearms", "lats"]))

ex("lying-leg-curl", "side", "Pure side, slightly above the bench.",
   "Lying leg-curl machine: angled bench, ankle roller pad, pivot at the knee, hand grips.",
   "Face down, knees lined up with the pivot, pad just above the heels, hands on the grips, hips on the pad, knees straight but not hyperextended (about 5° of bend).",
   ["Knees: flex from about 5° to about 120° (heels toward the glutes), then extend slowly back to about 5°.",
    "Roller pad: rotates around the pivot with the lower legs.",
    "Hips: stay glued to the pad (no lift)."],
   [(0.3, "hold, legs long"), (1.0, "curl"), (0.35, "squeeze, heels toward glutes"), (2.0, "lower"), (0.25, "settle")], [],
   (["hamstrings"], ["calves"]))

# ---------------- presses ----------------
ex("incline-push-up", "side", "Side, 25° toward the front, shoulder height.",
   "Flat bench (or racked bar) for the hands.",
   "Hands on the bench edge a bit wider than shoulders, arms straight, body a straight line from head to heels, on the toes.",
   ["Chest: lowers to the bench edge and back up.",
    "Elbows: bend at about 45° from the body (not flared).",
    "Body: stays a rigid plank (no hip sag), pivoting at the feet."],
   [(0.3, "hold at the top"), (2.0, "lower"), (0.2, "touch"), (1.0, "push up"), (0.3, "hold at the top")],
   [],
   (["chest", "triceps"], ["front-delts", "abs"]))

ex("machine-chest-press", "three-quarter", "Front three-quarter (45°), chest height, so the machine arms don't hide the body.",
   "Seated chest-press machine: back pad, seat, two handles on lever arms, weight stack.",
   "Seated, back against the pad, feet flat, handles at mid-chest height, hands on the handles with a stretch across the chest.",
   ["Hands/handles: push forward on the lever path until the arms are straight but not locked, then return slowly to the stretch.",
    "Elbows: about 45° from the body.",
    "Shoulders: stay down and back against the pad (no shrug).",
    "Stack: lifts with the push."],
   PRESS_T, [],
   (["chest", "triceps"], ["front-delts"]))

ex("dumbbell-bench-press", "three-quarter", "Three-quarter from the foot end, above bench height.",
   "Flat bench; a dumbbell in each hand.",
   "Lying on the bench, feet planted, shoulder blades pinched, dumbbells pressed up over the chest.",
   ["Dumbbells: lower to the sides of the chest and stop level with the chest (upper arms just below the bench line), no bounce, then press back up over the chest.",
    "Elbows: about 45° from the body.",
    "Feet and hips: planted, still."],
   [(0.3, "hold at the top"), (2.0, "lower"), (0.2, "pause at the bottom"), (1.1, "press"), (0.3, "hold at the top")],
   ["Shows the working rep only, not the get-into/out-of position steps."],
   (["chest", "triceps"], ["front-delts"]))

ex("incline-dumbbell-press", "three-quarter", "Three-quarter from the front-side, above bench height.",
   "Adjustable bench at about 30°; a dumbbell in each hand.",
   "On the 30° bench, shoulder blades back, dumbbells pressed up over the upper chest.",
   ["Dumbbells: lower to the upper chest, then press up and slightly together.",
    "Elbows: about 45° from the body.",
    "Back: stays on the pad, no bounce at the bottom."],
   [(0.3, "hold at the top"), (2.0, "lower"), (0.2, "pause"), (1.1, "press"), (0.3, "hold at the top")],
   [],
   (["chest", "front-delts"], ["triceps"]))

ex("barbell-bench-press", "three-quarter", "Three-quarter from the foot end, above bench height.",
   "Flat bench with uprights, safety arms set just below chest height, barbell with plates.",
   "Lying, eyes under the bar, grip a bit wider than shoulders, shoulder blades pinched, feet planted, bar held over the shoulders.",
   ["Bar: lowers to the lower chest, touches lightly, then presses up and slightly back over the shoulders (a gentle J).",
    "Elbows: about 45–60° from the body.",
    "Glutes: stay on the bench, feet push into the floor."],
   [(0.3, "hold at the top"), (2.0, "lower"), (0.2, "touch"), (1.1, "press"), (0.3, "hold at the top")],
   ["Safety arms visible."],
   (["chest", "triceps"], ["front-delts"]))

ex("machine-shoulder-press", "three-quarter", "Front three-quarter (45°), slightly below head height.",
   "Seated shoulder-press machine: upright back pad, seat, handles on lever arms, stack.",
   "Seated, back flat on the pad, handles at shoulder height.",
   ["Hands/handles: press overhead until the arms are almost straight, lower slowly to shoulder height.",
    "Back: ribs down, stays on the pad.",
    "Stack: lifts with the press."],
   PRESS_T, [],
   (["front-delts", "triceps"], ["side-delts", "traps"]))

ex("seated-dumbbell-shoulder-press", "three-quarter", "Front three-quarter (48° from the side), slightly above shoulder height; dumbbells at the top fully in frame.",
   "Adjustable bench, back pad 82° (one notch back); a dumbbell in each hand.",
   "Seated, back against the pad, feet flat and wide, dumbbells at ear height, palms forward, forearms vertical (wrists over elbows), upper arms ~24° below horizontal in the scapular plane (30° forward of the side).",
   ["Elbows: rise in the scapular plane from 24° below to 80° above horizontal.",
    "Forearms: stay vertical (wrists stacked over elbows) the whole way.",
    "Dumbbells: travel straight up to almost-straight arms overhead, ~0.2 m apart at the top (no clanking), then back to ear height.",
    "Back: stays on the pad, no arch; slight natural shoulder elevation at the top."],
   PRESS_T, [],
   (["front-delts", "triceps"], ["side-delts", "traps", "chest"]))

ex("standing-overhead-press", "side", "Side, 25° toward the front, head height.",
   "Empty 45 lb barbell (plates hid the body from this camera). (Changed 2026-12-08 at render: empty bar instead of plates. coach re-approved.)",
   "Standing, feet hip-width, glutes squeezed, bar on the front shoulders, grip just outside the shoulders, forearms vertical.",
   ["Bar: straight vertical path from the shoulders to overhead lockout above mid-foot.",
    "Head: moves back slightly to let the bar pass, then through once it is past the forehead.",
    "Torso: tall, no lean back; legs straight, still.",
    "Lower: same path back to the shoulders."],
   PRESS_T, [],
   (["front-delts", "triceps"], ["side-delts", "traps", "abs", "glutes"]))

ex("dumbbell-lateral-raise", "front", "Front, slightly off-axis (10°), shoulder height.",
   "A light dumbbell in each hand.",
   "Standing tall, dumbbells at the sides, elbows slightly bent, palms facing in.",
   ["Arms: raise out to the sides, leading with the elbows, to shoulder level; lower slowly.",
    "Elbow bend: fixed, slight.",
    "Shoulders: stay down (no shrug); torso still, no swing."],
   [(0.3, "hold, arms down"), (1.1, "raise"), (0.3, "hold at shoulder level"), (2.0, "lower"), (0.25, "settle")],
   [],
   (["side-delts"], ["front-delts", "traps"]))

# ---------------- pulls ----------------
ex("lat-pulldown", "three-quarter", "Side three-quarter from slightly behind (about 60° from straight behind), shoulder height, so the bar clearly passes in front of the face to the upper chest and the lats stay visible.",
   "Lat-pulldown station: seat, knee pad, high pulley, long bar, stack.",
   "Seated, thighs snug under the knee pad, arms straight up holding the bar a bit wider than shoulders, slight lean back (~10°).",
   ["Bar: pulls down in front of the face to the upper chest, then returns slowly until the arms are straight.",
    "Elbows: drive down and back toward the back pockets.",
    "Torso: keeps the same slight lean; chest up to the bar; no yanking.",
    "Stack: lifts as the bar comes down."],
   PULL_T, [],
   (["lats"], ["biceps", "upper-back", "rear-delts", "forearms"]))

ex("assisted-pull-up", "three-quarter", "Rear three-quarter, chest height of the hanging body.",
   "Assisted pull-up machine: knee platform, high handles, counterweight stack.",
   "Kneeling on the platform, full hang from the handles a bit wider than shoulders.",
   ["Body: rises until the chin clears the handles, then lowers slowly to a full hang.",
    "Elbows: down and back; chest up.",
    "Legs: still on the platform (no kicking); the platform rises with the body.",
    "Stack: the counterweight moves opposite to the body."],
   [(0.35, "full hang"), (1.2, "pull up"), (0.3, "chin over"), (2.0, "lower"), (0.25, "full hang")],
   [],
   (["lats"], ["biceps", "upper-back", "rear-delts", "forearms"]))

ex("pull-up", "three-quarter", "Rear three-quarter, slightly below the bar.",
   "Fixed pull-up bar.",
   "Full hang, hands a bit wider than shoulders, palms away, legs still.",
   ["Shoulders: depress first (pull down from the ears), then the chest pulls toward the bar.",
    "Body: rises until the chin is over the bar, lowers all the way under control.",
    "Legs: still, no kip or swing."],
   [(0.35, "full hang"), (1.2, "pull up"), (0.3, "chin over"), (2.0, "lower"), (0.25, "full hang")],
   [],
   (["lats"], ["biceps", "upper-back", "rear-delts", "forearms", "abs"]))

ex("seated-cable-row", "three-quarter", "Rear three-quarter: about 38° behind the side view, shoulder height, so the upper back, lats and the handle pull all show; seat, foot plates and stack in frame. (Changed 2026-12-08, director round 2: the side view hid the upper back, the primary muscle.)",
   "Low-pulley row station: low seat (top 0.42 m), angled foot plates, low pulley, V-handle, weight stack on a tower (2:1, top plates lift).",
   "Seated tall, feet on the plates with knees slightly bent, arms straight holding the V-handle toward the pulley, shoulder blades slightly forward, torso ~9° forward.",
   ["Handle: travels in a straight line along the cable to the belly, then back.",
    "Elbows: go back close to the body, past the torso at the squeeze.",
    "Shoulder blades: from forward (protracted) to squeezed together (retracted); no shrug.",
    "Torso: from ~9° forward to ~3° back only (sit tall, no rocking).",
    "Stack: top plates rise as the handle comes in."],
   PULL_T, [],
   (["upper-back", "lats"], ["biceps", "rear-delts", "forearms"]))

ex("one-arm-dumbbell-row", "side", "Side from the working arm, 15° toward the head, at bench height.",
   "Flat bench; one dumbbell.",
   "Left knee and left hand on the bench, right foot on the floor, back flat and nearly level, right arm straight holding the dumbbell under the shoulder.",
   ["Dumbbell: pulls up toward the hip, then lowers until the arm is straight.",
    "Elbow: drives back toward the back pocket, close to the body.",
    "Torso: flat and square, no twisting."],
   PULL_T, ["Shows one side (right arm); reps are per side."],
   (["lats", "upper-back"], ["biceps", "rear-delts", "forearms"]))

ex("barbell-row", "three-quarter", "Side, 8° behind the side view and 24° above, so the near plate sits below the torso. (Changed 2026-12-08 at render: pure side hid the torso behind the plate. coach re-approved.)",
   "Barbell with plates.",
   "Hinged to about 45°, back flat, knees soft, arms straight with the bar hanging below the shoulders.",
   ["Bar: pulls to the lower ribs, then lowers until the arms are straight.",
    "Elbows: drive back, about 45° from the body.",
    "Torso: stays still at 45° (no standing up)."],
   PULL_T, [],
   (["upper-back", "lats"], ["biceps", "rear-delts", "lower-back", "hamstrings", "forearms"]))

# ---------------- arms ----------------
ex("cable-curl", "side", "Side, 20° toward the front, elbow height.",
   "Cable station, low pulley, straight bar.",
   "Standing tall facing the low pulley, palms up on the bar, arms straight, elbows at the sides.",
   ["Bar: curls up to the shoulders in an arc, then lowers slowly.",
    "Elbows: stay pinned at the sides (no drifting forward).",
    "Body: still, no swing."],
   CURL_T, [],
   (["biceps"], ["forearms"]))

ex("dumbbell-curl", "three-quarter", "Front three-quarter, elbow height.",
   "A dumbbell in each hand.",
   "Standing tall, dumbbells hanging, palms forward, elbows at the sides.",
   ["Dumbbells: both curl up to the shoulders, then lower slowly to straight arms.",
    "Elbows: still at the sides.",
    "Body: still, no back swing."],
   CURL_T, [],
   (["biceps"], ["forearms"]))

ex("cable-triceps-pushdown", "side", "Side, 20° toward the front, elbow height.",
   "Cable station, high pulley, rope.",
   "Standing close to the stack, slight forward lean, elbows tucked at the sides, rope at chest height.",
   ["Rope: pushes down until the arms are straight (rope ends spread a little at the bottom), then rises slowly to chest height.",
    "Elbows: pinned to the ribs; only the forearms move.",
    "Torso: still."],
   [(0.3, "hold at chest height"), (1.0, "push down"), (0.35, "squeeze"), (2.0, "return"), (0.25, "settle")],
   [],
   (["triceps"], ["forearms"]))

ex("overhead-dumbbell-triceps-extension", "side", "Side, 25° toward the front, head height.",
   "Upright bench; one dumbbell held in both hands.",
   "Seated tall on the upright bench, dumbbell overhead in both hands, upper arms close to the head, elbows pointing forward.",
   ["Dumbbell: lowers behind the head by bending the elbows, then straightens back up.",
    "Upper arms: stay close to the head, still.",
    "Ribs: down, no back arch."],
   [(0.3, "hold overhead"), (2.0, "lower behind the head"), (0.25, "stretch"), (1.0, "extend"), (0.3, "hold overhead")],
   [],
   (["triceps"], ["abs"]))

# ---------------- core ----------------
ex("dead-bug", "three-quarter", "Side, 30° toward the feet, low camera.",
   "Floor mat.",
   "Lying on the back, lower back pressed down, arms straight up, hips and knees at 90° (shins level).",
   ["Right arm: reaches back overhead toward the floor while the left leg straightens out just above the floor; both return.",
    "Lower back: stays on the floor throughout.",
    "Other arm and leg: still."],
   [(0.3, "start"), (2.0, "reach"), (0.3, "hold"), (1.4, "return"), (0.3, "start")],
   ["Shows one side (right arm, left leg); reps are per side."],
   (["abs"], ["obliques"]))

ex("plank", "side", "Side, 20° toward the head, low camera.",
   "Floor mat.",
   "Forearm plank: elbows under the shoulders, body a straight line from head to heels, glutes squeezed.",
   ["Body: holds still; a gentle breathing motion in the ribs only (about 3 mm).",
    "Hips: level with the shoulders and heels throughout (no sag, no pike)."],
   [(1.5, "hold, breathe in"), (1.5, "hold, breathe out")],
   ["An isometric hold: the loop is one slow breath (3 s)."],
   (["abs"], ["obliques", "glutes", "front-delts"]))

ex("hanging-knee-raise", "three-quarter", "Pure side, waist height of the hanging body.",
   "Pull-up bar (hanging).",
   "Dead hang from the bar, body still, legs straight down, belly braced.",
   ["Knees: rise toward the chest past hip height.",
    "Pelvis: curls up (posterior tilt) at the top, not just the thighs lifting.",
    "Body: no swing; lowers slowly."],
   [(0.35, "hang"), (1.2, "raise and curl"), (0.3, "hold at the top"), (2.0, "lower"), (0.25, "hang")],
   [],
   (["abs"], ["obliques", "forearms", "lats"]))

# ---- changes made at render time (director round 1, 2026-12-08); each needs coach re-approval
RR = " (Changed 2026-12-08 at render, director review; coach re-approved.)"
PENDING = " (Changed again 2026-12-08, director round 2. Needs coach re-approval.)"
CHANGED = {
    "barbell-back-squat": {"cam": "Side, 20° toward the front, hip height.",
                           "props": "Empty 45 lb barbell on the upper back; no rack drawn, so the body and lit muscles stay clear."},
    "barbell-front-squat": {"cam": "Side, 20° toward the front, hip height.",
                            "props": "Empty 45 lb barbell in the front-rack position; no rack drawn."},
    "leg-press": {"cam": "Side, raised to 34° above, so the quads and glutes show.",
                  "props": "45° leg-press machine; hands on the handles beside the seat, behind the thighs; weight plate on the far side only."},
    "barbell-row": {"cam": "Front-side three-quarter, 50° around toward the front and 14° above, pulled back with a long lens, so the flat back, the lit lats/upper back and the bar path to the lower ribs are clear and no plate overlaps the head or torso.",
                    "props": "Barbell with 25 lb iron plates (33 cm), a realistic beginner load; the bar stays horizontal."},
    "assisted-pull-up": {"cam": "Front three-quarter (50° toward the front), shoulder height, framed on the body, handles and knee platform; legs clear of the stack."},
    "cable-triceps-pushdown": {"cam": "Pure side, elbow height, so the cable runs clear of the head."},
    "glute-bridge": {"cam": "Pure side at hip height, about 10° above, close, so the hip rises into a straight line from knee to shoulder and the lit glutes and hamstrings show in profile; feet flat, shins vertical at the top."},
    "barbell-deadlift": {"cam": "Side, turned 32° toward the front, hip height, so the near plate doesn't hide the legs; bar on the shins and thighs the whole rep."},
    "barbell-romanian-deadlift": {"cam": "Side, turned 32° toward the front, hip height, so the near plate doesn't hide the legs; bar on the legs the whole rep."},
    "hanging-knee-raise": {"cam": "Three-quarter, 38° toward the front, waist height of the hanging body.",
                           "props": "Full pull-up bar on two posts, body centred under it."},
    "lying-leg-curl": {"props": "Lying leg-curl bench: flat thigh pad, torso pad angled down 12° toward the head; lever pivoting at the knee with the ankle roller; hand grips under the front."},
    "barbell-bench-press": {"props": "Flat bench with head-end uprights (J-hooks) and safety arms toward the feet just below chest height; barbell with plates."},
    "standing-overhead-press": {"props": "Empty 45 lb barbell (no plates, so the body stays visible from this camera)."},
}
for _id, ch in CHANGED.items():
    for k, v in ch.items():
        S[_id][k] = v + RR


# ---- library additions (plan minor 1, D-011): one spec file per batch, same ex() helper; new until the coach
# approves them in plan/anim-review.md
_before = set(S)
for _f in sorted(os.listdir(OUT)):
    if _f.startswith("specs_") and _f.endswith(".py"):
        exec(open(os.path.join(OUT, _f)).read())
NEW = set(S) - _before


def fmt_list(xs):
    return ", ".join(f"`{x}`" for x in xs) if xs else "none"


def approved(id_):
    try:
        return f"{id_}: approved" in open(os.path.join(ROOT, "plan", "anim-review.md")).read().splitlines()
    except OSError:
        return False


def main():
    plan = json.load(open(os.path.join(ROOT, "plan", "plan.json")))
    exs = {e["id"]: e for e in plan["exercises"]}
    missing = [i for i in exs if i not in S]
    extra = [i for i in S if i not in exs]
    if missing or extra:
        sys.exit(f"briefs out of sync with plan: missing {missing}, not in plan {extra}")
    for id_, e in exs.items():
        s = S[id_]
        secs = sum(t for t, _ in s["tempo"])
        assert 2 <= secs <= 5, (id_, secs)
        if "primary" in e:
            prim, sec, src = e["primary"], e.get("secondary", []), "from plan/plan.json (v2)"
        else:
            prim, sec = s["proposed"]
            src = "**animator's proposal: replace with plan v2 `primary`/`secondary` when the coach lands them**"
        lines = [
            f"# Motion brief: {e['name']} (`{id_}`)",
            "",
            (f"Status: new brief (2026-12-09). Needs coach review in `plan/anim-review.md`. Equipment: {e['equipment']}."
             if id_ in NEW and not approved(id_) else
             f"Status: awaiting coach review in `plan/anim-review.md`. Equipment: {e['equipment']}."),
            "",
            "## Camera",
            f"- View (manifest): `{s['view']}`",
            f"- {s['cam']}",
            "",
            "## Props",
            f"- {s['props']}",
            "",
            "## Start pose (poster frame)",
            f"- {s['start']}",
            "",
            "## Path of each moving part",
            *[f"- {p}" for p in s["path"]],
            "",
            f"## Tempo (one loop = {secs:.2f} s)",
            *[f"{n}. {t:.2f} s: {lbl}" for n, (t, lbl) in enumerate(s["tempo"], 1)],
            "",
            "## Muscles that glow",
            f"- Primary: {fmt_list(prim)}",
            f"- Secondary: {fmt_list(sec)}",
            f"- Source: {src}",
            "",
            "## Form the clip must show (from the plan)",
            *[f"- Cue: {c}" for c in e.get("cues", [])],
            *[f"- Must NOT show: {m}" for m in e.get("mistakes", [])],
            *([""] + ["## Notes"] + [f"- {n}" for n in s["notes"]] if s["notes"] else []),
            "",
            CONVENTIONS,
            "",
        ]
        open(os.path.join(OUT, f"{id_}.md"), "w").write("\n".join(lines))
    print(f"wrote {len(exs)} briefs to anim/briefs/")


if __name__ == "__main__":
    main()
