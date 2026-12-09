## Split squat (bodyweight), one side shown (left leg forward): long split stance, back heel up; drop the back knee
## straight down to just above the floor, front heel stays down, torso upright, hands on hips; push back up.
extends Exercise

const FRONT_X := 0.36
const BALL_X := -0.52     # back foot's ball on the floor
const HEEL_UP := 48.0     # back foot pitch (deg)
const HIP_X := -0.1


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.45, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.05, 1.0, 0.0], [0.25, 0.0, 0.0]]


func pose(u: float) -> Dictionary:
	var p := {
		"pelvis": Vector3(HIP_X, lerpf(0.78, 0.545, u), 0),
		"pelvis_pitch": r(2.0),
		"lumbar_pitch": r(1.0),
		"thorax_pitch": r(0.0),
		"head_pitch": r(0.0),
	}
	# front (left) foot flat; back (right) foot on its ball, heel up
	p["ankle_l"] = Vector3(FRONT_X, Mannequin.ANKLE_H, -0.12)
	p["foot_fwd_l"] = Vector3.RIGHT
	p["knee_pole_l"] = Vector3(1, 0.1, -0.05)
	heel_up(p, "r", Vector3(BALL_X, 0.0, 0.12), HEEL_UP)
	p["knee_pole_r"] = Vector3(1, -0.15, 0.0)
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = t.pel + Vector3(0.0, 0.12, sg * (Mannequin.HIP_W + 0.085))
		p["elbow_pole_" + s] = Vector3(-0.5, 0.0, sg)
	return p


## A foot standing on its ball at `ball` (floor point under the ball joint), heel raised by `deg`.
static func heel_up(p: Dictionary, s: String, ball: Vector3, deg: float) -> void:
	var a := deg_to_rad(deg)
	var ff := Vector3(cos(a), -sin(a), 0)       # toes point forward-down
	var fu := Vector3(sin(a), cos(a), 0)
	# rest foot: ball joint ~0.13 ahead of the ankle and ~0.065 below it
	var rest := Vector3(0.13, -0.064, 0)
	var rb := Look.frame(ff, fu)
	var off: Vector3 = rb * rest
	p["ankle_" + s] = ball + Vector3(0, 0.008, 0) - off
	p["foot_fwd_" + s] = ff
	p["foot_up_" + s] = fu
