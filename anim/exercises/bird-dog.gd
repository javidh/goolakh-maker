## Bird dog, one side shown (right arm, left leg): hands under the shoulders, knees under the hips, back flat; reach
## the right arm forward and the left leg back until both are level with the back (long, not high), hips level,
## hold 2 s, return.
extends Exercise

const MAT := 0.012
const KNEE_Y := MAT + 0.055     # knee joint above the mat when kneeling
var pel := Vector3.ZERO


func _init() -> void:
	view = "side"
	cam = {"azimuth": 22.0, "elev": 14.0, "fov": 28.0, "margin": 0.06}
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [2.0, 1.0, 1.0], [1.1, 1.0, 0.0], [0.3, 0.0, 0.0]]
	Mannequin._measure()
	pel = Vector3(0, KNEE_Y + Mannequin.THIGH, 0)   # thighs vertical


func build(root: Node3D) -> void:
	var m := Props.mat(-0.75, 0.95)
	m.add_to_group("noframe")
	root.add_child(m)


func pose(u: float) -> Dictionary:
	var pp := r(88.0)    # back flat, shoulders a touch above the hips
	var p := {"pelvis": pel, "pelvis_pitch": pp, "lumbar_pitch": pp, "thorax_pitch": pp, "head_pitch": r(100.0)}
	var t := Mannequin.torso(p)
	var k := ease_io(u)
	var arm := Mannequin.UPPER + Mannequin.FORE
	var leg := Mannequin.THIGH + Mannequin.SHIN - 0.008
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hip: Vector3 = t["hip_" + s]
		var sh: Vector3 = t["sh_" + s]
		# kneeling leg: knee under the hip, shin back along the mat, top of the foot down
		var knee := Vector3(hip.x, KNEE_Y, hip.z)
		var kneel := knee + Vector3(-Mannequin.SHIN, 0.0, 0)
		var reach_leg := hip + Vector3(-leg, 0.0, 0)        # straight back at hip height
		if s == "l":
			# the leg lifts off and straightens back: blend through a path that stays off the mat
			var a := kneel.lerp(reach_leg, k)
			a.y = maxf(a.y, KNEE_Y + 0.02 + 0.12 * sin(k * PI))
			p["ankle_" + s] = a
			p["knee_pole_" + s] = Vector3(0.2, -1, 0).lerp(Vector3(0, -1, 0), k)
			p["foot_fwd_" + s] = Vector3(-1, -0.6 * (1.0 - k) - 0.3 * k, 0).normalized()
			p["foot_up_" + s] = Vector3(-0.3, 1, 0).normalized()
		else:
			p["ankle_" + s] = kneel + Vector3(0, 0.0, 0)
			p["knee_pole_" + s] = Vector3(0.2, -1, 0)
			p["foot_fwd_" + s] = Vector3(-1, -0.6, 0).normalized()
			p["foot_up_" + s] = Vector3(-0.3, 1, 0).normalized()
		# hands: under the shoulders on the mat; the right arm reaches forward at shoulder height
		var down := Vector3(sh.x + 0.02, MAT + 0.03, sh.z)
		if s == "r":
			var fwd := sh + Vector3(1, 0.02, -0.05).normalized() * (arm - 0.01)
			var w := down.lerp(fwd, k)
			w.y = maxf(w.y, MAT + 0.03 + 0.12 * sin(k * PI))
			BW.flat_hand(p, s, w, sh, Vector3(1, -0.15 * (1.0 - k), 0), Vector3(0.15 * k, -1, 0))
			p["grip_" + s] = 0.25 * k
			p["elbow_pole_" + s] = Vector3(-0.5, 0.2, 0.2)
		else:
			BW.flat_hand(p, s, down, sh, Vector3.RIGHT, Vector3.DOWN)
			p["elbow_pole_" + s] = Vector3(-1, 0, -0.2)
	return p
