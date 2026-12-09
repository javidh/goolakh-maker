## Machine chest press: seated, back against the pad, feet flat, handles at mid-chest; push forward on the lever path
## until the arms are straight but not locked, return slowly to the stretch. Elbows ~45°, shoulders down and back.
## The machine is built here: seat, back pad, two lever arms hanging from a high pivot (outside the arms, so they
## don't hide the body from the front three-quarter camera), a weight stack behind that lifts with the press.
extends Exercise

const SEAT_TOP := 0.47
const RECLINE := 8.0
const LEVER_Z := 0.5          # lever arms run outside the elbows
const R := 0.95               # lever length (pivot to handle)

var machine: Node3D
var levers: Array[MeshInstance3D] = []
var grips: Array[Node3D] = []
var pivot := Vector3.ZERO
var a0 := 0.0                 # lever angle at the stretch / at lockout (from vertical, + toward the front)
var a1 := 0.0
var hand_z := 0.0
var stack: Node3D


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 45.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP
	hand_z = Mannequin.SH_W + 0.04
	var y := sh.y - 0.09                                  # handles at mid-chest
	var x0 := sh.x + Mannequin.CHEST_D * 0.6              # stretch: hands just in front of the chest line
	var x1 := sh.x + sqrt(pow(reach - 0.04, 2) - pow(0.09, 2) - pow(hand_z - Mannequin.SH_W, 2))  # soft lockout
	pivot = Vector3((x0 + x1) * 0.5, y + R * cos(asin((x1 - x0) * 0.5 / R)), 0)
	a0 = asin((x0 - pivot.x) / R)
	a1 = asin((x1 - pivot.x) / R)


func _keys() -> Dictionary:
	return {
		"pelvis": Vector3(0, SEAT_TOP + Mannequin.SEAT_DROP, 0),
		"pelvis_pitch": r(-RECLINE), "head_pitch": r(-3.0), "scap_fwd": -0.01,
	}


func _handle(u: float) -> Vector3:
	var a := lerpf(a0, a1, u)
	return Vector3(pivot.x + R * sin(a), pivot.y - R * cos(a), 0)


func build(root: Node3D) -> void:
	machine = Node3D.new()
	root.add_child(machine)
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var t := Mannequin.torso(_keys())
	var back: Vector3 = t.pos.spine_03 - t.bth.x * Mannequin.BACK_D
	# seat + back pad (reclined with the torso) + base + post
	Props.box(machine, Vector3(0.40, 0.08, 0.34), Vector3(0.06, SEAT_TOP - 0.04, 0), pad)
	Props.box(machine, Vector3(0.07, SEAT_TOP - 0.08, 0.07), Vector3(0.06, (SEAT_TOP - 0.08) * 0.5, 0), frame)
	var up := Vector3(-sin(r(RECLINE)), cos(r(RECLINE)), 0)
	var nrm := Vector3(cos(r(RECLINE)), sin(r(RECLINE)), 0)
	var pad_c := back + up * ((SEAT_TOP + 0.38) - back.y) / up.y - nrm * 0.04
	Props.box(machine, Vector3(0.08, 0.70, 0.34), pad_c, pad, Look.frame(nrm, up))
	Props.box(machine, Vector3(1.5, 0.04, 0.6), Vector3(-0.15, 0.02, 0), pad)
	# frame behind the pad up to the pivot beam
	var bx := pad_c.x - 0.30
	for z in [-LEVER_Z - 0.06, LEVER_Z + 0.06]:
		Props.box(machine, Vector3(0.08, pivot.y + 0.08, 0.08), Vector3(bx, (pivot.y + 0.08) * 0.5, z), frame)
		var beam := Props.box(machine, Vector3(1, 1, 1), Vector3.ZERO, frame)
		Look.span(beam, Vector3(bx, pivot.y, z), Vector3(pivot.x + 0.06, pivot.y, z), 0.08)
	Props.box(machine, Vector3(0.10, 0.10, 2 * LEVER_Z + 0.2), Vector3(pivot.x, pivot.y, 0), frame)
	# weight stack behind the back pad
	stack = Props.stack(machine, bx - 0.28)
	Props.box(machine, Vector3(0.08, 2.05, 0.08), Vector3(bx - 0.45, 1.025, 0), frame)
	# levers and grips (placed every frame)
	for s in [-1.0, 1.0]:
		var lv := Props.box(machine, Vector3(1, 1, 1), Vector3.ZERO, frame)
		levers.append(lv)
		var g := Node3D.new()
		machine.add_child(g)
		var grip := Props.cyl(g, 0.017, 0.13, Look.mat(Look.ACCENT, 0.7))
		grip.position = Vector3.ZERO
		var conn := Props.box(g, Vector3(1, 1, 1), Vector3.ZERO, frame)
		Look.span(conn, Vector3(0, 0.075, 0), Vector3(0, 0.075, s * (LEVER_Z - hand_z)), 0.04)
		grips.append(g)


func pose(u: float) -> Dictionary:
	var p := _keys()
	feet(p, 0.44, 0.24, 12.0, 0.6)
	var h := _handle(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = h + Vector3(0, 0, sg * hand_z)
		p["hand_dir_" + s] = Vector3.UP
		p["elbow_pole_" + s] = Vector3(-0.35, -0.8, sg * 0.9)   # elbows ~45° from the body
	return p


func update(u: float, _j: Dictionary) -> void:
	var h := _handle(u)
	for i in 2:
		var sg := -1.0 if i == 0 else 1.0
		grips[i].position = h + Vector3(0, 0, sg * hand_z)
		Look.span(levers[i], Vector3(pivot.x, pivot.y, sg * LEVER_Z), h + Vector3(0, 0.075, sg * LEVER_Z), 0.06)
	stack.position = Vector3(0, (u) * 0.25, 0)
