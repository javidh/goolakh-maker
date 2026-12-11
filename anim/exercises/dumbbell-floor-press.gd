## Dumbbell floor press: lying on the floor, knees bent and feet flat, dumbbells straight up over the chest; lower
## until the upper arms rest on the floor (elbows ~45 degrees from the body), pause, press back up. Wrists straight.
extends Exercise

const MAT := 0.012
const SPINE_H := 0.085

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 42.0, "elev": 24.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.5, 1.0, 1.0], [1.1, 1.0, 0.0], [0.3, 0.0, 0.0]]


func build(root: Node3D) -> void:
	var m := Props.mat(-1.15, 0.75)
	m.add_to_group("noframe")
	root.add_child(m)
	for i in 2:
		var d := Props.dumbbell(0.062, 0.07, 0.13)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	var pp := r(-90.0)
	var p := {"pelvis": Vector3(0, MAT + SPINE_H, 0), "pelvis_pitch": pp, "lumbar_pitch": r(-88.0), "thorax_pitch": pp,
		"head_pitch": pp, "scap_fwd": -0.012}
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		# knees bent, feet flat on the floor
		p["ankle_" + s] = Vector3(0.38, MAT + Mannequin.ANKLE_H, sg * 0.14)
		p["foot_fwd_" + s] = Vector3(1, 0, sg * 0.1).normalized()
		p["knee_pole_" + s] = Vector3(0.2, 1, sg * 0.1)
		var sh: Vector3 = t["sh_" + s]
		var top := sh + Vector3(0.06, reach - 0.03, 0.0)
		# bottom: upper arm on the floor at ~45 degrees from the body, forearm vertical
		var ey := MAT + 0.045
		var h := sqrt(maxf(Mannequin.UPPER * Mannequin.UPPER - pow(sh.y - ey, 2), 0.0))
		var elbow := Vector3(sh.x + h * 0.6, ey, sh.z + sg * h * 0.8)
		var bottom := elbow + Vector3.UP * (Mannequin.FORE + Mannequin.GRIP - 0.004)
		var hand := top.lerp(bottom, u)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = Vector3(0.6, -0.8, sg * 0.8)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), j["hand_l" if i == 0 else "hand_r"])
