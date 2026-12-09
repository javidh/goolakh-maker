## Barbell front squat: bar on the front of the shoulders, fingertips under the bar, elbows high and forward the
## whole time; sit straight down between the heels staying upright, stand up leading with the elbows.
## Vertical bar path over mid-foot. No rack drawn (keeps the lifter large in frame).
extends Exercise

const MIDFOOT := 0.06

var bar_node: Node3D
var bottom_y := 0.0


func _init() -> void:
	view = "side"
	cam = {"azimuth": 20.0, "elev": 7.0, "fov": 28.0}
	phases = [[0.45, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.05, 1.0, 0.0], [0.25, 0.0, 0.0]]
	bottom_y = _bar(Mannequin.torso(_keys(1.0))).y


func build(root: Node3D) -> void:
	bar_node = Props.barbell(0)  # empty 20 kg bar (the plan starts there); keeps the body visible from the side
	root.add_child(bar_node)


func _keys(u: float) -> Dictionary:
	var lean := r(lerpf(3.0, 18.0, u))
	var p := {
		"pelvis": Vector3(0, lerpf(0.93, 0.5, u), 0),
		"pelvis_pitch": lean * 1.3,
		"lumbar_pitch": lean,
		"thorax_pitch": lean,
		"head_pitch": lean * 0.3,
	}
	var bx := _bar(Mannequin.torso(p)).x
	p.pelvis.x = MIDFOOT - bx
	return p


## Bar resting on the front delts, just below the collarbones.
func _bar(t: Dictionary) -> Vector3:
	return t.neck - t.bth.y * 0.07 + t.bth.x * (Mannequin.CHEST_D * 0.85 + 0.03)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	feet(p, 0.0, 0.19, 15.0)
	var t := Mannequin.torso(p)
	var b := _bar(t)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		# fingertips under the bar just outside the shoulders: the fist sits a little behind and below the bar
		p["hand_" + s] = b + Vector3(0, 0, sg * (Mannequin.SH_W + 0.04)) - t.bth.x * 0.03 - t.bth.y * 0.01
		p["hand_dir_" + s] = t.bth.y
		p["elbow_pole_" + s] = t.bth.x + t.bth.y * 0.35  # elbows high, pointing forward
	return p


func update(_u: float, j: Dictionary) -> void:
	bar_node.position = _bar(j)
