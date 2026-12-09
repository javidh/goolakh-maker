## Barbell bench press: eyes under the bar, grip a bit wider than the shoulders, shoulder blades pinched, feet planted;
## the bar lowers to the lower chest, touches lightly, and presses up and slightly back over the shoulders (a gentle J).
extends Exercise

const DBB := preload("res://exercises/dumbbell-bench-press.gd")
const PAD := 0.43
const PEL_X := 0.22

var bar: Node3D
var top_c: Vector3
var bottom_c: Vector3


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 42.0, "elev": 26.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.1, 1.0, 0.0], [0.3, 0.0, 0.0]]
	var t := Mannequin.torso(DBB.lying(PEL_X, PAD))
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP
	var half := Mannequin.SH_W + 0.09
	top_c = sh + Vector3(0.0, sqrt(reach * reach - pow(half - Mannequin.SH_W, 2)) - 0.03, 0)  # over the shoulders
	var chest_y: float = t.pos.spine_03.y + Mannequin.CHEST_D
	bottom_c = Vector3(sh.x + 0.16, chest_y + 0.012, 0)  # touching the lower chest


func build(root: Node3D) -> void:
	root.add_child(Props.flat_bench(-0.82, 0.42, PAD))
	# bench uprights at the head end (J-hooks), safety arms running toward the feet just below chest height
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var steel := Look.mat(Look.STEEL, 0.7, 0.3)  # matte: no specular bloom
	var up_x := top_c.x - 0.28
	for z in [-0.56, 0.56]:
		Props.box(root, Vector3(0.07, top_c.y + 0.12, 0.07), Vector3(up_x, (top_c.y + 0.12) * 0.5, z), frame)
		Props.box(root, Vector3(0.40, 0.05, 0.08), Vector3(up_x, 0.025, z), frame)
		Props.box(root, Vector3(0.10, 0.03, 0.05), Vector3(up_x + 0.06, top_c.y - 0.03, z), steel)  # J-hook
		Props.box(root, Vector3(0.55, 0.04, 0.05), Vector3(up_x + 0.3, bottom_c.y - 0.05, z * 0.97), steel)  # safety arm
	bar = Props.barbell(1)
	root.add_child(bar)


func _bar(u: float) -> Vector3:
	# J path: straight down-and-forward on the way down mostly, the curve sits near the top
	var c := top_c.lerp(bottom_c, u)
	c.x = lerpf(top_c.x, bottom_c.x, pow(u, 0.6))
	return c


func pose(u: float) -> Dictionary:
	var p := DBB.lying(PEL_X, PAD)
	DBB.bench_feet(p, PEL_X)
	var c := _bar(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0, sg * (Mannequin.SH_W + 0.09))
		p["elbow_pole_" + s] = Vector3(0.55, -0.7, sg * 1.0)  # elbows ~50° from the body
	return p


func update(u: float, _j: Dictionary) -> void:
	bar.position = _bar(u)
