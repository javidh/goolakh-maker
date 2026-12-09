## Goblet squat: dumbbell vertical against the chest, feet a bit wider than shoulders with toes slightly out,
## sit down between the heels with a tall chest and flat back, whole foot down, elbows inside the knees.
extends Exercise

var db: Node3D


func _init() -> void:
	view = "side"
	cam = {"azimuth": 22.0, "elev": 6.0, "fov": 28.0}
	# stand, lower 2 s, brief pause, drive up 1 s, stand
	phases = [[0.45, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.05, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	db = Props.dumbbell(0.068, 0.075, 0.13)
	root.add_child(db)


func pose(u: float) -> Dictionary:
	var lean := r(lerpf(4.0, 33.0, u))
	var p := {
		"pelvis": Vector3(lerpf(-0.02, -0.13, u), lerpf(0.935, 0.47, u), 0),
		"pelvis_pitch": lean,
		"lumbar_pitch": lean,
		"thorax_pitch": lean * 0.97,
		"head_pitch": lean * 0.45,
	}
	feet(p, 0.0, 0.21, 22.0)
	var t := Mannequin.torso(p)
	var c := _db_centre(t)
	var ax := _db_axis(t)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + ax * 0.03 + t.bth.z * (sg * 0.05) + t.bth.x * 0.012
		p["hand_dir_" + s] = (ax * 0.6 + t.bth.x * 0.5 - t.bth.z * sg * 0.6).normalized()
		p["elbow_pole_" + s] = t.bth.x * 0.5 - t.bth.y - t.bth.z * (sg * 0.15)
	return p


func update(_u: float, j: Dictionary) -> void:
	var c := _db_centre(j)
	db.transform = Transform3D(Look.frame(j.bth.x, _db_axis(j)), c)


func _db_centre(t: Dictionary) -> Vector3:
	return t.neck - t.bth.y * 0.11 + t.bth.x * (Mannequin.CHEST_D + 0.05)


func _db_axis(t: Dictionary) -> Vector3:
	return (Vector3.UP + t.bth.y).normalized()
