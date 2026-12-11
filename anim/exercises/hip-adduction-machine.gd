## Hip adduction machine: sitting tall against the back pad, knees bent, the pads on the inner knees; from a
## comfortable stretch (not too wide) squeeze the legs together, then open slowly without letting the stack slam.
extends Exercise

const HIP := preload("res://exercises/hip-abduction-machine.gd")

var mach: Node3D


func _init() -> void:
	view = "front"
	cam = {"azimuth": 82.0, "elev": 20.0, "fov": 28.0}   # front: inner thighs
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.5, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


## u: 0 = open (start stretch, 34 degrees each side), 1 = legs together (5 degrees).
static func spread(u: float) -> float:
	return lerpf(34.0, 5.0, u)


func build(root: Node3D) -> void:
	mach = HIP.machine(root, true)


func pose(u: float) -> Dictionary:
	return HIP.seated(spread(u))


func update(u: float, _j: Dictionary) -> void:
	HIP.move(mach, spread(u), u)
