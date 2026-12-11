## Band row: a band anchored in a closed door at chest height, standing tall a step back so it is tight, arms straight
## in front, neutral grip; row the hands to the lower ribs, elbows close to the body and driving back, shoulder blades
## squeezed; return slowly to straight arms. No leaning back, no shrug.
extends Exercise

const DOOR_X := 1.2
const GRIP_Z := 0.14

var door: Node3D
var strands: Array[MeshInstance3D] = []
var handles: Array[Node3D] = []
var anchor := Vector3.ZERO
var front := Vector3.ZERO
var ribs := Vector3.ZERO
var rest := 0.0


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": -25.0, "elev": 8.0, "fov": 28.0}   # side, a little from behind: upper back and lats
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := _t(0.0)
	var sh: Vector3 = t.sh_r
	var R := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025
	var y: float = sh.y - 0.2
	front = Vector3(sh.x + sqrt(R * R - pow(y - sh.y, 2) - pow(Mannequin.SH_W - GRIP_Z, 2)), y, 0)
	ribs = Vector3(t.pos.spine_02.x + Mannequin.BELLY_D + 0.04, t.pos.spine_02.y + 0.06, 0)
	anchor = Vector3(DOOR_X - 0.03, y + 0.02, 0)
	rest = front.distance_to(anchor) * 0.8   # already tight at arm's length


func _t(u: float) -> Dictionary:
	return Mannequin.torso(_keys(u))


func _keys(u: float) -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.925, 0), "pelvis_pitch": r(2.0), "lumbar_pitch": r(1.0), "thorax_pitch": r(0.0),
		"head_pitch": r(0.0), "scap_fwd": lerpf(0.012, -0.015, u)}
	feet(p, 0.0, 0.14, 8.0, 0.2)
	return p


func build(root: Node3D) -> void:
	door = PropsBands.door(DOOR_X, front.y + 0.02)
	root.add_child(door)
	for i in 2:
		strands.append(PropsBands.band(root))
		handles.append(PropsBands.handle(root))


func _c(u: float) -> Vector3:
	return front.lerp(ribs, u)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	var c := _c(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0, sg * lerpf(GRIP_Z, Mannequin.SH_W + 0.02, u))
		p["elbow_pole_" + s] = Vector3(-1.0, -0.6, sg * 0.25)   # elbows back, close to the body
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		var h: Vector3 = j["hand_l" if i == 0 else "hand_r"]
		handles[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.UP), h)   # neutral grip, vertical
		PropsBands.band_span(strands[i], anchor, h + (anchor - h).normalized() * 0.03, rest)
