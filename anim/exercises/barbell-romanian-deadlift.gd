## Barbell Romanian deadlift: stand tall, bar at the thighs, hands just outside them, knees slightly bent; push the
## hips back with a flat back and long neck, the bar touching the legs to just below the knees; stand up, no lean back.
extends Exercise

const DRDL := preload("res://exercises/dumbbell-romanian-deadlift.gd")
const LEAN := 72.0
const HIP_BACK := 0.2
const HAND_Z := 0.215

var bb: Node3D


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 32.0, "elev": 8.0, "fov": 28.0}  # side, turned toward the front so the near plate does not hide the legs
	phases = [[0.4, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.1, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	bb = Props.barbell(1)
	root.add_child(bb)


func pose(u: float) -> Dictionary:
	var p := DRDL.hinge_pose(u, LEAN, HIP_BACK, Mannequin.HIP_W + 0.01)
	DRDL.ride_legs(p, HAND_Z, 0.02)  # the bar touches the legs all the way
	return p


func update(_u: float, j: Dictionary) -> void:
	var c: Vector3 = (j.hand_l + j.hand_r) * 0.5
	bb.position = c
