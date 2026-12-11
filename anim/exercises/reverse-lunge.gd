## Reverse lunge, one side shown (right leg steps back): stand tall, feet hip-width; step the right foot back into
## a long stance (feet stay hip-width apart, not in one line), drop the back knee toward the floor with the front
## heel down and the torso tall; push through the front foot to step back to standing.
extends Exercise

const BALL_BACK := -0.86   # back foot's ball at the bottom (front ankle at x = 0)
const HEEL_UP := 50.0
const Z := 0.1             # feet hip-width


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.4, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.2, 1.0, 0.0], [0.3, 0.0, 0.0]]


func pose(u: float) -> Dictionary:
	var s := ease_io(clampf(u / 0.5, 0.0, 1.0))       # back foot travel (first half)
	var d := ease_io(clampf((u - 0.3) / 0.7, 0.0, 1.0))  # knee drop
	var p := {
		"pelvis": Vector3(lerpf(0.0, -0.45, ease_io(clampf(u / 0.75, 0.0, 1.0))), lerpf(0.93, 0.55, d) - 0.03 * sin(s * PI), 0),
		"pelvis_pitch": r(lerpf(0.0, 4.0, u)),
		"lumbar_pitch": r(lerpf(0.0, 3.0, u)),
		"thorax_pitch": r(lerpf(0.0, 3.0, u)),
		"head_pitch": r(0.0),
	}
	# front (left) foot stays flat
	BW.foot_flat(p, "l", 0.0, -Z)
	p["knee_pole_l"] = Vector3(1, 0.1, -0.05)
	# back (right) foot: lifts, travels back in an arc, lands on its ball with the heel up
	var ball := Vector3(lerpf(0.13, BALL_BACK, s), 0.09 * sin(s * PI), Z)
	BW.heel_up(p, "r", ball, lerpf(0.0, HEEL_UP, ease_io(clampf((s - 0.4) / 0.6, 0.0, 1.0))))
	p["knee_pole_r"] = Vector3(1, -0.15, 0.0)
	BW.reach_ankle(p, "r")   # mid-step the foot trails a touch higher rather than over-stretching the leg
	var t := Mannequin.torso(p)
	for sd in ["l", "r"]:
		var sg := -1.0 if sd == "l" else 1.0
		p["hand_" + sd] = t.pel + Vector3(0.0, 0.12, sg * (Mannequin.HIP_W + 0.085))   # hands on hips
		p["elbow_pole_" + sd] = Vector3(-0.5, 0.0, sg)
	return p
