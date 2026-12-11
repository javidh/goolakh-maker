## Bodyweight triceps extension: hands on a counter edge (shoulder-width; a bench edge is harder), feet walked back, body straight on the toes;
## bend only the elbows so the forehead lowers toward the hands (elbows point forward, not out), straighten to push
## back. The elbows travel down in front of the bench; the shoulders hardly move relative to the hands' line.
extends PushUp

const BENCH := 0.9   # counter height: the easier, readable start (plan: lower surface = harder)


func _init() -> void:
	view = "side"
	cam = {"azimuth": -35.0, "elev": 22.0, "fov": 28.0}  # behind and above the near arm: the triceps face the camera
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	Mannequin._measure()
	wrist = Vector3(0.02, BENCH + 0.03, 0)
	surf_p = Vector3(0, BENCH, 0)
	hand_z = Mannequin.SH_W - 0.02
	ankle = Vector3(-1.3, 0.12, 0)
	elbow_pole = Vector3(0.35, -1.0, 0.12)    # elbows point forward and down, tucked
	align = false
	head_tuck = 14.0
	phi_lo = 5.0
	# bottom: forehead just above and behind the hands; feet placed so it lands there
	bottom_fn = func(ph: float) -> float:
		var t := Mannequin.torso(BW.plank_line(ankle, ph, head_tuck))
		return _forehead(t).y - (BENCH + 0.09)
	for i in 20:
		bottom_phi = _bottom()
		var t := Mannequin.torso(BW.plank_line(ankle, bottom_phi, head_tuck))
		ankle.x -= _forehead(t).x - (wrist.x - 0.07)
	bottom_phi = _bottom()
	# top: the first body angle above the bottom where the arms are straight (shoulders behind and below the hands)
	var reach := _arm(Mannequin.UPPER + Mannequin.FORE - 0.035)
	top_phi = bottom_phi
	while top_phi < r(85.0):
		var t := Mannequin.torso(BW.plank_line(ankle, top_phi, head_tuck))
		var sh := Vector3(BW.sh_mid(t).x, BW.sh_mid(t).y, 0)
		if sh.distance_to(Vector3(wrist.x, wrist.y, 0)) >= reach:
			break
		top_phi += r(0.1)


static func _forehead(t: Dictionary) -> Vector3:
	return t.pos.head + t.bhead.y * 0.15 + t.bhead.x * 0.09


func build(root: Node3D) -> void:
	root.add_child(PropsHome.counter(-0.04, 0.6, BENCH))
