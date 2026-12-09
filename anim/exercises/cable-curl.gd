## Cable curl: standing tall facing a low pulley, straight bar, palms up, elbows pinned at the sides; curl to the
## shoulders and lower slowly until the arms are straight. No swing.
extends Exercise

const PULLEY := Vector3(0.62, 0.14, 0)
const TOWER_X := 0.82

var tower: Node3D
var bar: Node3D
var h0: Vector3


func _init() -> void:
	view = "side"
	cam = {"azimuth": 20.0, "elev": 4.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	h0 = _hands(0.0)


func build(root: Node3D) -> void:
	tower = Props.cable_tower(TOWER_X, PULLEY)
	root.add_child(tower)
	bar = Props.bar(0.5)
	root.add_child(bar)


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.94, 0), "pelvis_pitch": r(1.0), "head_pitch": r(2.0)}
	feet(p, 0.03, 0.13, 8.0)
	return p


## Bar centre for progress u (hands are 0.17 m either side).
func _hands(u: float) -> Vector3:
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var elbow := sh + Mannequin.UPPER * Vector3(0.08, -1.0, 0).normalized()
	var a := r(lerpf(8.0, 138.0, u))
	return elbow + (Mannequin.FORE + Mannequin.GRIP - 0.004) * Vector3(sin(a), -cos(a), 0)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	var c := _hands(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var hand := c + Vector3(0, 0, sg * 0.17)
		var elbow := Vector3(sh.x + Mannequin.UPPER * 0.08, sh.y - Mannequin.UPPER, sh.z - sg * 0.02)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = elbow - (sh + hand) * 0.5 + Vector3(-0.03, 0, 0)
	return p


func update(u: float, _j: Dictionary) -> void:
	var c := _hands(u)
	bar.position = c
	Props.cable_to(tower, PULLEY, c, c.distance_to(PULLEY) * 0.5 - h0.distance_to(PULLEY) * 0.5)
