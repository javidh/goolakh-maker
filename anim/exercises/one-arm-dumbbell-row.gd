## One-arm dumbbell row: left knee and left hand on a flat bench, right foot on the floor, back flat and nearly
## level; pull the dumbbell toward the hip (elbow to the back pocket), lower to a straight arm. No twisting.
extends Exercise

const BENCH_Z := -0.15
const BENCH_TOP := 0.43

var db: Node3D
var low: Vector3
var top: Vector3


func _init() -> void:
	Mannequin._measure()  # _keys() reads the measured thigh length
	view = "side"
	cam = {"azimuth": 15.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025
	low = t.sh_r + Vector3.DOWN * reach
	# beside the waist: the hand ends at the hip side, elbow past the back
	top = t.pos.spine_01 + t.bth.y * 0.04 + t.bth.x * (Mannequin.BELLY_D * 0.4) + Vector3(0, 0, Mannequin.HIP_W + 0.07)


func build(root: Node3D) -> void:
	var t := Mannequin.torso(_keys())
	var b := Props.flat_bench(t.hip_l.x - 0.55, t.sh_l.x + 0.25, BENCH_TOP)
	b.position.z = BENCH_Z
	root.add_child(b)
	db = Props.dumbbell(0.06, 0.07, 0.12)
	root.add_child(db)


func _keys() -> Dictionary:
	var lean := r(80.0)
	return {"pelvis": Vector3(0, BENCH_TOP + 0.05 + Mannequin.THIGH * 0.98 + 0.012, 0), "pelvis_pitch": lean * 0.92,
		"lumbar_pitch": lean, "thorax_pitch": lean, "head_pitch": r(62.0)}


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	# left leg kneels on the bench: thigh vertical, shin lying back along the pad
	var knee := Vector3(t.hip_l.x, BENCH_TOP + 0.05, t.hip_l.z)
	p["ankle_l"] = knee + Vector3(-Mannequin.SHIN, 0.01, 0)
	p["foot_fwd_l"] = Vector3(-0.3, -1.0, 0).normalized()
	p["foot_up_l"] = Vector3(-1.0, 0.3, 0).normalized()
	p["knee_pole_l"] = Vector3(1, -0.2, 0)
	# right foot on the floor beside the bench, knee soft
	p["ankle_r"] = Vector3(t.hip_r.x + 0.06, Mannequin.ANKLE_H, 0.31)
	p["foot_fwd_r"] = Vector3(1, 0, 0.15).normalized()
	p["knee_pole_r"] = Vector3(1, 0, 0.2)
	# left hand on the bench under the shoulder
	p["hand_l"] = Vector3(t.sh_l.x + 0.04, BENCH_TOP + 0.045, BENCH_Z - 0.02)
	p["elbow_pole_l"] = Vector3(-1, 0, -0.3)
	p["hand_dir_l"] = Vector3(1, -0.2, 0).normalized()
	p["hand_r"] = low.lerp(top, u)
	p["elbow_pole_r"] = Vector3(-0.6, 1.0, 0.15)
	return p


## Neutral grip: the handle runs front to back.
func update(_u: float, j: Dictionary) -> void:
	db.transform = Transform3D(Look.frame(Vector3.UP, Vector3.RIGHT), j.hand_r)
