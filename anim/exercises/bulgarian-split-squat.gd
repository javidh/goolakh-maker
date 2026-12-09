## Bulgarian split squat, one side shown (left leg working): a big step in front of a bench, facing away, top of the
## right foot on the bench, dumbbells at the sides; lower straight down until the front thigh is about level, most
## weight on the front foot, slight forward lean; push up through the front foot.
extends Exercise

const BENCH_TOP := 0.43
const BENCH_FRONT := -0.66
const FRONT_X := 0.2
const HIP_X := -0.2

var db: Array[Node3D] = []


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.45, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.05, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	root.add_child(Props.flat_bench(BENCH_FRONT - 0.75, BENCH_FRONT, BENCH_TOP))
	for i in 2:
		var d := Props.dumbbell(0.06, 0.065, 0.13)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	var lean := r(lerpf(4.0, 12.0, u))
	var p := {
		"pelvis": Vector3(HIP_X, lerpf(0.86, 0.53, u), 0),
		"pelvis_pitch": lean,
		"lumbar_pitch": lean,
		"thorax_pitch": lean,
		"head_pitch": lean * 0.3,
	}
	p["ankle_l"] = Vector3(FRONT_X, Mannequin.ANKLE_H, -0.12)
	p["foot_fwd_l"] = Vector3.RIGHT
	p["knee_pole_l"] = Vector3(1, 0.1, -0.05)
	# back (right) foot: laces down on the bench pad, toes pointing back
	# (the model's rest foot slopes ~26 deg down to the ball; flipped, that slope must point down again)
	p["ankle_r"] = Vector3(BENCH_FRONT - 0.06, BENCH_TOP + 0.05, 0.12)
	p["foot_fwd_r"] = Vector3(-0.9, -0.44, 0)
	p["foot_up_r"] = Vector3(0.44, -0.9, 0)
	p["knee_pole_r"] = Vector3(0.6, -1, 0)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		p["hand_" + s] = sh + Vector3(0, -reach, sg * 0.05)
		p["hand_dir_" + s] = Vector3.DOWN
		p["elbow_pole_" + s] = Vector3(-1, 0, sg * 0.3)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		# handle along X (neutral grip, palms in), hanging at the sides
		db[i].transform = Transform3D(Look.frame(Vector3.UP, Vector3.RIGHT), j["hand_l" if i == 0 else "hand_r"])
