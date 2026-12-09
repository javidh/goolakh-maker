## Cable triceps pushdown: standing close to a high pulley, slight forward lean, elbows pinned to the ribs, rope at
## chest height; push down until the arms are straight (rope ends spread a little), return slowly. Only the forearms move.
extends Exercise

const PULLEY := Vector3(0.44, 2.05, 0)
const TOWER_X := 0.66

var tower: Node3D
var rope: Array[MeshInstance3D] = []
var c0: Vector3


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 4.0, "fov": 28.0}  # pure side: the cable stays clear of the head
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	c0 = _centre(0.0)


func build(root: Node3D) -> void:
	tower = Props.cable_tower(TOWER_X, PULLEY)
	root.add_child(tower)
	var m := Look.mat(Look.ACCENT, 0.8)
	for i in 2:
		var c := Props.cyl(root, 0.014, 1.0, m, 10)
		rope.append(c)


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(-0.02, 0.935, 0), "pelvis_pitch": r(6.0), "lumbar_pitch": r(9.0), "thorax_pitch": r(10.0), "head_pitch": r(6.0)}
	feet(p, 0.02, 0.13, 8.0)
	return p


func _elbow(t: Dictionary, s: String) -> Vector3:
	var sg := -1.0 if s == "l" else 1.0
	var sh: Vector3 = t["sh_" + s]
	return sh + Mannequin.UPPER * Vector3(0.12, -1.0, -sg * 0.05).normalized()


## Rope centre (between the hands) for progress u.
func _centre(u: float) -> Vector3:
	var t := Mannequin.torso(_keys())
	var e := (_elbow(t, "l") + _elbow(t, "r")) * 0.5
	var a := r(lerpf(100.0, 4.0, u))  # forearm angle from straight down: ~chest height -> straight
	return e + (Mannequin.FORE + Mannequin.GRIP - 0.012) * Vector3(sin(a), -cos(a), 0)


func _spread(u: float) -> float:
	return lerpf(0.06, 0.11, u)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	var c := _centre(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hand := c + Vector3(0, 0, sg * _spread(u))
		var elbow := _elbow(t, s)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = elbow - (t["sh_" + s] + hand) * 0.5 + Vector3(-0.03, 0, 0)
	return p


func update(u: float, _j: Dictionary) -> void:
	var c := _centre(u)
	var clip := c + (PULLEY - c).normalized() * 0.16
	for i in 2:
		var sg := -1.0 if i == 0 else 1.0
		Look.span(rope[i], clip, c + Vector3(0, -0.03, sg * _spread(u)), 1.0)
	Props.cable_to(tower, PULLEY, clip, (c0.y - c.y) * 0.5)
