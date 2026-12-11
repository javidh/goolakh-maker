## Band triceps pushdown: a band anchored high in a closed door, standing close with a slight forward lean, elbows
## pinned to the ribs, hands at chest height; push the hands down until the arms are straight, squeeze, return slowly.
## Only the forearms move.
extends Exercise

const DOOR_X := 0.78

var door: Node3D
var strands: Array[MeshInstance3D] = []
var handles: Array[Node3D] = []
var anchor := Vector3.ZERO
var rest := 0.0


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": -30.0, "elev": 6.0, "fov": 28.0}   # side, from a little behind: the triceps
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	anchor = Vector3(DOOR_X - 0.03, 1.95, 0)
	var t := Mannequin.torso(_keys())
	rest = (_hand(t, "r", 0.0) - anchor).length() * 0.85


func build(root: Node3D) -> void:
	door = PropsBands.door(DOOR_X, anchor.y)
	root.add_child(door)
	for i in 2:
		strands.append(PropsBands.band(root))
		handles.append(PropsBands.handle(root))


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(-0.04, 0.935, 0), "pelvis_pitch": r(6.0), "lumbar_pitch": r(9.0), "thorax_pitch": r(10.0), "head_pitch": r(6.0)}
	feet(p, 0.0, 0.13, 8.0)
	return p


func _elbow(t: Dictionary, s: String) -> Vector3:
	var sg := -1.0 if s == "l" else 1.0
	var sh: Vector3 = t["sh_" + s]
	return sh + Mannequin.UPPER * Vector3(0.12, -1.0, -sg * 0.05).normalized()


func _hand(t: Dictionary, s: String, u: float) -> Vector3:
	var sg := -1.0 if s == "l" else 1.0
	var a := r(lerpf(100.0, 4.0, u))
	return _elbow(t, s) + (Mannequin.FORE + Mannequin.GRIP - 0.012) * Vector3(sin(a), -cos(a), 0) + Vector3(0, 0, -sg * 0.03)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var hand := _hand(t, s, u)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = _elbow(t, s) - (t["sh_" + s] + hand) * 0.5 + Vector3(-0.03, 0, 0)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		var h: Vector3 = j["hand_l" if i == 0 else "hand_r"]
		handles[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), h)   # palms down, across
		PropsBands.band_span(strands[i], anchor, h + (anchor - h).normalized() * 0.03, rest)
