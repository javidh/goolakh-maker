## Sliding leg curl (towel): on the back, heels on a towel on a smooth floor, hips lifted into a straight line from
## shoulders to heels; pull the heels in toward the glutes while the hips rise higher, then slide the heels slowly
## back out, hips staying up the whole time. u: 0 = legs long (hips up), 1 = heels in.
extends Exercise

const MAT := 0.012
const SPINE_H := 0.085
const LIFT_LONG := 11.0    # trunk tilt with the legs long (body straight from the shoulders to the heels)
const LIFT_IN := 27.0      # bridge top with the heels in
const HEEL_IN := 0.36      # ankles this far from the resting pelvis toward the feet
const ANK_Y := 0.075       # ankle joint above the floor when resting on the heel, toes up

var shoulder := Vector3.ZERO
var long_x := 0.0
var towel: Node3D


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 10.0, "fov": 24.0, "margin": 0.05}
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	var t := Mannequin.torso(_keys(0.0, Vector3(0, MAT + SPINE_H, 0)))
	shoulder = (t.sh_l + t.sh_r) * 0.5
	# legs long: ankles where a straight leg from the lifted hips meets the floor
	var tl := Mannequin.torso(_at(LIFT_LONG))
	var hip: Vector3 = tl.hip_r
	var leg := Mannequin.THIGH + Mannequin.SHIN - 0.01
	long_x = hip.x + sqrt(leg * leg - pow(hip.y - ANK_Y, 2))


func build(root: Node3D) -> void:
	var m := Props.mat(-1.25, -0.05)
	m.add_to_group("noframe")
	root.add_child(m)
	towel = PropsHome.towel(0.3, 0.36)
	root.add_child(towel)


static func _keys(lift_deg: float, pel: Vector3) -> Dictionary:
	var pp := r(-90.0 - lift_deg)
	return {"pelvis": pel, "pelvis_pitch": pp, "lumbar_pitch": pp, "thorax_pitch": r(-90.0 - lift_deg * 0.85),
		"head_pitch": r(-90.0)}


func _at(lift: float) -> Dictionary:
	var t0 := Mannequin.torso(_keys(lift, Vector3.ZERO))
	return _keys(lift, shoulder - (t0.sh_l + t0.sh_r) * 0.5)


func pose(u: float) -> Dictionary:
	var k := ease_io(u)
	var p := _at(lerpf(LIFT_LONG, LIFT_IN, k))
	var ax := lerpf(long_x, HEEL_IN, k)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(ax, MAT * 0.0 + 0.012 + ANK_Y - 0.012, sg * (Mannequin.HIP_W + 0.01))
		# on the heels, toes up; the foot tips a little flatter as the heels come in
		var fa := r(lerpf(80.0, 55.0, k))
		p["foot_fwd_" + s] = Vector3(cos(fa), sin(fa), 0)
		p["foot_up_" + s] = Vector3(-sin(fa), cos(fa), 0)
		p["knee_pole_" + s] = Vector3(0.3, 1, sg * 0.1)
		var reach := Mannequin.UPPER + Mannequin.FORE - 0.02
		var wrist := Vector3(shoulder.x + sqrt(reach * reach - pow(0.3 - Mannequin.SH_W, 2) - pow(shoulder.y - MAT - 0.03, 2)), MAT + 0.03, sg * 0.3)
		var t := Mannequin.torso(p)
		BW.flat_hand(p, s, wrist, t["sh_" + s], Vector3.RIGHT, Vector3.DOWN)
		p["elbow_pole_" + s] = Vector3(0, -1, sg * 0.5)
	return p


func update(u: float, _joints: Dictionary) -> void:
	var ax := lerpf(long_x, HEEL_IN, ease_io(u))
	towel.position = Vector3(ax - 0.02, 0.0, 0)
