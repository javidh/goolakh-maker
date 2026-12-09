## Box squat (bodyweight): feet shoulder-width in front of a bench, sit back then down until the glutes lightly touch
## the bench, arms reach forward for balance, stand up by pushing the floor away. Knees follow the toes.
extends Exercise

const BENCH_TOP := 0.43


func _init() -> void:
	view = "side"
	cam = {"azimuth": 20.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.45, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.05, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	# bench behind the heels; the glutes reach its front half at the bottom
	root.add_child(Props.flat_bench(-0.78, -0.12, BENCH_TOP))


func pose(u: float) -> Dictionary:
	# hips back first, then down: x leads early in the descent
	var back := sin(clampf(u * 1.3, 0.0, 1.0) * PI * 0.5)
	var lean := r(lerpf(3.0, 30.0, u))
	var p := {
		"pelvis": Vector3(lerpf(-0.02, -0.24, back), lerpf(0.935, BENCH_TOP + Mannequin.SEAT_DROP + 0.01, u), 0),
		"pelvis_pitch": lean,
		"lumbar_pitch": lean,
		"thorax_pitch": lean,
		"head_pitch": lean * 0.4,
	}
	feet(p, 0.0, 0.17, 12.0)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	var a := r(lerpf(-82.0, 0.0, u))  # arms from hanging to straight forward at shoulder height
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		p["hand_" + s] = sh + Vector3(cos(a), sin(a), 0) * reach + Vector3(0, 0, sg * lerpf(0.02, -0.04, u))
		p["elbow_pole_" + s] = Vector3(-0.4, -1.0, sg * 0.3)
	return p
