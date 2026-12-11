## Door frame curl, right arm shown: stand side-on, grip the frame's edge palm up with the arm straight at shoulder
## height, feet close to the frame, lean back with the body straight; curl yourself in by bending only the elbow (the
## elbow stays at shoulder height, the upper arm still), lower slowly. Left hand on the belly.
extends DoorPull

const JAMB_X := 0.0
const FLEX1 := 118.0       # elbow bend at the top (deg)

var hand := Vector3.ZERO


func _init() -> void:
	view = "side"
	cam = {"azimuth": 8.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	Mannequin._measure()
	ankle = Vector3(0, 0, -Mannequin.SH_W)
	# start: leaning back 30°, arm straight and square to the body (forward and a little up), hand on the frame
	theta0 = r(30.0)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02
	var t0 := Mannequin.torso(_keys(theta0))
	var h0: Vector3 = t0.sh_r + Vector3(cos(theta0), sin(theta0), 0) * reach
	ankle.x = (JAMB_X - 0.03) - h0.x
	hand = Vector3(JAMB_X - 0.03, h0.y, 0.0)
	# top: the body comes in until the elbow is bent FLEX1 (shoulder-to-hand distance from the elbow angle)
	var u_ := Mannequin.UPPER
	var f_ := Mannequin.FORE + Mannequin.GRIP
	var d1 := sqrt(u_ * u_ + f_ * f_ - 2.0 * u_ * f_ * cos(PI - r(FLEX1)))
	theta1 = BW.solve(func(th: float) -> float:
		var sh: Vector3 = Mannequin.torso(_keys(th)).sh_r
		return Vector3(sh.x, sh.y, 0).distance_to(Vector3(hand.x, hand.y, 0)) - d1, r(5.0), theta0)


func build(root: Node3D) -> void:
	var f := PropsHome.door_edge(JAMB_X, 0.0)
	f.add_to_group("noframe")
	root.add_child(f)


func pose(u: float) -> Dictionary:
	var p := _keys(lerpf(theta0, theta1, u))
	feet_flat(p, 0.11)
	var t := Mannequin.torso(p)
	p["hand_r"] = hand
	p["elbow_pole_r"] = Vector3(0.6, -1, 0.0)     # elbow stays out toward the frame at about shoulder height; the forearm folds up
	p["finger_dir_r"] = Vector3(0, 1, -0.3).normalized()
	p["palm_r"] = Vector3(1, 0, -0.2).normalized()   # palm toward the frame (up/forward)
	p["hand_l"] = BW.chest(t) + t.bth.x * 0.03 - t.bth.y * 0.2 + Vector3(0, 0, 0.02)
	p["elbow_pole_l"] = Vector3(0, -0.3, -1)
	p["grip_l"] = 0.2
	return p
