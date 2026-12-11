## Single-leg glute bridge, one side shown (right foot on the floor): on the back, knees bent; lift the left foot and
## hold that knee toward the chest; drive through the right heel to lift the hips until knee, hip and shoulder line
## up, hips level, squeeze 1 s, lower slowly.
extends Exercise

const MAT := 0.012
const SPINE_H := 0.085
const LIFT := 25.0
const FOOT_X := 0.36

var shoulder := Vector3.ZERO


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 10.0, "fov": 24.0, "margin": 0.05}  # pure side from the working (right) leg
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [1.0, 1.0, 1.0], [2.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	var t := Mannequin.torso(_keys(0.0, Vector3(0, MAT + SPINE_H, 0)))
	shoulder = (t.sh_l + t.sh_r) * 0.5


func build(root: Node3D) -> void:
	var m := Props.mat(-1.25, 0.95)
	m.add_to_group("noframe")
	root.add_child(m)


static func _keys(lift_deg: float, pel: Vector3) -> Dictionary:
	var pp := r(-90.0 - lift_deg)
	return {"pelvis": pel, "pelvis_pitch": pp, "lumbar_pitch": pp, "thorax_pitch": r(-90.0 - lift_deg * 0.85),
		"head_pitch": r(-90.0)}


func pose(u: float) -> Dictionary:
	var lift := LIFT * u
	var t0 := Mannequin.torso(_keys(lift, Vector3.ZERO))
	var pel: Vector3 = shoulder - (t0.sh_l + t0.sh_r) * 0.5
	var p := _keys(lift, pel)
	var t := Mannequin.torso(p)
	# right foot flat under the knee
	p["ankle_r"] = Vector3(FOOT_X, MAT + Mannequin.ANKLE_H, Mannequin.HIP_W + 0.01)
	p["foot_fwd_r"] = Vector3.RIGHT
	p["knee_pole_r"] = Vector3(0.3, 1, 0.1)
	# left leg held with the knee toward the chest: fixed in the pelvis frame (thigh ~30° past vertical toward the
	# head, shin about level), so it rides with the hips
	var bp: Basis = t.bpel
	var rest_b := Basis(Vector3.BACK, r(90.0))   # the pelvis frame when lying flat (pitch -90)
	var th_dir := Vector3(-sin(r(30.0)), cos(r(30.0)), 0)
	var knee_flat: Vector3 = th_dir * Mannequin.THIGH
	var shin_dir := Vector3(cos(r(-12.0)), sin(r(-12.0)), 0)   # shin relaxed, roughly level, knee bent ~110°
	var ank_flat := knee_flat + shin_dir * (Mannequin.SHIN - 0.01)
	var to_now: Basis = bp * rest_b.inverse()
	p["ankle_l"] = t.hip_l + to_now * ank_flat
	p["foot_fwd_l"] = to_now * Vector3(0.5, 1, 0).normalized()
	p["foot_up_l"] = to_now * Vector3(-1, 0.5, 0).normalized()
	p["knee_pole_l"] = to_now * Vector3(-0.3, 1, -0.1)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.015
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = Vector3(shoulder.x + sqrt(reach * reach - pow(0.3 - Mannequin.SH_W, 2) - pow(shoulder.y - MAT - 0.03, 2)), MAT + 0.03, sg * 0.3)
		p["elbow_pole_" + s] = Vector3(0, -1, sg * 0.5)
		p["grip_" + s] = 0.0
	return p
