## Dumbbell shrug: standing tall, dumbbells at the sides with palms in, arms long; lift the shoulders straight up
## toward the ears, pause one second, lower slowly. No rolling, elbows stay straight.
extends Exercise

const LIFT := 0.06   # shoulder blades rise (m)

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": -38.0, "elev": 12.0, "fov": 26.0}  # rear three-quarter: the traps
	phases = [[0.3, 0.0, 0.0], [0.8, 0.0, 1.0], [1.0, 1.0, 1.0], [1.6, 1.0, 0.0], [0.3, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.066, 0.075, 0.13)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.935, 0), "pelvis_pitch": r(1.0), "lumbar_pitch": r(0.0), "thorax_pitch": r(0.0),
		"head_pitch": r(0.0), "scap_up": LIFT * u}
	feet(p, 0.03, 0.14, 8.0)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		p["hand_" + s] = sh + Vector3(0.0, -sqrt(reach * reach - 0.0025), sg * 0.05)  # straight down beside the thighs
		p["elbow_pole_" + s] = Vector3(-1, 0, sg * 0.4)
	return p


## Palms in: handles run front to back.
func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.UP, Vector3.RIGHT), j["hand_l" if i == 0 else "hand_r"])
