## Y raise (lying): face down, arms overhead in a Y (about 35° out from the head line), thumbs up; set the shoulder
## blades down and back, lift the arms a little off the floor, hold 2 s, lower. Lower back and neck stay neutral.
extends Exercise

const MAT := 0.012
const FRONT := 0.105
const Y_DEG := 35.0
const LIFT := 16.0


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 32.0, "elev": 38.0, "fov": 26.0, "margin": 0.05}  # above and to the side: the Y and the upper back
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [2.0, 1.0, 1.0], [1.3, 1.0, 0.0], [0.3, 0.0, 0.0]]


func build(root: Node3D) -> void:
	var m := Props.mat(-1.15, 1.25, 0.95)
	m.add_to_group("noframe")
	root.add_child(m)


func pose(u: float) -> Dictionary:
	var p := {"pelvis": Vector3(0, MAT + FRONT, 0), "pelvis_pitch": r(90.0), "lumbar_pitch": r(90.0),
		"thorax_pitch": r(90.0), "head_pitch": r(94.0),   # forehead toward the mat, neck long
		"scap_fwd": -0.012 * u, "scap_up": -0.006 * u}   # blades back and down as the arms lift
	var t := Mannequin.torso(p)
	var leg := Mannequin.THIGH + Mannequin.SHIN - 0.008
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hip: Vector3 = t["hip_" + s]
		p["ankle_" + s] = Vector3(hip.x - leg, MAT + 0.05, sg * (Mannequin.HIP_W + 0.02))
		p["foot_fwd_" + s] = Vector3(-0.9, -0.45, 0).normalized()
		p["foot_up_" + s] = Vector3(-0.45, 0.9, 0).normalized()
		p["knee_pole_" + s] = Vector3(0, -1, 0)
		var sh: Vector3 = t["sh_" + s]
		var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025
		var y := r(Y_DEG)
		var lift := r(LIFT * u)
		var dir := Vector3(cos(y) * cos(lift), sin(lift), sg * sin(y) * cos(lift)).normalized()
		var h := sh + dir * reach
		h.y = maxf(h.y, MAT + 0.04)
		p["hand_" + s] = h
		p["elbow_pole_" + s] = Vector3(0, 1, sg * 0.2)
		# thumbs up: loose fist, palm facing in toward the midline
		p["grip_" + s] = 0.7
		p["finger_dir_" + s] = dir
		p["palm_" + s] = Vector3(0, -0.2, -sg).normalized()
	return p
