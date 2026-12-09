## One exercise = props + a pose for each point of the rep + a camera. Subclasses live in exercises/<id>.gd.
## Timing: `phases` is a list of [seconds, u_from, u_to]; u is rep progress (0 = start position, 1 = far end).
## A clip loops seamlessly because phases start and end at the same u and the pose depends on u only.
class_name Exercise
extends RefCounted

const FPS := 24

var view := "side"
## azimuth/elev/fov fix the camera direction; Stage.fit() frames the whole rep. Optional: margin, max_y, max_x (crop big machines).
var cam := {"azimuth": 0.0, "elev": 6.0, "fov": 28.0}
var phases: Array = []


func seconds() -> float:
	var s := 0.0
	for ph in phases:
		s += float(ph[0])
	return s


func frames() -> int:
	return int(round(seconds() * FPS)) + 1  # last frame == first frame


## Rep progress at time t (seconds), eased within each phase.
func u_at(t: float) -> float:
	var acc := 0.0
	for i in phases.size():
		var ph: Array = phases[i]
		var d := float(ph[0])
		if t <= acc + d or i == phases.size() - 1:
			var k := clampf((t - acc) / d, 0.0, 1.0)
			return lerpf(float(ph[1]), float(ph[2]), ease_io(k))
		acc += d
	return float(phases[0][1])


static func ease_io(k: float) -> float:
	return k * k * k * (k * (k * 6.0 - 15.0) + 10.0)  # smootherstep


## Build props under root (called once).
func build(_root: Node3D) -> void:
	pass


## Mannequin pose dictionary at progress u (see rig/mannequin.gd).
func pose(_u: float) -> Dictionary:
	return {}


## Move props for progress u; `joints` are the rig's solved positions this frame.
func update(_u: float, _joints: Dictionary) -> void:
	pass


static func r(deg: float) -> float:
	return deg_to_rad(deg)


## Foot keys for both feet: ankle positions (z = ±half stance), toe-out degrees.
static func feet(p: Dictionary, x: float, half_w: float, toe_out_deg: float, knee_up := 0.0) -> void:
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var a := deg_to_rad(toe_out_deg) * sg
		var fwd := Vector3(cos(a), 0, sin(a))
		p["ankle_" + s] = Vector3(x, Mannequin.ANKLE_H, sg * half_w)
		p["foot_fwd_" + s] = fwd
		p["knee_pole_" + s] = fwd + Vector3(0, knee_up, 0)
