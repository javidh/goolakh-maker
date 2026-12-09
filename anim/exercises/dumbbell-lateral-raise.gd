## Dumbbell lateral raise: standing tall, light dumbbells at the sides, elbows slightly bent and kept there; the arms
## rise out to the sides, leading with the elbows, to shoulder level, then lower slowly. No shrug, no swing.
extends Exercise

var db: Array[Node3D] = []


func _init() -> void:
	view = "front"
	cam = {"azimuth": 80.0, "elev": 6.0, "fov": 28.0}   # front, 10° off-axis
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.05, 0.06, 0.12)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.935, 0), "pelvis_pitch": r(1.0), "head_pitch": r(0.0)}
	feet(p, 0.0, 0.15, 10.0)
	var t := Mannequin.torso(p)
	var a := r(lerpf(12.0, 88.0, u))                    # arm abduction from the side
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var ua := Vector3(0.2, -cos(a), sg * sin(a)).normalized()   # slightly forward of the body's side
		var elbow := sh + ua * Mannequin.UPPER
		# fixed slight bend: the forearm angles a little forward and down, so the elbow leads
		var fa := (ua + Vector3(0.32, -0.12, 0)).normalized()
		var hand := elbow + fa * (Mannequin.FORE + Mannequin.GRIP - 0.003)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = Vector3(-0.4, 0.3, sg * 0.4) if u > 0.3 else Vector3(-1, 0, sg * 0.3)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		var h: Vector3 = j["hand_l" if i == 0 else "hand_r"]
		# neutral grip: handle runs front to back
		db[i].transform = Transform3D(Look.frame(Vector3.BACK, Vector3.RIGHT), h)
