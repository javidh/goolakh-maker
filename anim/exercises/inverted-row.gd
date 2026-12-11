## Inverted row: a bar set in the rack at about hip height, hanging under it with straight arms, hands a bit wider
## than the shoulders, heels on the floor and the body a straight plank; pull the chest to the bar with the elbows
## travelling toward the hips, lower until the arms are straight. Pivots at the heels; hips never sag.
extends Exercise

const BAR := Vector3(0.0, 0.95, 0)
const GRIP_Z := 0.29
const HEEL_Y := 0.075        # ankle joint above the floor with the heels down, toes up

var ankle_x := 1.2
var top_phi := 0.0
var bottom_phi := 0.0
var bb: Node3D


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": -25.0, "elev": 12.0, "fov": 28.0, "margin": 0.06}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	# feet placed so the chest touches the bar at the top
	for i in 30:
		top_phi = _solve_top()
		var t := Mannequin.torso(_body(top_phi))
		ankle_x += BAR.x - _chest(t).x
	top_phi = _solve_top()
	bottom_phi = _solve_reach(Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025)


## Supine straight body from the heels, rising toward the head (-X); phi = body angle above horizontal.
func _body(phi: float) -> Dictionary:
	var ankle := Vector3(ankle_x, HEEL_Y, 0)
	var d := Vector3(-cos(phi), sin(phi), 0)
	var hip := ankle + d * (Mannequin.THIGH + Mannequin.SHIN - 0.005)
	var pp := phi - PI / 2
	return {"pelvis": hip, "pelvis_pitch": pp, "lumbar_pitch": pp, "thorax_pitch": pp, "head_pitch": pp + r(6.0)}


func _chest(t: Dictionary) -> Vector3:
	return t.pos.spine_03 + t.bth.x * Mannequin.CHEST_D - t.bth.y * 0.03


func _solve_top() -> float:
	var lo := 0.0
	var hi := deg_to_rad(80.0)
	for i in 40:
		var m := (lo + hi) * 0.5
		var t := Mannequin.torso(_body(m))
		if _chest(t).y > BAR.y - 0.035:
			hi = m
		else:
			lo = m
	return (lo + hi) * 0.5


func _solve_reach(d: float) -> float:
	var lo := 0.0
	var hi := top_phi
	for i in 40:
		var m := (lo + hi) * 0.5
		var t := Mannequin.torso(_body(m))
		var sh: Vector3 = t.sh_r
		if sh.distance_to(BAR + Vector3(0, 0, GRIP_Z)) > d:
			lo = m
		else:
			hi = m
	return (lo + hi) * 0.5


func build(root: Node3D) -> void:
	# the rack's front uprights only (J-hooks under the bar): the rear posts would cross the body from this camera
	var rk := Node3D.new()
	rk.add_to_group("noframe")
	root.add_child(rk)
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	for z in [-0.72, 0.72]:
		Props.box(rk, Vector3(0.07, 2.1, 0.07), Vector3(BAR.x - 0.06, 1.05, z), frame)
		Props.box(rk, Vector3(0.6, 0.05, 0.08), Vector3(BAR.x - 0.2, 0.025, z), frame)
		Props.box(rk, Vector3(0.08, 0.04, 0.05), Vector3(BAR.x - 0.01, BAR.y - 0.035, z), steel)
	bb = Props.barbell(0)
	bb.position = BAR
	root.add_child(bb)


func pose(u: float) -> Dictionary:
	var p := _body(lerpf(bottom_phi, top_phi, u))
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(ankle_x, HEEL_Y, sg * 0.1)
		p["foot_fwd_" + s] = Vector3(0.25, 1, 0).normalized()    # heels down, toes up
		p["foot_up_" + s] = Vector3(-1, 0.25, 0).normalized()
		p["knee_pole_" + s] = Vector3(0, 1, 0)
		p["hand_" + s] = BAR + Vector3(0, -0.005, sg * GRIP_Z)
		p["elbow_pole_" + s] = Vector3(0.8, -1.0, sg * 0.5)     # elbows toward the hips
	return p
