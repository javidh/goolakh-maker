## Machine shoulder press: seated, back flat on the upright pad, handles at shoulder height; press overhead until the
## arms are almost straight, lower slowly to shoulder height. Ribs down, back stays on the pad.
## Built here: seat, upright back pad, two lever arms pivoting behind the pad (handles move up on an arc, slightly
## back), a weight stack behind that lifts with the press.
extends Exercise

const SEAT_TOP := 0.47
const RECLINE := 5.0

var machine: Node3D
var levers: Array[MeshInstance3D] = []
var grips: Array[Node3D] = []
var pivot := Vector3.ZERO
var rad := 0.0
var a0 := 0.0
var a1 := 0.0
var hand_z := 0.0
var lever_z := 0.0
var stack: Node3D


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 45.0, "elev": 3.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys(0.0))
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP
	hand_z = Mannequin.SH_W + 0.22
	lever_z = hand_z + 0.13
	var start := sh + Vector3(0.06, 0.25, 0)               # grips at ear height: upper arms ~level, forearms vertical
	pivot = sh + Vector3(-0.95, -0.1, 0)
	rad = Vector2(start.x - pivot.x, start.y - pivot.y).length()
	a0 = atan2(start.y - pivot.y, start.x - pivot.x)
	# top: furthest point on the arc the arms reach with soft elbows
	var lo := a0
	var hi := PI * 0.5
	for i in 40:
		var m := (lo + hi) * 0.5
		var hp := pivot + Vector3(cos(m), sin(m), 0) * rad
		var d := Vector3(hp.x - sh.x, hp.y - sh.y, hand_z - Mannequin.SH_W).length()
		if d < reach - 0.035:
			lo = m
		else:
			hi = m
	a1 = lo


func _keys(u: float) -> Dictionary:
	return {
		"pelvis": Vector3(0, SEAT_TOP + Mannequin.SEAT_DROP, 0),
		"pelvis_pitch": r(-RECLINE), "head_pitch": r(-2.0), "scap_up": 0.02 * u,
	}


func _handle(u: float) -> Vector3:
	var a := lerpf(a0, a1, u)
	return pivot + Vector3(cos(a), sin(a), 0) * rad


func build(root: Node3D) -> void:
	machine = Node3D.new()
	root.add_child(machine)
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var t := Mannequin.torso(_keys(0.0))
	var back: Vector3 = t.pos.spine_03 - t.bth.x * Mannequin.BACK_D
	Props.box(machine, Vector3(0.40, 0.08, 0.34), Vector3(0.06, SEAT_TOP - 0.04, 0), pad)
	Props.box(machine, Vector3(0.07, SEAT_TOP - 0.08, 0.07), Vector3(0.06, (SEAT_TOP - 0.08) * 0.5, 0), frame)
	var up := Vector3(-sin(r(RECLINE)), cos(r(RECLINE)), 0)
	var nrm := Vector3(cos(r(RECLINE)), sin(r(RECLINE)), 0)
	var pad_c := back + up * ((SEAT_TOP + 0.42) - back.y) / up.y - nrm * 0.04
	Props.box(machine, Vector3(0.08, 0.78, 0.34), pad_c, pad, Look.frame(nrm, up))
	Props.box(machine, Vector3(1.4, 0.04, 0.7), Vector3(-0.3, 0.02, 0), pad)
	for z in [-lever_z - 0.05, lever_z + 0.05]:
		Props.box(machine, Vector3(0.08, pivot.y + 0.05, 0.08), Vector3(pivot.x, (pivot.y + 0.05) * 0.5, z), frame)
	Props.box(machine, Vector3(0.09, 0.09, 2 * lever_z + 0.18), pivot, frame)
	stack = Props.stack(machine, pivot.x - 0.3)
	Props.box(machine, Vector3(0.08, 2.0, 0.08), Vector3(pivot.x - 0.47, 1.0, 0), frame)
	for s in [-1.0, 1.0]:
		var lv := Props.box(machine, Vector3(1, 1, 1), Vector3.ZERO, frame)
		levers.append(lv)
		var g := Node3D.new()
		machine.add_child(g)
		var grip := Props.cyl(g, 0.017, 0.13, Look.mat(Look.ACCENT, 0.7))
		grip.basis = Basis(Vector3.RIGHT, PI / 2)             # horizontal, palms forward
		var conn := Props.box(g, Vector3(1, 1, 1), Vector3.ZERO, frame)
		Look.span(conn, Vector3(0, 0, s * 0.06), Vector3(0, 0, s * (lever_z - hand_z)), 0.04)
		grips.append(g)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	feet(p, 0.44, 0.25, 12.0, 0.6)
	var h := _handle(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = h + Vector3(0, 0, sg * hand_z)
		p["elbow_pole_" + s] = Vector3(0.35, -0.45, sg * 1.0)  # elbows out, under the hands
	return p


func update(u: float, _j: Dictionary) -> void:
	var h := _handle(u)
	for i in 2:
		var sg := -1.0 if i == 0 else 1.0
		grips[i].position = h + Vector3(0, 0, sg * hand_z)
		Look.span(levers[i], Vector3(pivot.x, pivot.y, sg * lever_z), h + Vector3(0, 0, sg * lever_z), 0.06)
	stack.position = Vector3(0, u * 0.3, 0)
