## Cable chest fly: handles from two pulleys at shoulder height, a step forward into a split stance, slight forward
## lean, arms wide with a soft fixed elbow bend; hug the handles together in front of the chest, open slowly until the
## chest stretches (hands about in line with the body). The elbow angle never changes (a hug, not a press).
extends Exercise

const TOWER_Z := 1.05
const PULLEY_X := -0.25
const R := 0.56          # shoulder to hand with the soft elbow bend

var towers: Array[Node3D] = []
var handles: Array[Node3D] = []
var pulley_y := 0.0
var b_end := 0.0


func _init() -> void:
	Mannequin._measure()
	view = "front"
	cam = {"azimuth": 72.0, "elev": 8.0, "fov": 28.0, "margin": 0.04}   # front, 18° toward the right: chest and both towers
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	pulley_y = t.sh_r.y + 0.08
	b_end = acos((0.07 - Mannequin.SH_W) / R)   # hands meet ~0.07 either side of the mid-line


func build(root: Node3D) -> void:
	for sg in [-1.0, 1.0]:
		var tw := Props.cable_tower(PULLEY_X - 0.3, Vector3(PULLEY_X, pulley_y, sg * (TOWER_Z - 0.12)), sg * TOWER_Z)
		root.add_child(tw)
		towers.append(tw)
		handles.append(PropsBands.handle(root))


func _keys() -> Dictionary:
	var lean := r(14.0)
	var p := {"pelvis": Vector3(0, 0.915, 0), "pelvis_pitch": lean * 0.8, "lumbar_pitch": lean, "thorax_pitch": lean, "head_pitch": r(6.0)}
	# split stance: left foot forward
	p["ankle_l"] = Vector3(0.24, Mannequin.ANKLE_H, -0.12)
	p["ankle_r"] = Vector3(-0.26, Mannequin.ANKLE_H, 0.13)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["foot_fwd_" + s] = Vector3(1, 0, sg * 0.12).normalized()
		p["knee_pole_" + s] = Vector3(1, 0, sg * 0.1)
	return p


func _hand(t: Dictionary, s: String, u: float) -> Vector3:
	var sg := -1.0 if s == "l" else 1.0
	var b := lerpf(r(-4.0), b_end, u)   # horizontal angle: 0 = straight out to the side, + = toward the front
	var sh: Vector3 = t["sh_" + s]
	return sh + Vector3(R * sin(b), -0.12, sg * R * cos(b))


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = _hand(t, s, u)
		p["elbow_pole_" + s] = Vector3(-0.6, -0.3, sg * 0.8)   # elbows soft, pointing back/out
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		var sg := -1.0 if i == 0 else 1.0
		var h: Vector3 = j["hand_l" if i == 0 else "hand_r"]
		var cp := Vector3(PULLEY_X, pulley_y, sg * (TOWER_Z - 0.12))
		handles[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.UP), h)   # neutral, vertical grip
		var clip := h + (cp - h).normalized() * 0.04
		Props.cable_to(towers[i], cp, clip, maxf(0.0, (cp.distance_to(h) - 0.5) * 0.3))
