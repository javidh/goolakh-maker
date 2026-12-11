## Door frame row: stand in a solid door frame, grip both sides of the frame (never the door) at chest height, walk
## the feet in and lean back with the arms straight and the body in one line like a plank; pull the chest to the
## frame, squeezing the shoulder blades, lower under control. A small lean to start.
extends DoorPull

const HALF := 0.41        # half the opening
const FRONT := -0.07      # frame's face toward the body (wall 0.14 deep, centred on x = 0)

var hand := Vector3.ZERO


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": -62.0, "elev": 16.0, "fov": 28.0}   # mostly behind: the back, both arms out to the jambs, the lean
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	Mannequin._measure()
	theta0 = r(30.0)
	var dz := HALF - 0.01 - Mannequin.SH_W
	var reach := sqrt(pow(Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03, 2) - dz * dz)
	# arms reach forward and a little up (chest height) at the start: place the feet so the fists land on the frame
	ankle = Vector3.ZERO
	var t := Mannequin.torso(_keys(theta0))
	var sh := BW.sh_mid(t)
	var h := sh + Vector3(cos(r(8.0)), sin(r(8.0)), 0) * reach
	ankle.x = (FRONT + 0.015) - h.x
	hand = Vector3(FRONT + 0.015, h.y, 0)
	# pulled in: the chest comes to the frame
	theta1 = BW.solve(func(th: float) -> float:
		return (FRONT - 0.06) - BW.chest(Mannequin.torso(_keys(th))).x, 0.0, theta0)


func build(root: Node3D) -> void:
	var f := PropsHome.door_frame(Vector3.ZERO, Vector3.BACK, HALF * 2.0)
	f.add_to_group("noframe")
	root.add_child(f)


func pose(u: float) -> Dictionary:
	var p := _keys(lerpf(theta0, theta1, u))
	p["scap_fwd"] = lerpf(0.01, -0.02, u)   # shoulder blades squeeze back at the top
	feet_flat(p, 0.1)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = hand + Vector3(0, 0, sg * (HALF - 0.01))
		p["elbow_pole_" + s] = Vector3(-1, -0.4, sg * 0.7)
		p["hand_dir_" + s] = Vector3(0, 1, 0)
	return p
