# Motion specs, library additions batch B (cables, bands, arms, core; plan minor 1, D-011). Exec'd by make.py:
# uses its ex() and tempo constants. Muscles come from plan/plan.json.

ex("hammer-curl", "three-quarter", "Front three-quarter (45° toward the front), elbow height; whole body and both dumbbells.",
   "A hex dumbbell in each hand, neutral grip (handles front to back when hanging).",
   "Standing tall, feet hip-width, dumbbells hanging at the sides, palms facing the thighs, elbows at the ribs.",
   ["Forearms: curl forward and up from straight to about 138° of elbow bend, thumbs leading; palms keep facing in.",
    "Dumbbells: the handle stays across the forearm, so it turns from front-to-back (hanging) to upright (top).",
    "Elbows: pinned at the sides; upper arms stay vertical.",
    "Body: still, no swing or lean."],
   CURL_T, [])

ex("band-curl", "three-quarter", "Front three-quarter (45° toward the front), elbow height; whole body, band and feet.",
   "A resistance band under the middle of both feet, a handle on each end.",
   "Standing tall on the middle of the band, feet hip-width, handles in the hands at the thighs, palms forward, elbows at the ribs.",
   ["Forearms: curl up to the shoulders (about 140° of elbow bend), palms up; hands move from just outside the thighs to in front of the shoulders.",
    "Band: runs from under each foot (outside edge) to each hand; it stretches and thins as the hands rise.",
    "Elbows: pinned at the sides; upper arms vertical.",
    "Body: still."],
   CURL_T, [])

ex("band-lateral-raise", "front", "Front, 10° off-axis, chest height; both arms at full width and the band to the floor in frame.",
   "A resistance band under the middle of both feet, a handle on each end (neutral grip).",
   "Standing tall on the band, feet hip-width, handles at the sides of the thighs, palms in, elbows slightly bent.",
   ["Arms: rise out to the sides to shoulder height (about 86°), elbows leading with a fixed slight bend, a touch forward of the body.",
    "Band: from under each foot to each hand; stretches as the arms rise.",
    "Shoulders: no shrug; torso upright, no swing."],
   [(0.3, "hold at the sides"), (1.1, "raise"), (0.3, "hold at shoulder height"), (2.0, "lower"), (0.25, "settle")], [])

ex("band-pull-apart", "three-quarter", "Behind the right side (18° behind pure side), 20° above, so the rear delts, upper back and the band on the chest show.",
   "A light resistance band held in both hands (palms down).",
   "Standing tall, feet hip-width, arms straight in front at shoulder height, hands about 0.32 m apart holding the band.",
   ["Arms: stay straight and sweep out to the sides in a horizontal arc until the band touches the chest (hands about 75° out from straight ahead, a little below shoulder height).",
    "Shoulder blades: move from slightly apart to squeezed together.",
    "Shoulders: down, no shrug; elbows never bend.",
    "Band: a straight line between the hands, thinning as it stretches."],
   [(0.3, "hold, arms in front"), (1.0, "pull apart"), (0.4, "squeeze, band on the chest"), (2.0, "return"), (0.25, "settle")],
   ["Question for the coach: grip not given in the plan; shown palms down. OK?"])

ex("reverse-dumbbell-fly", "three-quarter", "Behind the right shoulder (35° behind pure side), 28° above, so the back and rear delts face the camera.",
   "Two light hex dumbbells.",
   "Hinged forward ~48° at the hips, back flat, knees soft, feet hip-width; dumbbells hanging straight below the chest, palms in, elbows softly bent.",
   ["Arms: rise out wide to the sides (not back toward the hips) from hanging to about level with the back, a fixed soft elbow bend, pinkies leading slightly.",
    "Torso: holds the hinge; spine neutral, head in line.",
    "Elbows: point up and out; the move is a fly, not a row."],
   [(0.3, "hang"), (1.1, "raise"), (0.4, "squeeze"), (2.0, "lower"), (0.25, "settle")], [])

ex("face-pull", "three-quarter", "Behind the right shoulder (40° behind pure side), shoulder height; body, rope and cable tower in frame.",
   "Cable tower with the pulley at face height and a rope attachment (two ends). The plan also allows a band; the clip shows the cable.",
   "Standing tall a step back from the tower, staggered stance (left foot a half step forward), arms straight in front at face height holding the rope ends, palms in.",
   ["Hands: pull toward the forehead; the rope ends pull apart in the last part so the hands finish beside the ears.",
    "Elbows: high and out to the sides, about level with the shoulders, finishing behind the hands' line.",
    "Body: tall; no leaning back. Weight stack lifts as the rope comes in."],
   PULL_T, ["Question for the coach: the plan allows a cable or a band; the clip shows the cable (rope). Is that clear enough for band users?"])

ex("band-row", "side", "Side, 25° from behind, chest height; body, band and the door in frame.",
   "A closed door with a band anchor at chest height; a resistance band looped through it with a handle on each end.",
   "Standing tall a step back from the door, feet hip-width, knees soft, arms straight in front at lower-chest height, neutral grip, band already tight.",
   ["Hands: row straight back to the lower ribs; elbows drive back close to the body.",
    "Shoulder blades: from slightly apart to squeezed.",
    "Body: upright; no lean back, no shrug.",
    "Band: two strands from the anchor to the hands, thinning as they stretch."],
   PULL_T, [])

ex("straight-arm-pulldown", "side", "Side, 15° toward the front, chest height; body, bar, cable and the high pulley in frame.",
   "Cable tower with a high pulley and a straight bar.",
   "A step back from the tower, hinged ~24° at the hips with soft knees, back flat, arms straight forward and up holding the bar at eye level, hands a bit wider than the shoulders.",
   ["Arms: stay straight and sweep down in an arc from eye level to the front of the thighs (shoulder extension only).",
    "Elbows: soft and fixed; never bend to push.",
    "Torso: holds the small hinge, spine neutral.",
    "Weight stack lifts as the bar comes down."],
   PULL_T, [])

ex("band-lat-pulldown", "three-quarter", "Behind the right shoulder (35° behind pure side), chest height; body, band and the top of the door in frame.",
   "A closed door with a band anchor at its top; a resistance band with a handle on each end; a mat under the knees.",
   "Kneeling tall on the mat a short way back from the door, knees under the hips, tops of the feet flat; arms straight up toward the anchor, hands wider than the shoulders.",
   ["Shoulders: draw down first (small drop), then the elbows drive down toward the ribs.",
    "Hands: travel from straight-arm toward the anchor to just in front of the upper chest.",
    "Torso: tall, chest up, at most a slight lean back (~6°); no shrug.",
    "Band: two strands from the anchor to the hands."],
   PULL_T, ["Question for the coach: hands finish just in front of the upper chest with ~6° lean back. OK?"])

ex("band-triceps-pushdown", "side", "Side, 30° from behind, chest height, so the back of the upper arm shows; body, band and the door in frame.",
   "A closed door with a band anchor at its top; a resistance band with a handle on each end.",
   "Standing close to the door, slight forward lean, elbows pinned at the ribs, forearms up with the hands at chest height, palms down.",
   ["Forearms: push down until the arms are straight; return to chest height.",
    "Elbows and upper arms: stay fixed at the sides.",
    "Torso: slight lean held; no leaning over the band.",
    "Band: two strands from the high anchor to the hands, stretching as the hands go down."],
   [(0.3, "hold, hands at chest"), (1.0, "push down"), (0.35, "squeeze, arms straight"), (2.0, "return"), (0.25, "settle")], [])

ex("cable-lateral-raise", "front", "Front, 15° toward the working (right) side, chest height; body, cable and tower in frame.",
   "Cable tower to the body's left with the pulley low; a single D-handle.",
   "Standing tall side-on to the low pulley (tower on the left), handle in the right (far) hand, the arm across the front of the body at the left hip, elbow slightly bent; left hand on the hip.",
   ["Right arm: rises out to the side to shoulder height (about 86°), elbow leading, with a fixed slight bend.",
    "Torso: upright; no leaning away from the cable, no shrug.",
    "Cable: from the low pulley across the front of the body to the hand; stack lifts as the arm rises."],
   [(0.3, "hold, arm across"), (1.1, "raise"), (0.3, "hold at shoulder height"), (2.0, "lower"), (0.25, "settle")],
   ["Shows one side (right arm); reps are per side."])

ex("cable-chest-fly", "front", "Front, 18° toward the right, chest height; body and both towers in frame.",
   "Two cable towers either side, pulleys just above shoulder height, a D-handle on each.",
   "A step forward from between the towers into a split stance (left foot forward), slight forward lean (~14°), arms out wide at about shoulder height with a soft fixed elbow bend, chest open.",
   ["Arms: sweep forward in a wide arc (a hug) until the hands meet in front of the chest; the elbow angle never changes.",
    "Return: open slowly until the hands are about in line with the body (chest stretch, not further).",
    "Torso and feet: still.",
    "Cables: from each pulley to its hand; both stacks lift as the hands come together."],
   [(0.3, "hold, arms wide"), (1.1, "hug together"), (0.4, "squeeze"), (2.0, "open"), (0.25, "settle")], [])

ex("pallof-press", "three-quarter", "Front three-quarter (58° toward the front), 12° above; body, the cable from the side and the arms in frame.",
   "Cable tower on the body's left with the pulley at chest height; a single D-handle held in both hands.",
   "Standing side-on to the cable (tower on the left), feet wider than hip-width, knees soft, both hands on the handle at the sternum, a step out so the cable is already tight.",
   ["Hands: press straight out in front of the chest until the arms are straight, hold 1 s, bring them back to the chest.",
    "Hips and shoulders: stay square to the front; the body never turns toward the cable.",
    "Ribs down; head still.",
    "Cable: from the side to the hands; stack lifts a little more as the arms extend."],
   [(0.3, "hold at the chest"), (1.0, "press out"), (1.0, "hold, don't turn"), (1.6, "return"), (0.3, "settle")],
   ["Shows one side (cable on the left); reps are per side.",
    "Question for the coach: the clip adds a 1 s hold with the arms straight (not in the plan). Keep it?"])
