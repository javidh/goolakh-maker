## Push-up: hands on the floor a bit wider than the shoulders, body a straight line on the toes, glutes squeezed;
## lower the chest to a fist off the floor with the elbows about 45° from the body, push the floor away.
extends PushUp

const MAT := 0.012


func _init() -> void:
	view = "side"
	cam = {"azimuth": 25.0, "elev": 10.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	wrist = Vector3(0.0, MAT + 0.03, 0)
	surf_p = Vector3(0, MAT, 0)
	hand_z = Mannequin.SH_W + 0.07 if Mannequin.SH_W > 0.0 else 0.27
	gap = 0.085          # a fist between the chest and the floor
	ankle = Vector3(-1.2, MAT + 0.11, 0)
	setup()


func build(root: Node3D) -> void:
	var m := Props.mat(ankle.x - 0.25, 0.4)
	m.add_to_group("noframe")
	root.add_child(m)
