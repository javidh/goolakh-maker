## One-arm door frame row, right arm shown: stand side-on in the doorway facing the frame's edge, right hand grips the
## frame at chest height, feet close to it; lean back with the arm straight and the body straight; pull yourself in,
## elbow toward the back pocket, hips and shoulders square (no twisting open); lower slowly. Left hand on the belly.
extends DoorPull

const JAMB_X := 0.0

var hand := Vector3.ZERO


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": -42.0, "elev": 12.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	Mannequin._measure()
	theta0 = r(24.0)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	ankle = Vector3(0, 0, -Mannequin.SH_W)      # right shoulder in line with the jamb (z = 0)
	var t := Mannequin.torso(_keys(theta0))
	var h: Vector3 = t.sh_r + Vector3(cos(theta0), sin(theta0) - 0.12, 0).normalized() * reach
	ankle.x = (JAMB_X - 0.03) - h.x
	hand = Vector3(JAMB_X - 0.03, h.y, 0.0)
	theta1 = BW.solve(func(th: float) -> float:
		var tt := Mannequin.torso(_keys(th))
		return (JAMB_X - 0.17) - BW.chest(tt).x, 0.0, theta0)


func build(root: Node3D) -> void:
	var f := PropsHome.door_edge(JAMB_X, 0.0)
	f.add_to_group("noframe")
	root.add_child(f)


func pose(u: float) -> Dictionary:
	var p := _keys(lerpf(theta0, theta1, u))
	p["scap_fwd"] = lerpf(0.012, -0.015, u)
	feet_flat(p, 0.11)
	var t := Mannequin.torso(p)
	p["hand_r"] = hand
	p["elbow_pole_r"] = Vector3(-1, -0.6, 0.25)       # elbow drives back toward the hip, close to the body
	p["hand_dir_r"] = Vector3(0, 1, 0)
	p["hand_l"] = BW.chest(t) + t.bth.x * 0.03 - t.bth.y * 0.2 + Vector3(0, 0, 0.02)   # resting on the belly
	p["elbow_pole_l"] = Vector3(0, -0.3, -1)
	p["grip_l"] = 0.2
	return p
