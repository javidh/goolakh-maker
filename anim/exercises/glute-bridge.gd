## Glute bridge: on the back, knees bent, feet flat hip-width, arms on the floor; push through the heels and lift the
## hips until knees, hips and shoulders are in a line, squeeze 1 s, lower slowly. Ribs down, shoulders stay down.
extends Exercise

const MAT := 0.012
const SPINE_H := 0.085    # spine line above the mat when lying flat on the back
const LIFT := 27.0        # degrees the trunk tilts up at the top (shoulders stay on the floor)
const FOOT_X := 0.36      # ankles this far from the pelvis toward the feet (knees ~90° at the top)

var shoulder := Vector3.ZERO  # pivot: where the upper back rests


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 10.0, "fov": 24.0, "margin": 0.05}  # pure side at hip height, 10° above: glutes and hamstrings in profile
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [1.0, 1.0, 1.0], [2.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	var t := Mannequin.torso(_keys(0.0, Vector3(0, MAT + SPINE_H, 0)))
	shoulder = (t.sh_l + t.sh_r) * 0.5


func build(root: Node3D) -> void:
	var m := Props.mat(-1.25, 0.95)
	m.add_to_group("noframe")
	root.add_child(m)


## Supine: pitch -90 lies the trunk along -X (head toward -X). Lifting tilts it further (-90 - lift).
static func _keys(lift_deg: float, pel: Vector3) -> Dictionary:
	var pp := r(-90.0 - lift_deg)
	return {"pelvis": pel, "pelvis_pitch": pp, "lumbar_pitch": pp, "thorax_pitch": r(-90.0 - lift_deg * 0.85),
		"head_pitch": r(-90.0)}


func pose(u: float) -> Dictionary:
	var lift := LIFT * u
	# rotate about the shoulders: find the pelvis that keeps the shoulders where they rest
	var t0 := Mannequin.torso(_keys(lift, Vector3.ZERO))
	var sh0: Vector3 = (t0.sh_l + t0.sh_r) * 0.5
	var pel := shoulder - sh0
	var p := _keys(lift, pel)
	var px0 := 0.0  # pelvis x when lying flat
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(px0 + FOOT_X, MAT + Mannequin.ANKLE_H, sg * (Mannequin.HIP_W + 0.01))
		p["foot_fwd_" + s] = Vector3.RIGHT
		p["knee_pole_" + s] = Vector3(0.3, 1, sg * 0.1)
		# arms long on the floor beside the body, palms down
		var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.015
		p["hand_" + s] = Vector3(shoulder.x + sqrt(reach * reach - pow(0.3 - Mannequin.SH_W, 2) - pow(shoulder.y - MAT - 0.03, 2)), MAT + 0.03, sg * 0.3)
		p["elbow_pole_" + s] = Vector3(0, -1, sg * 0.5)
		p["grip_" + s] = 0.0  # palms flat on the floor
	return p
