## Seated dumbbell shoulder press: bench upright or one notch back, back against the pad, dumbbells at shoulder
## height with palms forward, wrists over elbows, press to straight arms overhead, lower back under control.
extends Exercise

const SEAT_TOP := 0.47
const RECLINE := 8.0  # degrees back from vertical ("one notch back")

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 48.0, "elev": 9.0, "fov": 28.0}
	# start at the shoulders, press 1.1 s, lock out briefly, lower 2 s, settle
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	var t := Mannequin.torso(_torso_keys(0.0))
	var back_point: Vector3 = t.pel - t.bth.x * Mannequin.BACK_D
	root.add_child(Props.bench(SEAT_TOP, Vector2(-0.17, 0.25), 90.0 - RECLINE, back_point))
	for i in 2:
		var d := Props.dumbbell(0.062, 0.07, 0.13)
		root.add_child(d)
		db.append(d)


func _torso_keys(u: float) -> Dictionary:
	var lean := r(-RECLINE)
	return {
		"pelvis": Vector3(0, SEAT_TOP + Mannequin.SEAT_DROP, 0),
		"pelvis_pitch": lean,
		"head_pitch": r(-2.0),
		"scap_up": lerpf(0.0, 0.03, u),
	}


func pose(u: float) -> Dictionary:
	var p := _torso_keys(u)
	feet(p, 0.44, 0.27, 15.0, 0.6)
	var t := Mannequin.torso(p)
	var e := r(lerpf(-24.0, 80.0, u))
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var out := Vector3(0.5, 0, sg * 0.866)  # scapular plane, ~30 degrees forward of the body's side
		var elbow := sh + Mannequin.UPPER * (cos(e) * out + sin(e) * Vector3.UP)
		var hand := elbow + Vector3.UP * (Mannequin.FORE + Mannequin.GRIP - 0.004)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = elbow - (sh + hand) * 0.5
	return p


## Dumbbells follow the fists: handle along Z (palms forward).
func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), j["hand_l" if i == 0 else "hand_r"])
