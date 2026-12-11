## Single-leg Romanian deadlift, one side shown (stands on the left leg): soft standing knee, hinge at the hip with a
## flat back while the right leg reaches straight back in line with the trunk; hips stay square to the floor; lower
## until the hamstring stretches (trunk near level), then stand tall and squeeze the glute. Arms hang long.
extends Exercise

const LEAN := 74.0
const KNEE_SOFT := 0.03     # standing leg hip-to-ankle shorter than straight by this


func _init() -> void:
	view = "side"
	cam = {"azimuth": 10.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.4, 0.0, 0.0], [2.0, 0.0, 1.0], [0.3, 1.0, 1.0], [1.1, 1.0, 0.0], [0.3, 0.0, 0.0]]


func pose(u: float) -> Dictionary:
	var lean := r(LEAN * u)
	var la := Vector3(0.0, Mannequin.ANKLE_H, -0.08)
	var d := Mannequin.THIGH + Mannequin.SHIN - KNEE_SOFT
	var px := -0.17 * sin(u * PI * 0.5)       # hips travel back as the trunk tips forward (balance over the foot)
	var dz := (-Mannequin.HIP_W + 0.04) - la.z
	var py := la.y + sqrt(d * d - px * px - dz * dz)
	var p := {
		"pelvis": Vector3(px, py, -0.04),     # weight shifted over the standing (left) foot
		"pelvis_pitch": lean,
		"lumbar_pitch": lean,
		"thorax_pitch": lean,
		"head_pitch": lean * 0.9,
	}
	p["ankle_l"] = la
	p["foot_fwd_l"] = Vector3(1, 0, -0.05).normalized()
	p["knee_pole_l"] = Vector3(1, 0, 0)
	var t := Mannequin.torso(p)
	# right leg: straight, in line with the trunk (a few degrees lower), toes pointing at the floor
	var la_deg := r(LEAN * u + 6.0 * (1.0 - u) + 2.0)
	var dirv := Vector3(-sin(la_deg), -cos(la_deg), 0)
	var leg := Mannequin.THIGH + Mannequin.SHIN - 0.008
	var ar: Vector3 = t.hip_r + dirv * leg
	ar.y = maxf(ar.y, Mannequin.ANKLE_H + 0.03)
	p["ankle_r"] = Vector3(ar.x, ar.y, t.hip_r.z - 0.01)
	p["foot_fwd_r"] = Vector3(cos(la_deg), -sin(la_deg), 0)
	p["foot_up_r"] = -dirv
	p["knee_pole_r"] = Vector3(cos(la_deg), -sin(la_deg), 0)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		p["hand_" + s] = sh + Vector3(0.02, -1, 0).normalized() * reach + Vector3(0, 0, -sg * 0.02)
		p["elbow_pole_" + s] = Vector3(-1, 0, sg * 0.3)
		p["grip_" + s] = 0.4
	return p
