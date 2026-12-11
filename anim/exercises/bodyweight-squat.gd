## Bodyweight squat: feet shoulder-width, toes slightly out, arms straight forward, chest up; sit the hips down and
## back until the thighs are level, knees tracking over the toes, whole foot down; stand up tall.
extends Exercise


func _init() -> void:
	view = "side"
	cam = {"azimuth": 20.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.45, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.05, 1.0, 0.0], [0.25, 0.0, 0.0]]


func pose(u: float) -> Dictionary:
	var back := sin(clampf(u * 1.2, 0.0, 1.0) * PI * 0.5)   # hips lead back early in the descent
	var lean := r(lerpf(3.0, 34.0, u))
	var p := {
		"pelvis": Vector3(lerpf(-0.02, -0.21, back), lerpf(0.935, 0.50, u), 0),
		"pelvis_pitch": lean * 1.05,
		"lumbar_pitch": lean,
		"thorax_pitch": lean * 0.95,
		"head_pitch": lean * 0.35,
	}
	feet(p, 0.0, 0.17, 14.0)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		# arms straight forward at shoulder height the whole rep (counterbalance), hands a little inside the shoulders
		p["hand_" + s] = sh + Vector3(1, r(4.0), 0).normalized() * reach + Vector3(0, 0, -sg * 0.04)
		p["elbow_pole_" + s] = Vector3(-0.4, -1.0, sg * 0.3)
		p["grip_" + s] = 0.35
	return p
