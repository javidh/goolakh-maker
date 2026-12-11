## Door frame rows and curls: feet near the frame, body straight (a plank) leaning back from the ankles, hands on the
## frame; pulling brings the body more upright. theta = lean back from vertical. u: 0 = arms long, 1 = pulled in.
class_name DoorPull
extends Exercise

var ankle := Vector3(-0.3, 0.0, 0)
var theta0 := 0.0
var theta1 := 0.0


func _keys(theta: float) -> Dictionary:
	var p := BW.plank_line(Vector3(ankle.x, Mannequin.ANKLE_H, ankle.z), PI / 2 + theta, 0.0)
	p.pelvis.z = ankle.z
	p["head_pitch"] = -theta * 0.35    # gaze forward to the frame, neck long
	return p


func feet_flat(p: Dictionary, half_w: float) -> void:
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		BW.foot_flat(p, s, ankle.x, ankle.z + sg * half_w, 0.0, 6.0)
		p["knee_pole_" + s] = Vector3(1, 0, sg * 0.1)
