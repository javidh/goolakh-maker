## Forearm plank: elbows under the shoulders, forearms on the floor, body a straight line from head to heels on the
## toes, glutes squeezed. An isometric hold: the loop is one slow breath (ribs move ~3 mm), nothing else moves.
extends Exercise

const MAT := 0.012
const ELBOW_Y := MAT + 0.045   # elbow joint above the mat (forearm thickness)
const TOE_Y := MAT + 0.01

var pitch := 0.0           # body line, radians from vertical (just under 90: shoulders a little above the heels)
var pel0 := Vector3.ZERO


func _init() -> void:
	view = "side"
	cam = {"azimuth": 20.0, "elev": 8.0, "fov": 28.0, "margin": 0.05}
	phases = [[1.5, 0.0, 1.0], [1.5, 1.0, 0.0]]
	# shoulders straight above the elbows; legs straight on the body line; toes on the mat: solve the line's angle
	var lo := r(70.0)
	var hi := r(90.0)
	for k in 40:
		var mid := (lo + hi) * 0.5
		if _toe_y(mid) > TOE_Y:  # the flatter the line, the higher the toes
			hi = mid
		else:
			lo = mid
	pitch = (lo + hi) * 0.5
	pel0 = _pelvis(pitch)


func build(root: Node3D) -> void:
	var m := Props.mat(-1.5, 0.5)
	m.add_to_group("noframe")
	root.add_child(m)


static func _keys(pitch_rad: float, pel: Vector3, breath := 0.0) -> Dictionary:
	return {"pelvis": pel, "pelvis_pitch": pitch_rad, "lumbar_pitch": pitch_rad,
		"thorax_pitch": pitch_rad - r(0.25) * breath, "head_pitch": pitch_rad, "scap_up": 0.002 * breath}


## Pelvis such that the shoulders sit right above elbows at x = 0.
static func _pelvis(pitch_rad: float) -> Vector3:
	var t := Mannequin.torso(_keys(pitch_rad, Vector3.ZERO))
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	return Vector3(0.0, ELBOW_Y + Mannequin.UPPER, 0) - Vector3(sh.x, sh.y, 0)


## Leg on the body line from the hip; foot vertical (toes tucked): toe tip ~0.15 below the ankle.
static func _ankle(pitch_rad: float, pel: Vector3) -> Vector3:
	var down_body := Vector3(-sin(pitch_rad), -cos(pitch_rad), 0)  # from the hips toward the feet
	return pel + down_body * (Mannequin.THIGH + Mannequin.SHIN - 0.006)


static func _toe_y(pitch_rad: float) -> float:
	return _ankle(pitch_rad, _pelvis(pitch_rad)).y - 0.15


func pose(u: float) -> Dictionary:
	var p := _keys(pitch, pel0, u)
	var ank := _ankle(pitch, pel0)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hip := Vector3(ank.x, ank.y, sg * (Mannequin.HIP_W + 0.005))
		p["ankle_" + s] = hip
		p["foot_fwd_" + s] = Vector3(-0.15, -1, 0).normalized()  # toes down into the mat, heels up
		p["foot_up_" + s] = Vector3(1, -0.15, 0).normalized()
		p["knee_pole_" + s] = Vector3(0, -1, sg * 0.1)
		# forearms flat, pointing forward, hands loosely together
		var sh_z := sg * Mannequin.SH_W
		p["hand_" + s] = Vector3(Mannequin.FORE + Mannequin.GRIP - 0.03, MAT + 0.035, sh_z * 0.55)
		p["elbow_pole_" + s] = Vector3(-0.3, -1, sg * 0.2)
		p["grip_" + s] = 0.5
	return p
