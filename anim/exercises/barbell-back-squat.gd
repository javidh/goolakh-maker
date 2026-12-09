## Barbell back squat: bar on the upper back (traps, not the neck), hands just outside the shoulders, feet
## shoulder-width, toes slightly out; sit down and back to hip crease at/just below knee height, chest and hips rise
## together. The bar moves straight up and down over mid-foot. No rack drawn (keeps the lifter large in frame).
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
	var lean := r(lerpf(6.0, 40.0, u))
	var p := {
		"pelvis": Vector3(0, lerpf(0.93, 0.5, u), 0),
		"pelvis_pitch": lean,
		"lumbar_pitch": lean,
		"thorax_pitch": lean,
		"head_pitch": lean * 0.55,
	}
	# shift the whole body along x so the bar stays over mid-foot (vertical bar path)
	var bx := _bar(Mannequin.torso(p)).x
	p.pelvis.x = MIDFOOT - bx
	return p


## Bar on the traps: just below the base of the neck, behind the spine line.
func _bar(t: Dictionary) -> Vector3:
	return t.neck - t.bth.y * 0.05 - t.bth.x * (Mannequin.BACK_D + 0.025)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	feet(p, 0.0, 0.2, 15.0)
	var t := Mannequin.torso(p)
	var b := _bar(t)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = b + Vector3(0, 0, sg * (Mannequin.SH_W + 0.12)) + t.bth.y * 0.01
		p["elbow_pole_" + s] = -t.bth.y - t.bth.x * 0.6
	return p


func update(_u: float, j: Dictionary) -> void:
	bar_node.position = _bar(j)
