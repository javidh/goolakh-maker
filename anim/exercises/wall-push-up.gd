## Wall push-up: hands flat on a wall at shoulder height, a bit wider than the shoulders; step back so the body
## leans as one straight line from heels to head; lower the chest toward the wall (elbows ~45°), push back.
extends PushUp

const WALL_X := 0.0


func _init() -> void:
	view = "side"
	cam = {"azimuth": -4.0, "elev": 8.0, "fov": 28.0}  # side: chest and arms in profile, the wall edge-on beside them
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	Mannequin._measure()
	surf_n = Vector3.LEFT                 # wall faces -X, toward the body
	surf_p = Vector3(WALL_X, 0, 0)
	fingers = Vector3.UP
	palm = Vector3.RIGHT                  # into the wall
	hand_z = Mannequin.SH_W + 0.07
	gap = 0.07
	feet_flat = true
	feet_w = 0.11
	ankle = Vector3(WALL_X - 0.92, Mannequin.ANKLE_H, 0)
	align = false
	elbow_pole = Vector3(-0.2, -0.8, 0.75)
	phi_lo = 30.0
	# bottom: chest toward the wall, the face stops just short of it (head in line, not poking forward)
	bottom_fn = func(ph: float) -> float:
		var t := Mannequin.torso(BW.plank_line(ankle, ph, head_tuck))
		return -maxf(BW.chest(t).x, BW.face(t).x - 0.04) + WALL_X - gap
	# hands at about shoulder height in the start position
	wrist = Vector3(WALL_X - 0.03, 1.3, 0)
	for i in 4:
		setup()
		var t := Mannequin.torso(BW.plank_line(ankle, top_phi, head_tuck))
		wrist = Vector3(WALL_X - 0.03, BW.sh_mid(t).y - 0.06, 0)
	setup()


func build(root: Node3D) -> void:
	var w := PropsHome.wall(WALL_X, 1.3, 2.0)
	w.add_to_group("noframe")
	root.add_child(w)
