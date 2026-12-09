## Dumbbell walking lunge: dumbbells hanging at the sides, long steps, tall torso; lower the back knee to just above
## the floor, push through the front foot and bring the back leg through into the next step. Two steps per loop
## (left forward -> right forward -> left forward). The hips stay centred and the planted feet slide back instead:
## on the textureless floor this reads as walking in place, like a camera following the hips.
extends Exercise

const STRIDE := 1.0       # front ankle to back ball distance at the bottom
const LOW := 0.545        # pelvis height at the bottom (back knee ~5 cm above the floor)
const HIGH := 0.86
const HEEL_UP := 50.0

var db: Array[Node3D] = []


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 6.0, "fov": 28.0}
	# u: 0 bottom (left fwd) .. 0.5 bottom (right fwd) .. 1 bottom (left fwd)
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 0.25], [1.2, 0.25, 0.5], [1.0, 0.5, 0.75], [1.2, 0.75, 1.0]]


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.06, 0.065, 0.13)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	# k: progress through the current step (0 bottom -> 1 next bottom); lead = the foot planted in front at k = 0
	var step := 0 if u < 0.5 else 1
	var k := clampf((u - 0.5 * step) * 2.0, 0.0, 1.0)
	var planted := "l" if step == 0 else "r"
	var swing := "r" if step == 0 else "l"
	var p := {
		"pelvis": Vector3(0, lerpf(LOW, HIGH, sin(k * PI)), 0),
		"pelvis_pitch": r(2.0),
		"lumbar_pitch": r(1.0),
		"thorax_pitch": r(0.0),
		"head_pitch": r(0.0),
	}
	var front := STRIDE * 0.42
	var back := -STRIDE * 0.58
	# planted foot: slides from front to back over the step; flat while ahead, then rolls onto its ball
	var px := lerpf(front, back, k)
	_foot(p, planted, px, clampf((-px - 0.15) / (-back - 0.15), 0.0, 1.0))
	# swing foot: from back (ball) to front (flat), lifted through the middle
	var sx := lerpf(back, front, smoothstep(0.15, 0.85, k))
	var lift := 0.10 * sin(clampf((k - 0.15) / 0.7, 0.0, 1.0) * PI)
	var heel := clampf(1.0 - k / 0.25, 0.0, 1.0)
	_foot(p, swing, sx, heel, lift)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		p["hand_" + s] = sh + Vector3(0, -reach, sg * 0.05)
		p["hand_dir_" + s] = Vector3.DOWN
		p["elbow_pole_" + s] = Vector3(-1, 0, sg * 0.3)
	return p


## One foot at x: heel = 0 flat on the floor (ankle over x), 1 = on the ball at x with the heel raised.
func _foot(p: Dictionary, s: String, x: float, heel: float, lift := 0.0) -> void:
	var sg := -1.0 if s == "l" else 1.0
	var a := deg_to_rad(HEEL_UP * heel)
	var ff := Vector3(cos(a), -sin(a), 0)
	var fu := Vector3(sin(a), cos(a), 0)
	var rest := Vector3(0.13, -0.064, 0)
	var flat_ankle := Vector3(x, Mannequin.ANKLE_H, sg * 0.11)
	var ball := flat_ankle + rest + Vector3(0, 0, 0)
	var on_ball: Vector3 = ball - Look.frame(ff, fu) * rest
	p["ankle_" + s] = on_ball + Vector3(0, lift, 0)
	p["foot_fwd_" + s] = ff
	p["foot_up_" + s] = fu
	p["knee_pole_" + s] = Vector3(1, -0.1, 0)


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.UP, Vector3.RIGHT), j["hand_l" if i == 0 else "hand_r"])
