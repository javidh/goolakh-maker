## Dumbbell bench press: lying on a flat bench, feet planted, shoulder blades pinched; dumbbells lower to the sides
## of the chest (level with it, upper arms just below the bench line, elbows ~45° from the body), press back up.
extends Exercise

const PAD := 0.43           # bench top
const PEL_X := 0.22         # hips on the bench, head toward -X

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 42.0, "elev": 26.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.1, 1.0, 0.0], [0.3, 0.0, 0.0]]


func build(root: Node3D) -> void:
	root.add_child(Props.flat_bench(-0.82, 0.42, PAD))
	for i in 2:
		var d := Props.dumbbell(0.062, 0.07, 0.13)
		root.add_child(d)
		db.append(d)


static func lying(pel_x: float, pad: float) -> Dictionary:
	return {
		"pelvis": Vector3(pel_x, pad + 0.095, 0),
		"pelvis_pitch": r(-90.0), "lumbar_pitch": r(-88.0), "thorax_pitch": r(-90.0), "head_pitch": r(-90.0),
		"scap_fwd": -0.015,   # shoulder blades pinched
	}


## Feet planted on the floor beside the bench end, knees up.
static func bench_feet(p: Dictionary, pel_x: float) -> void:
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(pel_x + 0.48, Mannequin.ANKLE_H, sg * 0.26)
		p["foot_fwd_" + s] = Vector3(1, 0, sg * 0.25).normalized()
		p["knee_pole_" + s] = Vector3(0.2, 1, sg * 0.12)


func pose(u: float) -> Dictionary:
	var p := lying(PEL_X, PAD)
	bench_feet(p, PEL_X)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		# top: pressed up over the chest, elbows soft; bottom: beside the chest, level with it, elbows below the
		# bench line and ~45° from the body (toward the hips)
		var top := sh + Vector3(0.07, reach - 0.03, 0.0)
		var bottom := sh + Vector3(0.12, 0.17, sg * 0.1)
		var hand := top.lerp(bottom, u)
		hand.z += sg * 0.03 * sin(u * PI)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = Vector3(0.7, -0.6, sg * 1.0)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), j["hand_l" if i == 0 else "hand_r"])
