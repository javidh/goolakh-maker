## Face pull: a rope on a cable pulley at face height, a step back with the arms straight; pull the rope toward the
## forehead, elbows high and out, pulling the rope apart so the hands finish beside the ears; return slowly. Body
## stays tall, no leaning back.
extends Exercise

const TOWER_X := 1.25

var tower: Node3D
var rope: Array[MeshInstance3D] = []
var pulley := Vector3.ZERO
var start := Vector3.ZERO     # rope centre at the start (arms straight)
var c0 := Vector3.ZERO


func _init() -> void:
	Mannequin._measure()
	view = "three-quarter"
	cam = {"azimuth": -40.0, "elev": 10.0, "fov": 28.0}   # behind the right shoulder: rear delts and upper back
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var face_y: float = t.neck_top.y + 0.04
	pulley = Vector3(TOWER_X - 0.25, face_y + 0.02, 0)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	var dy: float = face_y - 0.04 - sh.y
	start = Vector3(sh.x + sqrt(reach * reach - dy * dy - pow(Mannequin.SH_W - 0.06, 2)), face_y - 0.04, 0)


func build(root: Node3D) -> void:
	tower = Props.cable_tower(TOWER_X, pulley)
	root.add_child(tower)
	rope = PropsBands.rope(root)


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.93, 0), "pelvis_pitch": r(2.0), "lumbar_pitch": r(1.0), "thorax_pitch": r(0.0), "head_pitch": r(0.0)}
	# staggered stance for balance: left foot a half step forward
	p["ankle_l"] = Vector3(0.16, Mannequin.ANKLE_H, -0.13)
	p["ankle_r"] = Vector3(-0.12, Mannequin.ANKLE_H, 0.13)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["foot_fwd_" + s] = Vector3(1, 0, sg * 0.15).normalized()
		p["knee_pole_" + s] = Vector3(1, 0, sg * 0.15)
	return p


## Hand (rope end) for side s at progress u: from together in front to beside the ear.
func _hand(t: Dictionary, s: String, u: float) -> Vector3:
	var sg := -1.0 if s == "l" else 1.0
	var a := start + Vector3(0, 0, sg * 0.06)
	var ear: Vector3 = Vector3(t.neck_top.x + 0.06, t.neck_top.y + 0.02, sg * 0.2)
	var k := ease_io(u)
	var h := a.lerp(ear, u)
	h.z = lerpf(a.z, ear.z, k)   # the rope opens mostly at the end (pull it apart)
	return h


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = _hand(t, s, u)
		p["elbow_pole_" + s] = Vector3(-0.2, 0.15, sg * 1.0)   # elbows high and out to the sides
		p["grip_" + s] = 0.9
	return p


func update(u: float, j: Dictionary) -> void:
	var hl: Vector3 = j["hand_l"]
	var hr: Vector3 = j["hand_r"]
	var c := (hl + hr) * 0.5
	var clip := c + (pulley - c).normalized() * 0.2
	PropsBands.rope_place(rope, clip, hl + Vector3(0, -0.02, 0), hr + Vector3(0, -0.02, 0))
	var c00 := start
	Props.cable_to(tower, pulley, clip, (c00.distance_to(pulley) - c.distance_to(pulley)) * -0.5)
