## Standing dumbbell shoulder press: feet hip-width, belly braced, glutes squeezed, dumbbells at shoulder height with
## palms forward and wrists over elbows; press straight up until the arms are straight (biceps by the ears), lower
## back to the shoulders. Ribs stay down: no lean back, the weights go up, not forward.
extends Exercise

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 48.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.062, 0.07, 0.13)
		root.add_child(d)
		db.append(d)


func _keys(u: float) -> Dictionary:
	return {"pelvis": Vector3(0, 0.935, 0), "pelvis_pitch": r(1.0), "lumbar_pitch": r(0.0), "thorax_pitch": r(-1.0),
		"head_pitch": r(0.0), "scap_up": lerpf(0.0, 0.03, u)}


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	feet(p, 0.03, 0.14, 8.0)
	var t := Mannequin.torso(p)
	var e := r(lerpf(-24.0, 80.0, u))   # upper arm angle above horizontal
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var out := Vector3(0.5, 0, sg * 0.866)  # scapular plane, ~30 degrees forward of the side
		var elbow := sh + Mannequin.UPPER * (cos(e) * out + sin(e) * Vector3.UP)
		var hand := elbow + Vector3.UP * (Mannequin.FORE + Mannequin.GRIP - 0.004)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = elbow - (sh + hand) * 0.5
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), j["hand_l" if i == 0 else "hand_r"])
