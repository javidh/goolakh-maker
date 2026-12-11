## Close-grip push-up: hands right under the shoulders, close together, body straight on the toes; lower with the
## elbows travelling back along the ribs (not out), push back up. Glutes squeezed, hips never sag.
extends PushUp

const MAT := 0.012


func _init() -> void:
	view = "side"
	cam = {"azimuth": 30.0, "elev": 10.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	Mannequin._measure()
	wrist = Vector3(0.0, MAT + 0.03, 0)
	surf_p = Vector3(0, MAT, 0)
	hand_z = Mannequin.SH_W - 0.06   # under the shoulders, a little inside them
	gap = 0.095
	ankle = Vector3(-1.2, MAT + 0.11, 0)
	elbow_pole = Vector3(-1.0, 0.25, 0.22)   # elbows back, brushing the ribs
	align_dx = 0.06                          # shoulders a touch ahead of the hands: forearms near vertical at the bottom
	setup()


func build(root: Node3D) -> void:
	var m := Props.mat(ankle.x - 0.25, 0.4)
	m.add_to_group("noframe")
	root.add_child(m)
