## Reverse dumbbell fly: hinged forward to about 45 degrees, back flat, knees soft, light dumbbells hanging below the
## chest; raise the arms out wide to the sides (elbows slightly bent, pinkies leading) until level with the back,
## lower slowly. Torso stays still; arms go out, not back (no rowing).
extends Exercise

var db: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": -35.0, "elev": 28.0, "fov": 28.0}   # behind the right shoulder, above: rear delts and upper back
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.045, 0.055, 0.12)
		root.add_child(d)
		db.append(d)


func _keys() -> Dictionary:
	var lean := r(48.0)
	var p := {"pelvis": Vector3(-0.17, 0.84, 0), "pelvis_pitch": lean * 0.9, "lumbar_pitch": lean,
		"thorax_pitch": lean, "head_pitch": r(32.0)}
	feet(p, 0.0, 0.14, 10.0, 0.3)
	return p


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	var a := r(lerpf(8.0, 80.0, u))   # arm angle out from hanging straight down
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.05   # a soft, fixed elbow bend
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		# out to the side, in the plane across the shoulders (a touch toward the head), not back toward the hips
		var dir := Vector3(0.12, -cos(a), sg * sin(a)).normalized()
		p["hand_" + s] = sh + dir * reach
		p["elbow_pole_" + s] = Vector3(-0.3, 1.0, sg * 0.3)   # elbows point up and back
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		# neutral grip turning slightly pinky-up: handle mostly front to back
		db[i].transform = Transform3D(Look.frame(Vector3.BACK, Vector3(1, 0.15 * (1 if i == 0 else -1), 0)).orthonormalized(), j["hand_l" if i == 0 else "hand_r"])
