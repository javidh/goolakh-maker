## Lateral lunge, one side shown (left leg steps out): stand with the feet together; take a wide step to the left,
## sit the hips back over the left leg (knee over the toes, not caving), right leg long, both feet flat; push back
## to the start. Hands clasped in front of the chest for balance.
extends Exercise

const STEP_Z := -0.86       # left ankle at the bottom
const PEL_Z := -0.56
const PEL_Y := 0.66
const PEL_X := -0.16
const LEAN := 36.0


func _init() -> void:
	view = "front"
	cam = {"azimuth": 62.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.4, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.2, 1.0, 0.0], [0.3, 0.0, 0.0]]


func pose(u: float) -> Dictionary:
	var s := ease_io(clampf(u / 0.45, 0.0, 1.0))         # left foot travel
	var d := ease_io(clampf((u - 0.2) / 0.8, 0.0, 1.0))  # sit back
	var lean := r(LEAN * d)
	var p := {
		"pelvis": Vector3(PEL_X * d, lerpf(0.935, PEL_Y, d), lerpf(0.0, PEL_Z, ease_io(clampf(u / 0.85, 0.0, 1.0)))),
		"pelvis_pitch": lean * 1.05,
		"lumbar_pitch": lean,
		"thorax_pitch": lean * 0.9,
		"head_pitch": lean * 0.4,
	}
	BW.foot_flat(p, "r", 0.0, 0.07, 0.0, 6.0)
	p["knee_pole_r"] = Vector3(1, 0, 0.1)
	var la := Vector3(0.0, Mannequin.ANKLE_H + 0.1 * sin(s * PI), lerpf(-0.07, STEP_Z, s))
	p["ankle_l"] = la
	p["foot_fwd_l"] = Vector3(cos(r(-12.0 * s)), 0, sin(r(-12.0 * s)))
	p["foot_up_l"] = Vector3.UP
	p["knee_pole_l"] = Vector3(1, 0, -0.35)
	BW.reach_ankle(p, "l")
	var t := Mannequin.torso(p)
	var c: Vector3 = BW.chest(t) + t.bth.x * 0.2 + t.bth.y * 0.1
	for sd in ["l", "r"]:
		var sg := -1.0 if sd == "l" else 1.0
		p["hand_" + sd] = c + Vector3(0, 0, sg * 0.04)
		p["elbow_pole_" + sd] = Vector3(-0.2, -1, sg)
		p["grip_" + sd] = 0.6
	return p
