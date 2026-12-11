## Band lateral raise: standing on the middle of a band, an end in each hand at the sides, elbows slightly bent and
## kept there; raise the arms out to the sides, elbows leading, to shoulder level, lower slowly. No shrug, no swing.
extends Exercise

const FOOT_X := 0.0
const REST := 0.6

var strands: Array[MeshInstance3D] = []
var handles: Array[Node3D] = []


func _init() -> void:
	view = "front"
	cam = {"azimuth": 80.0, "elev": 6.0, "fov": 28.0}   # front, 10° off-axis
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		strands.append(PropsBands.band(root))
		handles.append(PropsBands.handle(root))
	var mid := PropsBands.band(root)
	PropsBands.band_span(mid, Vector3(FOOT_X + 0.04, 0.012, -0.22), Vector3(FOOT_X + 0.04, 0.012, 0.22), 0.44)


func pose(u: float) -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.935, 0), "pelvis_pitch": r(1.0), "head_pitch": r(0.0)}
	feet(p, FOOT_X, 0.15, 10.0)
	var t := Mannequin.torso(p)
	var a := r(lerpf(12.0, 86.0, u))
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var ua := Vector3(0.2, -cos(a), sg * sin(a)).normalized()
		var elbow := sh + ua * Mannequin.UPPER
		var fa := (ua + Vector3(0.32, -0.12, 0)).normalized()
		p["hand_" + s] = elbow + fa * (Mannequin.FORE + Mannequin.GRIP - 0.003)
		p["elbow_pole_" + s] = Vector3(-0.4, 0.3, sg * 0.4) if u > 0.3 else Vector3(-1, 0, sg * 0.3)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		var sg := -1.0 if i == 0 else 1.0
		var h: Vector3 = j["hand_l" if i == 0 else "hand_r"]
		handles[i].transform = Transform3D(Look.frame(Vector3.BACK, Vector3.RIGHT), h)  # neutral grip, front to back
		var foot := Vector3(FOOT_X + 0.04, 0.015, sg * 0.22)
		PropsBands.band_span(strands[i], foot, h + (foot - h).normalized() * 0.03, REST)
