## Band lat pulldown: a band anchored high in a closed door, kneeling tall facing it a little way back, arms up and
## straight toward the anchor, hands wider than the shoulders; pull the shoulders down first, then the elbows down to
## the ribs, chest up; return slowly to straight arms. Torso stays tall (small lean back at most), no shrug.
extends Exercise

const DOOR_X := 0.95
const KNEE_X := 0.0
const GRIP_Z := 0.3

var door: Node3D
var strands: Array[MeshInstance3D] = []
var handles: Array[Node3D] = []
var anchor := Vector3.ZERO
var top := Vector3.ZERO
var low := Vector3.ZERO
var rest := 0.0


func _init() -> void:
	Mannequin._measure()
	view = "three-quarter"
	cam = {"azimuth": -35.0, "elev": 8.0, "fov": 28.0}   # from behind the right shoulder: lats
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	anchor = Vector3(DOOR_X - 0.03, 1.98, 0)
	var t := Mannequin.torso(_keys(0.0))
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var R := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	var dz := GRIP_Z - Mannequin.SH_W
	var rr := sqrt(R * R - dz * dz)
	var d := (anchor - sh)
	d.z = 0
	top = sh + d.normalized() * rr       # arms straight, pointing at the anchor
	low = Vector3(t.neck.x + Mannequin.CHEST_D + 0.05, sh.y - 0.06, 0)   # hands just in front of the upper chest
	rest = top.distance_to(anchor) * 0.8


func _keys(u: float) -> Dictionary:
	var lean := r(-6.0)
	return {"pelvis": Vector3(KNEE_X, 0.06 + Mannequin.THIGH - 0.01, 0), "pelvis_pitch": r(-2.0), "lumbar_pitch": lean,
		"thorax_pitch": lean, "head_pitch": r(-4.0), "scap_up": lerpf(0.015, -0.005, clampf(u * 3.0, 0.0, 1.0))}


func build(root: Node3D) -> void:
	var m := Props.mat(-0.7, 0.4)
	m.add_to_group("noframe")
	root.add_child(m)
	door = PropsBands.door(DOOR_X, anchor.y)
	root.add_child(door)
	for i in 2:
		strands.append(PropsBands.band(root))
		handles.append(PropsBands.handle(root))


func _c(u: float) -> Vector3:
	# shoulders down first (first fifth), then the elbows drive down
	return top.lerp(low, u)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	var c := _c(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		# kneeling tall: knees on the mat under the hips, shins back, tops of the feet flat
		var knee := Vector3(KNEE_X + 0.02, 0.012 + 0.055, sg * 0.13)
		p["ankle_" + s] = knee + Vector3(-Mannequin.SHIN + 0.002, 0.005, 0)
		p["foot_fwd_" + s] = Vector3(-1, -0.08, 0).normalized()
		p["foot_up_" + s] = Vector3(-0.08, -1, 0).normalized()
		p["knee_pole_" + s] = Vector3(1, -0.2, sg * 0.05)
		p["hand_" + s] = c + Vector3(0, 0, sg * GRIP_Z)
		p["elbow_pole_" + s] = Vector3(-0.5, -0.4, sg * 1.0)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		var h: Vector3 = j["hand_l" if i == 0 else "hand_r"]
		handles[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), h)   # palms forward, across
		PropsBands.band_span(strands[i], anchor, h + (anchor - h).normalized() * 0.03, rest)
