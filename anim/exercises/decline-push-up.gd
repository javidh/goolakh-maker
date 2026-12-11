## Decline push-up: feet on a bench (or sturdy chair), hands on the floor under the shoulders, body straight from
## heels to head; lower the chest toward the floor (head does not drop first), push back up. Gaze at the floor.
extends PushUp

const MAT := 0.012
const BENCH := 0.43


func _init() -> void:
	view = "side"
	cam = {"azimuth": 25.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	Mannequin._measure()
	wrist = Vector3(0.0, MAT + 0.03, 0)
	surf_p = Vector3(0, MAT, 0)
	hand_z = Mannequin.SH_W + 0.06
	gap = 0.1
	ankle = Vector3(-1.2, BENCH + 0.11, 0)    # toes on the bench top
	head_tuck = -14.0     # head neutral: eyes just ahead of the hands, not tucked to the mat (coach round 5)
	# bottom: the chest leads to about a fist above the floor; the face must stay clear of it
	bottom_fn = func(ph: float) -> float:
		var t := Mannequin.torso(BW.plank_line(ankle, ph, head_tuck))
		return minf(BW.chest(t).y - (MAT + gap), BW.face(t).y - (MAT + 0.05))
	setup()


func build(root: Node3D) -> void:
	var m := Props.mat(ankle.x + 0.4, 0.4)
	m.add_to_group("noframe")
	root.add_child(m)
	root.add_child(Props.flat_bench(ankle.x - 0.75, ankle.x + 0.1, BENCH))
