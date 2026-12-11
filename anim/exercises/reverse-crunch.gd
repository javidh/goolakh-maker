## Reverse crunch: on the back, hips and knees bent (knees over the hips), hands flat by the hips; curl the hips off
## the floor toward the chest (pelvis rolls up, the lower back peels off), no swinging; lower slowly. Head stays down.
extends Exercise

const MAT := 0.012
const SPINE_H := 0.085
const CURL := 40.0         # pelvis roll at the top (deg)

var shoulder := Vector3.ZERO


func _init() -> void:
	view = "side"
	cam = {"azimuth": 10.0, "elev": 12.0, "fov": 26.0, "margin": 0.05}
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	var t := Mannequin.torso(_keys(0.0, Vector3(0, MAT + SPINE_H, 0)))
	shoulder = (t.sh_l + t.sh_r) * 0.5


func build(root: Node3D) -> void:
	var m := Props.mat(-1.25, 0.6)
	m.add_to_group("noframe")
	root.add_child(m)


## Supine: thorax flat (pitch -90); the pelvis and lumbar roll further (more negative) as the hips curl up.
static func _keys(c: float, pel: Vector3) -> Dictionary:
	return {"pelvis": pel, "pelvis_pitch": r(-90.0 - c), "lumbar_pitch": r(-90.0 - c * 0.55), "thorax_pitch": r(-90.0 - c * 0.08),
		"head_pitch": r(-90.0)}


func pose(u: float) -> Dictionary:
	var c := CURL * u
	# keep the upper back where it rests: shift the pelvis so the shoulders stay put
	var t0 := Mannequin.torso(_keys(c, Vector3.ZERO))
	var pel: Vector3 = shoulder - (t0.sh_l + t0.sh_r) * 0.5
	var p := _keys(c, pel)
	var t := Mannequin.torso(p)
	var to_now: Basis = t.bpel * Basis(Vector3.BACK, r(90.0)).inverse()
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		# legs fixed to the pelvis, knee locked at 90° (coach round 5): at the start the thighs lean ~40° toward the
		# feet and the shins slope down; the pelvis roll brings the thighs to vertical and the shins to level, so the
		# feet never rise above the knees
		var th := Vector3(sin(r(40.0)), cos(r(40.0)), 0) * Mannequin.THIGH
		var sh_dir := Vector3(cos(r(-40.0)), sin(r(-40.0)), 0)
		var ank_flat := th + sh_dir * (Mannequin.SHIN - 0.01)
		p["ankle_" + s] = t["hip_" + s] + to_now * ank_flat + Vector3(0, 0, sg * 0.01)
		p["foot_fwd_" + s] = to_now * Vector3(0.64, 0.77, 0)   # ankles neutral (foot square to the shin)
		p["foot_up_" + s] = to_now * Vector3(-0.77, 0.64, 0)
		p["knee_pole_" + s] = to_now * Vector3(1, 1, sg * 0.1)
		# arms long on the floor beside the body, palms down
		var reach := Mannequin.UPPER + Mannequin.FORE - 0.02
		var wrist := Vector3(shoulder.x + sqrt(reach * reach - pow(0.27 - Mannequin.SH_W, 2) - pow(shoulder.y - MAT - 0.03, 2)), MAT + 0.03, sg * 0.27)
		BW.flat_hand(p, s, wrist, t["sh_" + s], Vector3.RIGHT, Vector3.DOWN)
		p["elbow_pole_" + s] = Vector3(0, -1, sg * 0.5)
	return p
