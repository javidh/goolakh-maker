# Motion specs, library additions: the 24 bodyweight moves (plan minor 1, D-011; the "No equipment" place).
# Exec'd by make.py: uses its ex() and tempo constants. Muscles come from plan/plan.json.
# Props for these come from anim/props/home.gd (wall, door frame, door edge, step, box, counter, rail, towel).

PUSH_T = [(0.3, "hold, arms long"), (2.0, "lower"), (0.2, "pause at the bottom"), (1.0, "push up"), (0.3, "hold")]
LIFT_HOLD_T = [(0.3, "rest"), (1.0, "lift"), (2.0, "hold 2 s"), (1.3, "lower"), (0.3, "rest")]

# ---------------- legs ----------------
ex("bodyweight-squat", "side", "Side, 20° toward the front, eye level with the hips.",
   "None.",
   "Standing tall, feet shoulder-width (ankles ±0.17 m), toes out ~14°, arms straight forward at shoulder height.",
   ["Hips: back first, then down, until the thighs are level (hip crease at knee height).",
    "Knees: track over the toes; shins lean forward moderately; heels stay down.",
    "Torso: leans from ~3° to ~34° at the bottom, spine neutral, chest up.",
    "Arms: stay straight forward at shoulder height the whole rep (counterbalance)."],
   SQUAT_T, [])

ex("reverse-lunge", "side", "Pure side, hip height; both feet in frame.",
   "None.",
   "Standing tall, feet hip-width, hands on the hips.",
   ["Right foot: lifts and steps straight back about 0.9 m (feet stay hip-width apart, not in one line), lands on its ball, heel up.",
    "Back knee: drops toward the floor to just above it; front knee bends to ~90°, front heel stays down, front shin near vertical.",
    "Hips: travel back and straight down; torso tall (lean under 5°).",
    "Return: push through the front foot and step the right foot back beside the left."],
   [(0.4, "stand"), (2.0, "step back and lower"), (0.25, "pause"), (1.2, "push back to standing"), (0.3, "stand")],
   ["Shows one side (right leg steps back); reps are per side."])

ex("step-up", "side", "Side, 18° toward the front, hip height; box and both feet in frame.",
   "A box (or stair) 0.40 m high, knee height or a little lower.",
   "Standing in front of the box, whole left foot on top, right foot on the floor behind, slight forward lean.",
   ["Hips: rise up and forward over the left foot until standing tall on the box (~1.2 s).",
    "Left leg: does the work: knee straightens from ~90° to straight; the left foot stays flat on the box.",
    "Right foot: rises onto its toes and is carried up (no push off the floor), landing lightly beside the left foot.",
    "Down: the right foot steps back down slowly (2 s) while the left leg stays on the box; chest tall throughout."],
   [(0.35, "start, left foot on the box"), (1.2, "step up"), (0.35, "stand tall on the box"), (2.0, "step down slowly"), (0.3, "settle")],
   ["Shows one side (left leg working); reps are per side.",
    "Question for the coach: the trailing (right) foot lands on the box beside the working foot at the top. Should it hover instead?"])

ex("lateral-lunge", "front", "Front three-quarter (62° toward the front), hip height; both feet at full width in frame.",
   "None.",
   "Standing tall, feet together, hands clasped in front of the chest.",
   ["Left foot: steps wide to the left (~0.8 m), toes slightly out, lands flat.",
    "Hips: sit back and over the left leg (pelvis shifts ~0.55 m left, ~0.16 m back, down to ~0.66 m); torso leans ~36°, back flat.",
    "Left knee: bends over the toes (never caving in); right leg stays long and straight.",
    "Both feet: flat throughout; push off the left foot to return to feet together."],
   [(0.4, "stand"), (2.0, "step out and sit back"), (0.25, "pause"), (1.2, "push back"), (0.3, "stand")],
   ["Shows one side (left); reps are per side.",
    "Question for the coach: hands clasped at the chest for balance. Fine, or arms forward like the squat?"])

ex("standing-calf-raise", "side", "Side, 12° toward the front, low (ankle detail); step, feet and whole body in frame.",
   "A stair step 0.18 m high; a hand rail on a post beside it.",
   "Balls of both feet on the step's back edge, heels dropped below it (full stretch), legs straight, left hand on the rail, right hand on the hip.",
   ["Ankles: rise from ~22° below level to ~34° above (as high as possible), pause, then lower slowly back below the step.",
    "Body: rises straight up and down over the balls of the feet; knees straight, not bent to help.",
    "Hand: rests on the rail for balance only."],
   [(0.3, "stretch at the bottom"), (1.0, "rise"), (0.8, "pause at the top"), (2.0, "lower"), (0.3, "stretch")],
   ["The clip starts at the bottom stretch (heels down)."])

ex("single-leg-calf-raise", "side", "Side, 12° toward the front, low; step, feet and whole body in frame.",
   "A stair step 0.18 m high; a hand rail on a post beside it.",
   "Ball of the left foot on the step's back edge, heel dropped below it; right foot hooked behind the left ankle; left hand on the rail.",
   ["Left ankle: rises from ~22° below level to ~34° above, pause, lower slowly below the step.",
    "Body: straight up and down over the ball of the foot; left knee straight.",
    "Hand: balance only, no pulling up."],
   [(0.3, "stretch at the bottom"), (1.0, "rise"), (0.8, "pause at the top"), (2.0, "lower"), (0.3, "stretch")],
   ["Shows one side (left foot working); reps are per side."])

# ---------------- glutes and hamstrings ----------------
ex("single-leg-glute-bridge", "side", "Pure side at hip height, 10° above, close (same as glute-bridge).",
   "Floor mat.",
   "On the back, right foot flat under the right knee, left knee held toward the chest (thigh ~30° past vertical, shin about level), arms on the floor.",
   ["Hips: rise (pivoting at the upper back) until right knee, hip and shoulder are in a line, 1 s squeeze, lower slowly.",
    "Hips: stay level (no tipping toward the free leg); push through the right heel, not the toes.",
    "Left leg: rides along with the pelvis, knee toward the chest."],
   [(0.3, "rest on the floor"), (1.0, "lift"), (1.0, "squeeze at the top"), (2.0, "lower"), (0.3, "rest")],
   ["Shows one side (right foot down); reps are per side."])

ex("single-leg-romanian-deadlift", "side", "Side, 10° toward the front, hip height.",
   "None.",
   "Standing tall on the left leg, knee soft, right toes just off the floor beside it, arms hanging.",
   ["Trunk: hinges at the hip to ~74° (near level) with a flat back; the hips move ~0.17 m back to keep balance over the foot.",
    "Right leg: straight, swings back in line with the trunk (a few degrees lower); toes point at the floor, hips square.",
    "Left knee: stays softly bent, the same bend all rep.",
    "Arms: hang straight down from the shoulders.",
    "Up: drive the hips forward and stand tall, squeezing the left glute."],
   HINGE_T,
   ["Shows one side (standing on the left leg); reps are per side.",
    "Question for the coach: the plan's start text says touch a wall for balance; the clip shows the free-standing version (no wall)."])

ex("towel-leg-curl", "side", "Pure side, hip height, 10° above.",
   "Floor mat under the upper back; a folded towel under the heels on the bare floor (it slides).",
   "On the back, heels on the towel, legs long, hips lifted so shoulders, hips and heels make a straight line, arms on the floor.",
   ["Heels: pull in toward the glutes (~0.6 m of slide) in ~1.1 s; the towel slides with them.",
    "Hips: stay up and rise into a full bridge as the knees bend (knees ~90° at the end).",
    "Out: slide the heels back out slowly (2 s), hips staying up; feet on the heels, toes up."],
   [(0.3, "legs long, hips up"), (1.1, "curl the heels in"), (0.3, "hold"), (2.0, "slide out slowly"), (0.3, "legs long")],
   ["Shows the full curl; the plan's beginner option (only the slide out) is the same clip without the pull-in."])

ex("superman", "side", "Side, 18° toward the head, 14° above.",
   "Floor mat.",
   "Lying face down, arms long overhead, legs long, forehead toward the mat.",
   ["Arms, chest and legs: lift together a little (chest ~11°, arms ~15°, legs ~9° off the floor); the belly stays down.",
    "Head: stays in line, eyes on the floor (no cranking the neck).",
    "Hold 2 s, lower under control."],
   LIFT_HOLD_T, [])

# ---------------- chest and shoulders ----------------
ex("wall-push-up", "side", "Side (4° behind pure side), chest height; wall edge-on beside the body.",
   "A wall.",
   "Hands flat on the wall at shoulder height, a bit wider than the shoulders, feet ~0.9 m back and flat, body one straight line leaning in.",
   ["Body: pivots at the ankles as one straight line, lowering the chest toward the wall until the face is just short of it.",
    "Elbows: bend to ~45° from the body (not flared, not pinned).",
    "Head: in line, not poking forward; push back to straight arms."],
   PUSH_T, [])

ex("push-up", "side", "Side, 25° toward the front, low (same as incline-push-up).",
   "Floor mat.",
   "Push-up position: hands under the shoulders a bit wider, arms straight, body straight on the toes, glutes squeezed.",
   ["Body: lowers as one straight line (pivoting at the toes) until the chest is a fist off the floor; hips never sag.",
    "Elbows: ~45° from the body.",
    "Push the floor away back to straight arms."],
   PUSH_T, [])

ex("close-grip-push-up", "side", "Side, 30° toward the front, low.",
   "Floor mat.",
   "Push-up position with the hands right under the shoulders, close together; body straight on the toes.",
   ["Body: lowers as one straight line until the chest is just off the floor.",
    "Elbows: travel straight back, brushing the ribs (not out).",
    "Push back up; glutes squeezed, no sag."],
   PUSH_T, [])

ex("decline-push-up", "side", "Side, 25° toward the front, low.",
   "Flat bench (0.43 m) under the toes (a sturdy chair works the same); floor mat under the hands.",
   "Feet on the bench, hands on the floor under the shoulders, body straight from heels to head, sloping down to the head.",
   ["Body: lowers as one straight line until the chest is near the floor; the head does not drop first.",
    "Elbows: ~45° from the body.",
    "Head: neutral, eyes on the floor; push back up."],
   PUSH_T, ['Changed 2026-12-10 (coach round 5): heels, hips and shoulders stay in one straight line; the chest leads down to a fist (~0.10 m) above the floor while the face stays clear of it; head neutral, eyes just ahead of the hands.'])

ex("pike-push-up", "side", "Side, 20° toward the front, low.",
   "Floor mat.",
   "Inverted V: hands on the floor a bit wider than the shoulders, feet walked in on the toes, hips high, legs straight, arms straight.",
   ["Head: lowers toward the floor to just in front of the hands (the trunk tips from ~130° to ~158° upside down).",
    "Hips: stay high (the legs pivot a little at the ankles).",
    "Elbows: bend back at ~45° from the body (not flared wide); push back up."],
   PUSH_T, [])

ex("elevated-pike-push-up", "side", "Side, 20° toward the front, low.",
   "Flat bench (0.43 m) under the toes; floor mat under the hands.",
   "Feet on the bench, hands walked in so the hips are over the shoulders (trunk near vertical, upside down), arms straight.",
   ["Head: lowers slowly toward the floor just in front of the hands.",
    "Hips: stay over the hands.",
    "Elbows: ~45° from the body; push back up."],
   PUSH_T, [])

ex("prone-y-raise", "three-quarter", "Above and to the side (32° toward the head, 38° above), so the Y and the upper back show.",
   "Floor mat.",
   "Lying face down, arms overhead in a Y (~35° out from the head line), thumbs up, forehead toward the mat.",
   ["Shoulder blades: set down and back first.",
    "Arms: lift ~16° off the floor, straight, thumbs up; hold 2 s, lower.",
    "Lower back and neck: stay neutral (no arching, no shrugging)."],
   LIFT_HOLD_T, [])

# ---------------- back and arms ----------------
ex("doorway-row", "three-quarter", "Mostly from behind (62° behind the right side), 16° above: the back muscles, both arms out to the jambs, the lean.",
   "A door frame (no door drawn): jambs 0.82 m apart, wall 0.14 m deep.",
   "Feet close to the frame, flat; hands grip both sides of the frame at chest height; body straight, leaning back ~30° on straight arms (hands at about chest height).",
   ["Body: rises toward the frame as one plank-straight line, pivoting at the ankles, until the chest reaches the frame.",
    "Shoulder blades: squeeze back at the top.",
    "Elbows: bend back and a little out; lower under control to straight arms."],
   PULL_T,
   ["Hands grip the frame, never the door (no door drawn)."])

ex("one-arm-doorway-row", "three-quarter", "Behind the right side (42° behind pure side), 12° above.",
   "The edge of a doorway: one jamb with the wall running on beyond it (seen side-on).",
   "Facing the jamb, right hand gripping it at chest height, right shoulder in line with it, feet close; body straight, leaning back ~24° on a straight arm; left hand on the belly.",
   ["Body: pulls in toward the jamb as one straight line, pivoting at the ankles.",
    "Right elbow: drives back toward the hip, close to the body.",
    "Hips and shoulders: stay square to the frame (no twisting open); lower slowly."],
   PULL_T,
   ["Shows one side (right arm); reps are per side.",
    "The frame is drawn as one jamb plus wall (the far jamb would cross the leaning body)."])

ex("doorframe-curl", "side", "Side, 8° toward the front, shoulder height.",
   "The edge of a doorway: one jamb with the wall running on beyond it (seen side-on).",
   "Facing the jamb, feet close to it, leaning back ~30° with the body straight; right hand grips the jamb with the arm straight and square to the body (forward and a little up), palm toward the frame; left hand on the belly.",
   ["Right elbow: bends to ~118°; the upper arm stays square to the body (elbow at about shoulder height), the hand ends near the forehead.",
    "Body: comes in toward the frame (lean ~30° to ~18°) as the elbow bends, straight from heels to head, pivoting at the ankles.",
    "Lower slowly to a straight arm (2 s)."],
   CURL_T,
   ["Shows one side (right arm); reps are per side.",
    "Question for the coach: 'palm up' on an upright frame is shown as palm facing the frame, thumb up-forward. OK?"])

ex("bodyweight-triceps-extension", "side", "Behind the right side (35° behind pure side), 22° above, so the triceps face the camera.",
   "A kitchen counter / sturdy table, 0.9 m high.",
   "Hands on the counter edge shoulder-width, feet walked back, body straight on the toes, arms straight.",
   ["Elbows: bend so the forehead lowers toward the hands; the elbows point forward and down (not flared out).",
    "Body: stays straight from heels to head (hips never sag), pivoting at the toes.",
    "Straighten the arms to push back."],
   PUSH_T,
   ["Question for the coach: shown on a counter (0.9 m, the easier start the plan allows); a bench edge would make the body much flatter. OK?"])

# ---------------- core ----------------
ex("side-plank", "front", "Front three-quarter (72° toward the front), 20° above, so the top side shows.",
   "Floor mat.",
   "Forearm side plank on the left side: left elbow under the shoulder, forearm pointing forward, feet stacked, hips lifted so ankles, hips and shoulders make a straight line, right hand on the hip.",
   ["Body: holds still; a gentle breath in the ribs only.",
    "Hips: high and stacked (no sagging, no rolling forward)."],
   [(1.5, "hold, breathe in"), (1.5, "hold, breathe out")],
   ["An isometric hold like plank: the loop is one slow breath (3 s). Shows the left side; switch sides in the set.",
    "Question for the coach: hold only (like plank), or show the hips lifting into the line and lowering?",
    'Changed 2026-12-10 (coach round 5): forearm flat on the mat, elbow exactly under the shoulder, forearm forward; camera moved to 38° toward the front, 22° above, so the forearm reads across the frame (at 72° it pointed at the lens and looked like a straight arm).'])

ex("reverse-crunch", "side", "Side, 10° toward the feet, 12° above.",
   "Floor mat.",
   "On the back, hips and knees bent (thighs near vertical, knees ~95°), hands flat on the floor by the hips, head down.",
   ["Pelvis: curls up and toward the chest (~42° roll), lifting the hips and lower back off the floor; the upper back stays down.",
    "Legs: hold their bend and ride with the pelvis (no swinging).",
    "Lower slowly (2 s); neck relaxed."],
   [(0.3, "start"), (1.1, "curl"), (0.4, "hold"), (2.0, "lower slowly"), (0.3, "start")], ['Changed 2026-12-10 (coach round 5): knee locked at 90° for the whole rep; at the start the thighs lean ~40° toward the feet with the shins sloping down; the pelvis roll (~40°) brings the thighs to vertical and the shins to level, so the feet never rise above the knees.'])

ex("bird-dog", "side", "Side, 22° toward the front, 14° above.",
   "Floor mat.",
   "Hands and knees: hands under the shoulders, knees under the hips, back flat, head in line.",
   ["Right arm: reaches forward to shoulder height; left leg: straightens back to hip height (long, not high).",
    "Back and hips: stay flat and level (no arching, no tipping).",
    "Hold 2 s, return to hands and knees."],
   [(0.3, "start"), (1.1, "reach"), (2.0, "hold 2 s"), (1.1, "return"), (0.3, "start")],
   ["Shows one side (right arm, left leg); switch sides in the set."])
