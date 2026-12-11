## Cable lateral raise, one side shown (right arm): standing side-on to a low pulley on the left, the handle in the
## far (right) hand, the arm across the front of the body; raise the arm out to the side, elbow leading and slightly
## bent, to shoulder height; lower slowly. Torso upright (no leaning away), no shrug. The left hand rests on the hip.
extends Exercise

const TOWER_Z := -0.95
const PULLEY := Vector3(0.12, 0.12, -0.62)

var tower: Node3D
var handle: Node3D
var d0 := 0.0


func _init() -> void:
	Mannequin._measure()
	view = "front"
	cam = {"azimuth": 75.0, "elev": 6.0, "fov": 28.0}   # front, 15° toward the working side
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	d0 = _hand(t, 0.0).distance_to(PULLEY)


func build(root: Node3D) -> void:
	tower = Props.cable_tower(-0.05, Vector3(PULLEY.x, PULLEY.y, TOWER_Z + 0.08), TOWER_Z)
	root.add_child(tower)
	handle = PropsBands.handle(root)


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.935, 0), "pelvis_pitch": r(1.0), "head_pitch": r(0.0)}
	feet(p, 0.0, 0.14, 8.0)
	return p


## Right hand: arm angle a from across the body (-30°) to out at shoulder height (88°); soft fixed elbow bend.
func _hand(t: Dictionary, u: float) -> Vector3:
	var a := r(lerpf(-30.0, 86.0, u))
	var sh: Vector3 = t.sh_r
	var fwd := lerpf(0.55, 0.2, clampf(u * 1.5, 0.0, 1.0))   # in front of the thighs when across the body
	var ua := Vector3(fwd, -cos(a), sin(a)).normalized()
	var fa := (ua + Vector3(0.3, -0.12, 0)).normalized()
	return sh + ua * Mannequin.UPPER + fa * (Mannequin.FORE + Mannequin.GRIP - 0.003)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	p["hand_r"] = _hand(t, u)
	p["elbow_pole_r"] = Vector3(-0.4, 0.3, 0.4) if u > 0.25 else Vector3(-1, 0, 0.3)
	# left hand on the hip
	p["hand_l"] = t.pel + Vector3(0.0, 0.12, -(Mannequin.HIP_W + 0.085))
	p["elbow_pole_l"] = Vector3(-0.5, 0.0, -1)
	return p


func update(_u: float, j: Dictionary) -> void:
	var h: Vector3 = j["hand_r"]
	var cp := Vector3(PULLEY.x, PULLEY.y, TOWER_Z + 0.08)
	handle.transform = Transform3D(Look.frame(Vector3.BACK, Vector3.RIGHT), h)
	var clip := h + (cp - h).normalized() * 0.05
	Props.cable_to(tower, cp, clip, (h.distance_to(cp) - d0) * 0.5)
