## Lat pulldown: seated, thighs snug under the knee pad, arms straight up on a bar a bit wider than the shoulders,
## slight lean back (~10 degrees); pull the bar down in front of the face to the upper chest, elbows down and back,
## return slowly to straight arms. Same lean throughout, no yanking.
extends Exercise

const SEAT_TOP := 0.47
const GRIP_Z := 0.33
const PULLEY_Y := 2.3
const TOWER_X := 0.95

var tower: Node3D
var bar: Node3D
var top: Vector3
var low: Vector3
var pulley: Vector3


func _init() -> void:
	Mannequin._measure()
	view = "three-quarter"
	cam = {"azimuth": -30.0, "elev": 4.0, "fov": 28.0}  # 60 degrees from straight behind, shoulder height
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	# the bar travels on one vertical line just in front of the face and the upper chest
	var x: float = t.neck.x + Mannequin.CHEST_D + 0.06
	var dx: float = x - sh.x
	var dz: float = GRIP_Z - Mannequin.SH_W
	top = Vector3(x, sh.y + sqrt(reach * reach - dx * dx - dz * dz), 0)
	low = Vector3(x, sh.y - 0.04, 0)
	pulley = Vector3(x, PULLEY_Y, 0)


func build(root: Node3D) -> void:
	var t := Mannequin.torso(_keys())
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var m := Node3D.new()
	root.add_child(m)
	# seat on a post from a floor beam that runs to the tower
	Props.box(m, Vector3(0.42, 0.07, 0.36), Vector3(0.02, SEAT_TOP - 0.035, 0), pad)
	Props.box(m, Vector3(0.07, SEAT_TOP - 0.07, 0.07), Vector3(0.02, (SEAT_TOP - 0.07) * 0.5, 0), frame)
	Props.box(m, Vector3(TOWER_X + 0.4, 0.05, 0.1), Vector3(TOWER_X * 0.5 + 0.1, 0.025, 0), frame)
	# knee pad: a roller across the top of the thighs, on a post in front of the knees
	var knee_x: float = t.hip_r.x + Mannequin.THIGH * 0.88
	var thigh_top: float = t.pel.y + 0.09
	for z in [-0.12, 0.12]:
		var roll := Props.cyl(m, 0.05, 0.2, pad)
		roll.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(knee_x - 0.03, thigh_top + 0.05, z * 1.2))
	Props.box(m, Vector3(0.05, thigh_top + 0.05, 0.05), Vector3(knee_x + 0.08, (thigh_top + 0.05) * 0.5, 0), frame)
	Props.box(m, Vector3(0.14, 0.04, 0.05), Vector3(knee_x + 0.02, thigh_top + 0.05, 0), frame)
	tower = Props.cable_tower(TOWER_X, pulley)
	root.add_child(tower)
	bar = Props.bar(1.15)
	root.add_child(bar)


func _keys() -> Dictionary:
	var lean := r(-10.0)
	return {"pelvis": Vector3(0, SEAT_TOP + Mannequin.SEAT_DROP, 0), "pelvis_pitch": lean * 0.5, "lumbar_pitch": lean,
		"thorax_pitch": lean, "head_pitch": r(-4.0)}


func _bar(u: float) -> Vector3:
	return top.lerp(low, u)


func pose(u: float) -> Dictionary:
	var p := _keys()
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(0.5, Mannequin.ANKLE_H, sg * 0.15)
		p["foot_fwd_" + s] = Vector3(1, 0, sg * 0.12).normalized()
		p["knee_pole_" + s] = Vector3(0.3, 1, sg * 0.1)
		p["hand_" + s] = _bar(u) + Vector3(0, 0, sg * GRIP_Z)
		p["elbow_pole_" + s] = Vector3(-0.5, -0.4, sg * 1.0)  # elbows out, then down toward the pockets
	return p


func update(u: float, _j: Dictionary) -> void:
	var c := _bar(u)
	bar.position = c
	Props.cable_to(tower, pulley, c, (top.y - c.y) * 0.5)
