## Superman: face down on the mat, arms long overhead; squeeze the glutes and lift the arms, chest and legs a little
## (a long, low body, gaze stays on the floor), hold 2 s, lower.
extends Exercise

const MAT := 0.012
const FRONT := 0.105       # hip joints above the floor lying face down
const CHEST := 11.0        # trunk lift (deg)
const LEGS := 9.0
const ARMS := 15.0


func _init() -> void:
	view = "side"
	cam = {"azimuth": 18.0, "elev": 14.0, "fov": 26.0, "margin": 0.05}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [2.0, 1.0, 1.0], [1.3, 1.0, 0.0], [0.3, 0.0, 0.0]]


func build(root: Node3D) -> void:
	var m := Props.mat(-1.15, 1.25)
	m.add_to_group("noframe")
	root.add_child(m)


func pose(u: float) -> Dictionary:
	var k := u
	# prone: pitch +90 lays the trunk along +X face down (head toward +X); lifting the chest lowers the pitch
	var p := {"pelvis": Vector3(0, MAT + FRONT, 0), "pelvis_pitch": r(90.0), "lumbar_pitch": r(90.0 - CHEST * 0.45 * k),
		"thorax_pitch": r(90.0 - CHEST * k), "head_pitch": r(90.0 - CHEST * k + 4.0)}   # head in line: eyes on the floor
	var t := Mannequin.torso(p)
	var leg := Mannequin.THIGH + Mannequin.SHIN - 0.008
	var la := r(LEGS * k)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hip: Vector3 = t["hip_" + s]
		var a: Vector3 = hip + Vector3(-cos(la), sin(la), 0) * leg
		p["ankle_" + s] = Vector3(a.x, maxf(a.y, MAT + 0.05), sg * (Mannequin.HIP_W + 0.01))
		p["foot_fwd_" + s] = Vector3(-cos(la) * 0.9, -0.45, 0).normalized()   # toes pointed back
		p["foot_up_" + s] = Vector3(-0.45, 0.9, 0).normalized()
		p["knee_pole_" + s] = Vector3(0, -1, 0)
		# arms long overhead, a little wider than the shoulders; lift with the chest
		var sh: Vector3 = t["sh_" + s]
		var aa := r(ARMS * k)
		var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02
		var dir := Vector3(cos(aa), sin(aa), sg * 0.12).normalized()
		var h := sh + dir * reach
		h.y = maxf(h.y, MAT + 0.035)
		p["hand_" + s] = h
		p["elbow_pole_" + s] = Vector3(0, 1, sg * 0.3)
		p["grip_" + s] = 0.15
	return p
