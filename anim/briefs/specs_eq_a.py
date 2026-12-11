# Motion specs, library additions batch A (equipment; plan minor 1, D-011). Exec'd by make.py with its globals
# (ex, SQUAT_T, PRESS_T, PULL_T, CURL_T, HINGE_T). Muscles come from plan/plan.json. Tempos match exercises/<id>.gd.

# ---------------- legs: machines ----------------
ex("leg-extension", "side", "Side, 18° toward the front, slightly above the knees; seat, lever and stack in frame.",
   "Leg-extension machine: seat with a back pad reclined 12°, pivot hub level with the knees, lever with a roller pad on the lower shins, side handles by the hips, weight stack behind the seat.",
   "Seated, back on the pad, knees at the seat's front edge in line with the pivot, knees bent ~90°, roller on the lower shins just above the ankles, hands on the handles.",
   ["Knees: straighten from ~90° to almost straight (about 4° short of locked), then bend back to ~90°.",
    "Lever and roller: swing with the shins about the pivot at the knee; the stack rises as the legs straighten.",
    "Hips and back: stay on the seat and pad; thighs do not lift.",
    "Feet: relaxed, toes up, perpendicular to the shins."],
   [(0.3, "hold, knees bent"), (1.0, "straighten"), (0.6, "pause at the top, squeeze"), (2.0, "lower"), (0.25, "settle")],
   [])

ex("hip-adduction-machine", "front", "Front, 8° toward the right side, 20° above; inner thighs, knees and pads in frame.",
   "Hip adduction/abduction machine: seat with a back pad reclined 14°, two leg arms pivoting under the hips with vertical pads on the inner knees and foot bars, handles by the hips, weight stack behind.",
   "Seated tall against the back pad, hands on the handles, knees bent ~90°, thighs level and open ~34° each side (a comfortable stretch, not the widest setting), pads on the inner knees.",
   ["Thighs: sweep together in the horizontal plane until about 5° from straight ahead (knees nearly touching), then open slowly back to ~34°.",
    "Shins: hang straight down, feet on the foot bars, moving with the knees.",
    "Torso: still against the pad (sit tall); the stack rises and lowers without slamming."],
   [(0.3, "hold, legs open"), (1.1, "squeeze together"), (0.5, "hold together"), (2.0, "open slowly"), (0.25, "settle")],
   [])

ex("hip-abduction-machine", "three-quarter", "Front-side three-quarter, 35° around from the side toward the front, 26° above, so the knees' travel out and the outer hip show.",
   "Hip adduction/abduction machine (as for adduction) with the pads on the outer knees.",
   "Seated tall against the back pad holding the handles, knees bent ~90°, thighs level and close together (~6° each side), pads on the outer knees.",
   ["Thighs: push out in the horizontal plane to ~36° each side, then return slowly to ~6°.",
    "Shins: hang straight down, feet on the foot bars.",
    "Torso: still against the pad, no rocking; the stack rises and lowers without slamming."],
   [(0.3, "hold, knees together"), (1.1, "push the knees out"), (0.5, "hold wide"), (2.0, "return slowly"), (0.25, "settle")],
   ["Visual compromise: the glutes (primary) are mostly hidden by the seat and back pad from any camera; the "
    "glute region shows only a little at the side of the hip. The body map beside the clip carries the muscle."])

ex("leg-press-calf-raise", "side", "Side, 8° from behind, 14° above; feet, platform and lower legs in frame.",
   "The same 45° leg-press machine as the leg press (seat, reclined back pad, sled with platform on rails, weight plate on the far side).",
   "Seated in the leg press, back and hips on the pad, hands on the side handles, legs straight with the knees soft, balls of the feet on the platform's bottom edge, heels back in a full stretch (~16° past flat).",
   ["Ankles: point from the stretch (~16° dorsiflexion) to ~32° plantar flexion, pushing the platform away with the toes, then let the heels come back slowly.",
    "Knees: keep the same soft bend the whole time (they never bend to help, never lock).",
    "Platform: moves a few centimetres up the rails with the ankles only.",
    "Torso and hips: still on the pad."],
   [(0.3, "hold in the stretch"), (1.0, "push with the toes"), (0.6, "pause at the top"), (2.0, "heels back slowly"), (0.25, "settle")],
   ["Safety stops are part of the machine but not drawn (simplified)."])

# ---------------- glutes and hinges ----------------
ex("dumbbell-hip-thrust", "side", "Side, 14° toward the front, 10° above; bench, body and feet in frame.",
   "Flat bench turned across (its long edge under the upper back); one dumbbell across the hip crease.",
   "Bottom: upper back (just under the shoulder blades) on the bench edge, hips low, feet flat about hip-width, a dumbbell across the hip crease held at both ends.",
   ["Hips: drive up until the body is flat from shoulders to knees, rotating about the bench edge, then lower slowly.",
    "Shins: vertical at the top (knees ~90°); feet stay flat.",
    "Spine: neutral, ribs down, no low-back arch at the top; chin tucked (gaze toward the knees).",
    "Dumbbell: stays on the hip crease, hands steady it."],
   [(0.35, "hold at the bottom"), (1.0, "drive up"), (0.6, "squeeze at the top"), (2.0, "lower"), (0.25, "settle")],
   ['Changed 2026-12-10 (coach round 5): chin tucked; the head and upper back roll over the bench edge together so the gaze ends on the knees at the top.'])

ex("kettlebell-swing", "side", "Side, 12° toward the front, hip height.",
   "One kettlebell held with both hands.",
   "Top of the swing: standing tall, glutes tight, arms straight, the bell floating forward at chest height.",
   ["Bell: falls on an arc to between and behind the thighs, high under the groin (hike), then floats back up to chest height.",
    "Hips: hinge back with a flat back as the bell drops (the hinge follows the bell), knees softly bent (~20°), shins near vertical; then snap forward to stand tall.",
    "Arms: straight throughout, they only hold on; the hips move the bell.",
    "Head: neutral, in line with the spine."],
   [(0.35, "top, bell at chest height"), (0.85, "fall and hinge (backswing)"), (0.1, "turn around"), (0.75, "hip snap, bell floats up"), (0.35, "top")],
   ["A ballistic move: one swing per loop (2.4 s), short holds only.",
    "Question for the coach: the plan's steps start from the floor (\"Bell a step ahead, hinge to grab it\"). The clip "
    "shows one swing from the top (the repeated part); the floor set-up is not shown. OK?"])

ex("back-extension", "side", "Side, 12° from behind, 8° above; bench and whole body in frame.",
   "45° back-extension bench: hip pad (top just below the hip crease), foot plate, ankle rollers behind the calves.",
   "Top: body one straight line along the 45° bench (legs and trunk in line), hips on the pad, heels under the rollers, arms crossed on the chest.",
   ["Trunk: bends forward at the hips with a flat back to about 90° from the leg line (head toward the floor), then rises back to the straight line, no arching past it.",
    "Spine and neck: neutral the whole time; gaze down.",
    "Legs: still on the bench."],
   [(0.4, "straight line at the top"), (2.0, "bend at the hips"), (0.25, "pause at the bottom"), (1.1, "squeeze glutes, rise"), (0.25, "hold at the top")],
   ['Changed 2026-12-10 (coach round 5): hinge stops at 82° from the leg line; pelvis, lumbar and thorax share one pitch (bend at the hips only); head held in line with the spine (no curling under).'])

# ---------------- push ----------------
ex("dumbbell-floor-press", "three-quarter", "Side, 42° toward the front, 24° above; chest, arms and dumbbells in frame.",
   "Floor mat; a dumbbell in each hand.",
   "Lying on the floor, knees bent and feet flat, dumbbells straight up over the chest, palms toward the feet.",
   ["Dumbbells: lower until the upper arms rest on the floor, elbows ~45° from the body, forearms vertical; pause; press back up to straight arms over the chest.",
    "Elbows: touch down softly (no slam).",
    "Wrists: straight, stacked over the elbows at the bottom.",
    "Hips, back and feet: still."],
   [(0.3, "hold at the top"), (2.0, "lower"), (0.5, "pause, elbows on the floor"), (1.1, "press"), (0.3, "settle")],
   [])

ex("standing-dumbbell-shoulder-press", "three-quarter", "Front three-quarter, 48° from the side toward the front, shoulder height.",
   "A dumbbell in each hand.",
   "Standing, feet hip-width, glutes and belly braced, dumbbells at shoulder height, palms forward, wrists over the elbows.",
   ["Dumbbells: press straight up until the arms are straight overhead (biceps by the ears), then lower back to the shoulders.",
    "Elbows: in the scapular plane (~30° forward of the side) under the wrists.",
    "Torso: tall, ribs down, no lean back; legs still."],
   PRESS_T, [])

# ---------------- pull ----------------
ex("chest-supported-dumbbell-row", "three-quarter", "Rear three-quarter, 32° from the side toward the back, 22° above; back, elbows and bench in frame.",
   "Adjustable bench at a 30° incline (turned so the pad rises toward the front); a dumbbell in each hand.",
   "Chest and belly on the incline pad, feet on the floor behind straddling the seat, knees soft, dumbbells hanging straight down from the shoulders, palms in.",
   ["Elbows: row back past the ribs, hands ending beside the lower ribs, shoulder blades squeezing together; lower until the arms are straight.",
    "Chest: stays on the pad; no shrug.",
    "Legs and head: still, neck neutral."],
   PULL_T, [])

ex("inverted-row", "side", "Side from the head end, 25° toward the back, 12° above; body, bar and the rack's front uprights in frame.",
   "Empty barbell in the J-hooks of a rack at about hip height (0.95 m); the rack's front uprights only (rear posts left out so they don't cross the body).",
   "Hanging under the bar, hands a bit wider than the shoulders (overhand), arms straight, heels on the floor, body a straight plank from heels to head.",
   ["Body: rises as one straight line, pivoting at the heels, until the chest touches the bar, then lowers until the arms are straight.",
    "Elbows: travel down toward the hips (about 45° from the body).",
    "Hips: never sag or pike; head in line."],
   PULL_T, [])

ex("chin-up", "three-quarter", "Front three-quarter, 42° toward the front, a little below the bar.",
   "Pull-up bar on two posts.",
   "Dead hang from the bar, hands shoulder-width, palms facing you, legs straight and still.",
   ["Shoulders: pull down first (shoulder blades depress), then the chest rises toward the bar until the chin is over it.",
    "Elbows: drive down and slightly in front of the body.",
    "Lower: all the way back to a full hang under control.",
    "Legs: no kicking or swinging."],
   [(0.35, "dead hang"), (1.2, "pull"), (0.3, "chin over the bar"), (2.0, "lower"), (0.25, "dead hang")],
   ["Rig limit: the hand's palm direction follows the arm's bend and can't be set exactly; the grip reads as a "
    "grip on the bar, the underhand (supinated) detail is approximate."])

ex("dumbbell-shrug", "three-quarter", "Rear three-quarter, 38° from the side toward the back, 12° above; traps and shoulders in frame.",
   "A dumbbell in each hand.",
   "Standing tall, dumbbells at the sides, palms in, arms long.",
   ["Shoulders: rise straight up toward the ears (~6 cm), pause one second, lower slowly; no rolling.",
    "Arms: stay straight and long, the dumbbells rise only with the shoulders.",
    "Head and torso: still."],
   [(0.3, "hold, shoulders down"), (0.8, "shrug up"), (1.0, "pause at the top"), (1.6, "lower"), (0.3, "settle")],
   [])

ex("farmer-carry", "side", "Side, 34° toward the front, hip height; the camera follows the hips (the backdrop has no texture, so the walk reads in place).",
   "Two heavy dumbbells, one in each hand.",
   "Mid-stride, standing tall with the shoulders back, dumbbells hanging at the sides, palms in.",
   ["Feet: short, quick steps (about 46 cm), heel to toe; two strides per loop.",
    "Torso: upright and level, no leaning to a side, no rounding.",
    "Arms: long and still, handles crushed; the bells barely swing.",
    "Hips: a small natural bob only."],
   [(2.4, "walk: four short steps, continuous")],
   ["The clip shows the walk only; the pick-up and set-down (flat back) are in the steps, not animated.",
    "Question for the coach: the plan lists dumbbells or kettlebells; the clip uses dumbbells. OK?"])
