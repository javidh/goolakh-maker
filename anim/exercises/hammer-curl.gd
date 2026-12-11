## Hammer curl: standing tall, a dumbbell in each hand, palms facing in (neutral grip), elbows pinned at the sides;
## curl both up thumbs first to the shoulders, lower slowly to straight arms. Elbows and body stay still.
extends Exercise

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 45.0, "elev": 4.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.058, 0.065, 0.12)
		root.add_child(d)
		db.append(d)


func _a(u: float) -> float:
	return r(lerpf(4.0, 138.0, u))  # forearm angle from hanging straight down, curling forward and up


func pose(u: float) -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.94, 0), "pelvis_pitch": r(2.0), "head_pitch": r(0.0)}
	feet(p, 0.03, 0.13, 8.0)
	var t := Mannequin.torso(p)
	var a := _a(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var elbow := sh + Mannequin.UPPER * Vector3(0.05, -1.0, sg * 0.12).normalized()
		# palms in: the forearm stays in its own sagittal plane (no turn out)
		var hand := elbow + (Mannequin.FORE + Mannequin.GRIP - 0.004) * Vector3(sin(a), -cos(a), sg * 0.06).normalized()
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = elbow - (sh + hand) * 0.5 + Vector3(-0.02, 0, 0)
	return p


## Neutral grip: the handle runs across the forearm in the sagittal plane (front to back when hanging), so the
## thumb end leads up.
func update(u: float, j: Dictionary) -> void:
	var a := _a(u)
	var along := Vector3(cos(a), sin(a), 0)
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.BACK, along).orthonormalized(), j["hand_l" if i == 0 else "hand_r"])
