## Calf raise on the 45-degree leg press: seated as for the leg press with the safeties on, balls of the feet on the
## platform's bottom edge, legs straight with the knees soft (never locked, never bending to help); push the platform
## away with the toes as far as possible, then let the heels come back slowly to a full stretch. Same machine as
## exercises/leg-press.gd (built by it).
extends Exercise

const LP := preload("res://exercises/leg-press.gd")
const STRETCH := -16.0      # ankle angle at the bottom (heels back past the platform line)
const RAISE := 32.0         # toes pointed at the top
const LEGS := 0.975         # hip-to-ankle distance as a share of the straight leg: knees soft

var lp  # the leg-press exercise (its machine and seat pose)
var perp := Vector3.ZERO
var ball := 0.0             # ball contact on the platform: distance from its centre line toward its bottom edge


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": -8.0, "elev": 14.0, "fov": 28.0, "margin": 0.1}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.6, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	lp = LP.new()
	perp = Vector3(-LP.RAIL.y, LP.RAIL.x, 0)


## Foot frame for ankle angle `deg` (0 = sole flat on the platform; + = toes pushing away, plantar flexion).
func _foot(deg: float) -> Array:
	var a := r(deg)
	var f0 := perp
	var n0 := -LP.RAIL
	var fwd := f0 * cos(a) + LP.RAIL * sin(a)
	var up := n0 * cos(a) + f0 * sin(a)
	return [fwd, up]


## Ankle for platform position s (along the rail) and ankle angle; the ball stays on the platform's bottom edge.
func _ankle(s: float, deg: float, z: float) -> Vector3:
	var fu := _foot(deg)
	var b: Vector3 = LP.PEL + LP.RAIL * s + perp * (0.16 - 0.24) + Vector3(0, 0, z)  # ball line, just above the edge
	var rest := Vector3(0.13, -0.064, 0)
	var rb := Look.frame(fu[0], fu[1])
	return b - rb * rest + LP.RAIL * 0.0


## Platform position that keeps the legs at a fixed (soft-knee) length for ankle angle deg.
func _s(deg: float) -> float:
	var d := (Mannequin.THIGH + Mannequin.SHIN) * LEGS
	var lo := 0.0
	var hi := 2.0
	for i in 40:
		var m := (lo + hi) * 0.5
		if (_ankle(m, deg, 0.0) - LP.PEL).length() < d:
			lo = m
		else:
			hi = m
	return lo


func _deg(u: float) -> float:
	return lerpf(STRETCH, RAISE, u)


func build(root: Node3D) -> void:
	lp.build(root)


func pose(u: float) -> Dictionary:
	var p: Dictionary = lp._torso(0.0)
	var deg := _deg(u)
	var s := _s(deg)
	var fu := _foot(deg)
	for side in ["l", "r"]:
		var sg := -1.0 if side == "l" else 1.0
		p["ankle_" + side] = _ankle(s, deg, sg * 0.15)
		p["foot_fwd_" + side] = fu[0]
		p["foot_up_" + side] = fu[1]
		p["knee_pole_" + side] = perp + Vector3(0, 0, sg * 0.15)
		p["hand_" + side] = LP.PEL + Vector3(-0.04, -0.06, sg * 0.3)
		p["elbow_pole_" + side] = Vector3(-0.6, 0.3, sg * 0.6)
	return p


func update(u: float, _j: Dictionary) -> void:
	lp.sled.position = LP.PEL + LP.RAIL * _s(_deg(u))
