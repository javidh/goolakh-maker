## Incline dumbbell press: bench at about 30°, shoulder blades back; the dumbbells lower to the upper chest (elbows
## ~45° from the body, no bounce), then press up and slightly together over the upper chest.
extends Exercise

const SEAT_TOP := 0.47
const INCLINE := 30.0

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 45.0, "elev": 18.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.1, 1.0, 0.0], [0.3, 0.0, 0.0]]


func _keys() -> Dictionary:
	var back := -(90.0 - INCLINE)
	return {
		"pelvis": Vector3(0, SEAT_TOP + Mannequin.SEAT_DROP, 0),
		"pelvis_pitch": r(back + 18.0), "lumbar_pitch": r(back + 4.0), "thorax_pitch": r(back), "head_pitch": r(back + 25.0),
		"scap_fwd": -0.015,
	}


func build(root: Node3D) -> void:
	var t := Mannequin.torso(_keys())
	var back_point: Vector3 = t.pos.spine_03 - t.bth.x * Mannequin.BACK_D
	root.add_child(Props.bench(SEAT_TOP, Vector2(-0.12, 0.28), INCLINE, back_point))
	for i in 2:
		var d := Props.dumbbell(0.062, 0.07, 0.13)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	var p := _keys()
	feet(p, 0.5, 0.27, 14.0, 0.6)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var top: Vector3 = sh + Vector3.UP * (reach - 0.035) + t.bth.z * (sg * 0.02)  # slightly together, heads not touching
		var bottom: Vector3 = sh + t.bth.x * 0.17 - t.bth.y * 0.05 + t.bth.z * (sg * 0.1)
		var hand: Vector3 = top.lerp(bottom, u)
		hand += t.bth.z * (sg * 0.03 * sin(u * PI))
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = -t.bth.x * 0.6 - t.bth.y * 0.7 + t.bth.z * sg
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), j["hand_l" if i == 0 else "hand_r"])
