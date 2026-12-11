## Straight-arm pulldown: a straight bar on a high pulley, a step back, a small hinge (~25°) with soft knees, arms
## straight with the bar at eye level; sweep the bar down in an arc to the thighs, arms straight the whole way
## (pull with the armpits), return slowly to eye level. Torso and elbows stay fixed.
extends Exercise

const TOWER_X := 1.15
const GRIP_Z := 0.24

var tower: Node3D
var bar: Node3D
var pulley := Vector3.ZERO
var a0 := 0.0
var a1 := 0.0
var c0 := Vector3.ZERO


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": 15.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	pulley = Vector3(TOWER_X - 0.28, 2.15, 0)
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = t.sh_r
	var eye: float = t.neck_top.y + 0.06
	var R := _reach()
	var dz := GRIP_Z - Mannequin.SH_W
	var rr := sqrt(R * R - dz * dz)
	# start: bar at eye level; end: bar touching the front of the thighs
	a0 = PI - acos(clampf((eye - sh.y) / rr, -1.0, 1.0))   # angle from straight down, forward
	var thigh: Vector3 = t.pel + Vector3(0.12, -0.17, 0)
	a1 = atan2(thigh.x - sh.x, sh.y - thigh.y)
	c0 = _bar(0.0)


static func _reach() -> float:
	return Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025


func build(root: Node3D) -> void:
	tower = Props.cable_tower(TOWER_X, pulley)
	root.add_child(tower)
	bar = Props.bar(0.62)
	root.add_child(bar)


func _keys() -> Dictionary:
	var lean := r(24.0)
	var p := {"pelvis": Vector3(-0.1, 0.915, 0), "pelvis_pitch": lean * 0.9, "lumbar_pitch": lean, "thorax_pitch": lean, "head_pitch": r(14.0)}
	feet(p, 0.0, 0.14, 8.0, 0.3)
	return p


func _bar(u: float) -> Vector3:
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var R := _reach()
	var rr := sqrt(R * R - pow(GRIP_Z - Mannequin.SH_W, 2))
	var a := lerpf(a0, a1, u)
	return sh + rr * Vector3(sin(a), -cos(a), 0)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var c := _bar(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0, sg * GRIP_Z)
		p["elbow_pole_" + s] = Vector3(-1.0, 0.0, sg * 0.4)   # elbows soft, pointing back
	return p


func update(_u: float, _j: Dictionary) -> void:
	var c := _bar(_u)
	bar.position = c
	var clip := c + (pulley - c).normalized() * 0.03
	Props.cable_to(tower, pulley, clip, (c.distance_to(pulley) - c0.distance_to(pulley)) * 0.3)
