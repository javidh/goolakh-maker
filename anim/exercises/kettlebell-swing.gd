## Kettlebell swing (two hands): from the top (standing tall, arms straight, bell floating at chest height) the bell
## falls, the hips hinge back with a flat back and soft knees as it passes between the thighs (hike), then the hips
## snap forward to stand tall and float the bell back to chest height. Hips do the work, arms just hold on.
extends Exercise

const DRDL := preload("res://exercises/dumbbell-romanian-deadlift.gd")
const LEAN := 62.0
const HIP_BACK := 0.24
const HALF_W := 0.2       # feet a bit wider than the hips so the bell passes between the legs

var kb: Node3D
var arm_dir := Vector3.DOWN


func _init() -> void:
	view = "side"
	cam = {"azimuth": 12.0, "elev": 6.0, "fov": 28.0}
	# top -> back swing (fall and hinge) -> top (hip snap); ballistic, so short holds only
	phases = [[0.35, 0.0, 0.0], [0.85, 0.0, 1.0], [0.1, 1.0, 1.0], [0.75, 1.0, 0.0], [0.35, 0.0, 0.0]]


func build(root: Node3D) -> void:
	kb = PropsMachines.kettlebell(0.1)
	root.add_child(kb)


func pose(u: float) -> Dictionary:
	# hinge lags the bell a little on the way down ("let it fall, then hinge"); knees soften a bit more at the bottom
	var h := smoothstep(0.15, 1.0, u)
	var p := DRDL.hinge_pose(h, LEAN, HIP_BACK, HALF_W)
	p["pelvis"].y -= 0.03 * h
	p["head_pitch"] = p["pelvis_pitch"] * 0.75
	for s in ["l", "r"]:
		p["knee_pole_" + s] = Vector3(1, 0, (-1.0 if s == "l" else 1.0) * 0.35)
	var t := Mannequin.torso(p)
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02
	# arm angle from hanging straight down: +90 = forward at chest height (top), negative = back between the legs
	var top_a := 88.0
	var hip: Vector3 = t.pel
	var low := hip + Vector3(0.02, -0.12, 0)                       # hands high under the groin at the hike (high and tight)
	var d := low - sh
	var bot_a := rad_to_deg(atan2(d.x, -d.y))
	var a := r(lerpf(top_a, bot_a, u))
	arm_dir = Vector3(sin(a), -cos(a), 0)
	var c := sh + arm_dir * reach
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0, sg * 0.045)
		p["elbow_pole_" + s] = Vector3(-arm_dir.y, arm_dir.x, sg * 0.6) * -1.0 + Vector3(0, 0, sg * 0.6)
		p["grip_" + s] = 1.0
	return p


## The bell hangs in line with the straight arms, handle across the body.
func update(_u: float, j: Dictionary) -> void:
	var c: Vector3 = (j.hand_l + j.hand_r) * 0.5
	kb.transform = Transform3D(Look.frame(Vector3.BACK.cross(-arm_dir), -arm_dir), c)
