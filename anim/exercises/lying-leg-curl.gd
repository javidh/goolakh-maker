## Lying leg curl: face down on the angled bench, knees in line with the machine's pivot, roller pad just above the
## heels, hands on the grips, hips glued to the pad; curl the heels toward the glutes, lower slowly.
extends Exercise

const PAD_Y := 0.72          # top of the thigh pad
const TORSO_TILT := 12.0     # the bench angles down toward the head (hips highest)
const KNEE_X := -0.52        # knees just past the end of the thigh pad, on the pivot axis
const FLEX0 := 5.0
const FLEX1 := 120.0

var pel := Vector3.ZERO
var pivot := Vector3.ZERO
var lever: Node3D


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 10.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	Mannequin._measure()
	# prone: pitch +90 lays the trunk along +X face down; the hip front rests on the pad
	pel = Vector3(KNEE_X + Mannequin.THIGH * 0.995, PAD_Y + HIP_FRONT, 0)
	pivot = Vector3(KNEE_X, pel.y, 0)


const HIP_FRONT := 0.105    # spine line above the pad at the hips, lying face down


func _keys() -> Dictionary:
	var pp := r(90.0 + TORSO_TILT)
	return {"pelvis": pel, "pelvis_pitch": r(92.0), "lumbar_pitch": pp, "thorax_pitch": pp, "head_pitch": r(78.0)}


## The torso pad's top line runs from the hips to under the chest.
func _chest_point() -> Vector3:
	var t := Mannequin.torso(_keys())
	var c: Vector3 = t.neck - t.bth.y * 0.14 + t.bth.x * Mannequin.CHEST_D  # bth.x is the chest front (down, prone)
	return Vector3(c.x, c.y, 0)


func _pad_y(x: float) -> float:
	var c := _chest_point()
	return lerpf(PAD_Y, c.y, (x - pel.x) / (c.x - pel.x))


func _grip(sg: float) -> Vector3:
	var t := Mannequin.torso(_keys())
	var x: float = t.sh_r.x + 0.1
	return Vector3(x, _pad_y(x) - 0.17, sg * 0.25)


func build(root: Node3D) -> void:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	var c := _chest_point()
	# thigh pad (flat) from the knees to the hips; torso pad sloping down toward the head
	Props.box(n, Vector3(pel.x - KNEE_X - 0.06, 0.08, 0.32), Vector3((pel.x + KNEE_X + 0.06) * 0.5, PAD_Y - 0.04, 0), pad)
	var end_x := c.x + 0.22
	var a := Vector3(pel.x, PAD_Y - 0.04, 0)
	var b := Vector3(end_x, _pad_y(end_x) - 0.04, 0)
	var tp := Props.box(n, Vector3(1, 1, 1), Vector3.ZERO, pad)
	var d := (b - a)
	tp.transform = Transform3D(Basis(d, Vector3(-d.y, d.x, 0).normalized() * 0.08, Vector3(0, 0, 0.32)), (a + b) * 0.5)
	# legs of the frame
	for x in [KNEE_X + 0.15, pel.x, end_x - 0.08]:
		var top := _pad_y(x) - 0.08 if x > pel.x else PAD_Y - 0.08
		Props.box(n, Vector3(0.07, top, 0.07), Vector3(x, top * 0.5, 0), frame)
		Props.box(n, Vector3(0.07, 0.04, 0.55), Vector3(x, 0.02, 0), frame)
	# hand grips below the front of the torso pad
	for sg in [-1.0, 1.0]:
		var gp := _grip(sg)
		var g := Props.cyl(n, 0.017, 0.12, Look.mat(Look.ACCENT, 0.7))
		g.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), gp)
		Props.box(n, Vector3(0.03, _pad_y(gp.x) - 0.08 - gp.y, 0.03), Vector3(gp.x, (gp.y + _pad_y(gp.x) - 0.08) * 0.5, gp.z - sg * 0.07), steel)
	# pivot hub at the knee axis (outside the right knee) and the lever with the ankle roller
	var hub := Props.cyl(n, 0.05, 0.05, steel)
	hub.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), pivot + Vector3(0, 0, 0.3))
	Props.box(n, Vector3(0.06, pivot.y, 0.06), Vector3(pivot.x + 0.06, pivot.y * 0.5, 0.3), frame)
	lever = Node3D.new()
	n.add_child(lever)
	Props.box(lever, Vector3(0.05, Mannequin.SHIN * 0.92, 0.04), Vector3(0, -Mannequin.SHIN * 0.46, 0.3), steel)
	var roller := Props.cyl(lever, 0.05, 0.5, pad)
	roller.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0.0, -Mannequin.SHIN * 0.9, 0.05))
	var axle := Props.cyl(lever, 0.012, 0.3, steel)
	axle.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0, -Mannequin.SHIN * 0.9, 0.2))
	root.add_child(n)


## Shin angle: 0 = pointing straight back (along -X), + curls the heel up toward the glutes.
func _flex(u: float) -> float:
	return r(lerpf(FLEX0, FLEX1, u))


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	var f := _flex(u)
	var shin := Vector3(-cos(f), sin(f), 0)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hip: Vector3 = t["hip_" + s]
		var knee := Vector3(KNEE_X, hip.y - 0.005, hip.z + sg * 0.01)
		var ank := knee + shin * Mannequin.SHIN
		p["ankle_" + s] = ank
		p["knee_pole_" + s] = Vector3(0, -1, sg * 0.05)  # kneecaps face the floor
		# feet relaxed: toes point away along the shin, a little flexed
		p["foot_fwd_" + s] = (shin * 0.7 + Vector3(0, -1, 0).rotated(Vector3.BACK, f) * 0.7).normalized()
		p["foot_up_" + s] = Vector3(0, 1, 0).rotated(Vector3.BACK, f)
		p["hand_" + s] = _grip(sg)
		p["elbow_pole_" + s] = Vector3(-0.5, 0.3, sg)
	return p


## The lever turns with the shins about the knee axis; the roller sits on the back of the lower legs.
func update(u: float, _j: Dictionary) -> void:
	var f := _flex(u)
	var shin := Vector3(-cos(f), sin(f), 0)
	var up := Vector3(sin(f), cos(f), 0)  # the back of the calf (the side the roller presses on)
	lever.transform = Transform3D(Basis(-up, -shin, Vector3.BACK), pivot + up * 0.085)
