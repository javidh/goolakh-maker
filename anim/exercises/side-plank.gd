## Side plank (forearm), left side down: elbow right under the shoulder, forearm pointing forward, feet stacked, hips
## lifted so ankles, hips and shoulders make one straight line; top hand on the hip. An isometric hold: the loop is
## one slow breath; hips stay high and the body does not roll forward.
extends Exercise

const MAT := 0.012
const ELBOW_Y := MAT + 0.045
const ANK_Y := MAT + 0.048      # lower ankle above the mat, foot on its outer edge

var tilt := 0.0
var pel0 := Vector3.ZERO


func _init() -> void:
	view = "front"
	cam = {"azimuth": 38.0, "elev": 22.0, "fov": 28.0, "margin": 0.06}  # front-side: the forearm on the mat reads across the frame
	phases = [[1.5, 0.0, 1.0], [1.5, 1.0, 0.0]]
	Mannequin._measure()
	# tilt of the body line (head up) so the shoulder sits UPPER above the elbow while the lower ankle rests on the mat
	tilt = BW.solve(func(b: float) -> float:
		var t := Mannequin.torso(_keys(b, Vector3.ZERO))
		return (t.sh_l.y - _ankle_l(t).y) - ((ELBOW_Y + Mannequin.UPPER) - ANK_Y), 0.0, r(40.0))
	var t0 := Mannequin.torso(_keys(tilt, Vector3.ZERO))
	pel0 = Vector3(0, (ELBOW_Y + Mannequin.UPPER) - t0.sh_l.y, -t0.sh_l.z)   # left shoulder over z = 0


## Body rolled onto its left side: head toward -Z, right side up, raised by b.
static func _keys(b: float, pel: Vector3, breath := 0.0) -> Dictionary:
	return {"pelvis": pel, "root": Basis(Vector3.RIGHT, -(PI / 2 - b)), "pelvis_pitch": 0.0, "lumbar_pitch": 0.0,
		"thorax_pitch": -r(0.25) * breath, "head_pitch": 0.0, "scap_up": 0.002 * breath}


static func _ankle_l(t: Dictionary) -> Vector3:
	return t.hip_l - t.bpel.y * (Mannequin.THIGH + Mannequin.SHIN - 0.006)


func build(root: Node3D) -> void:
	var m := Props.mat(-0.35, 0.35, 2.1)
	m.add_to_group("noframe")
	root.add_child(m)


func pose(u: float) -> Dictionary:
	var p := _keys(tilt, pel0, u)
	var t := Mannequin.torso(p)
	var yb: Vector3 = t.bpel.y
	var zb: Vector3 = t.bpel.z
	var al := _ankle_l(t)
	p["ankle_l"] = al
	p["ankle_r"] = al + zb * 0.1      # stacked on top
	for s in ["l", "r"]:
		p["foot_fwd_" + s] = Vector3.RIGHT
		p["foot_up_" + s] = yb
		p["knee_pole_" + s] = Vector3.RIGHT
	# bottom (left) forearm on the mat, elbow under the shoulder, forearm pointing forward
	var sh: Vector3 = t.sh_l
	var elbow := Vector3(sh.x, ELBOW_Y, sh.z)
	# forearm flat on the mat pointing forward: the IK end sits exactly one forearm+grip ahead, so the elbow lands
	# right under the shoulder (coach round 5)
	p["hand_l"] = elbow + Vector3.RIGHT * (Mannequin.FORE + Mannequin.GRIP)
	p["elbow_pole_l"] = Vector3(-1, -1, 0)
	p["finger_dir_l"] = Vector3.RIGHT
	p["palm_l"] = Vector3.DOWN
	p["grip_l"] = 0.45
	# top (right) hand on the hip
	p["hand_r"] = t.pel + yb * 0.12 + zb * (Mannequin.HIP_W + 0.09)
	p["elbow_pole_r"] = Vector3(-0.6, 0, 0) + zb
	return p
