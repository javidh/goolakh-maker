## Dead bug: on the back, lower back pressed down, arms straight up, hips and knees at 90° (shins level). The right arm
## reaches back overhead toward the floor while the left leg straightens out just above the floor; both return.
## Shows one side (right arm, left leg); reps are per side.
extends Exercise

const MAT := 0.012
const SPINE_H := 0.085
const ARM_SWEEP := 82.0     # degrees the reaching arm travels from vertical toward the head
const LEG_LIFT := 9.0       # the straight leg stays this many degrees above horizontal


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 30.0, "elev": 9.0, "fov": 28.0, "margin": 0.05}  # side, 30° toward the feet
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.3, 1.0, 1.0], [1.4, 1.0, 0.0], [0.3, 0.0, 0.0]]


func build(root: Node3D) -> void:
	var m := Props.mat(-1.2, 1.1)
	m.add_to_group("noframe")
	root.add_child(m)


func pose(u: float) -> Dictionary:
	var pp := r(-90.0)
	var p := {"pelvis": Vector3(0, MAT + SPINE_H, 0), "pelvis_pitch": pp, "lumbar_pitch": pp, "thorax_pitch": pp,
		"head_pitch": pp}
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.012
	var leg := Mannequin.THIGH + Mannequin.SHIN - 0.008
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var hip: Vector3 = t["hip_" + s]
		# arms: straight up over the shoulders; the right one sweeps back overhead toward the floor
		var a := r(ARM_SWEEP * u) if s == "r" else 0.0
		p["hand_" + s] = sh + Vector3(-sin(a), cos(a), 0) * reach
		p["elbow_pole_" + s] = Vector3(0, 0, sg)
		p["grip_" + s] = 0.3
		# legs: hips and knees at 90° (thigh vertical, shin level toward the feet); the left leg extends out long
		var bent := hip + Vector3.UP * Mannequin.THIGH + Vector3.RIGHT * Mannequin.SHIN
		var long := hip + Vector3(cos(r(LEG_LIFT)), sin(r(LEG_LIFT)), 0) * leg
		var k := ease_io(u) if s == "l" else 0.0
		var ank := bent.lerp(long, k)
		# keep the hip-ankle distance reachable along the way (the knee opens as the leg extends)
		var d := (ank - hip)
		var dmin := sqrt(Mannequin.THIGH * Mannequin.THIGH + Mannequin.SHIN * Mannequin.SHIN)
		if d.length() < dmin:
			ank = hip + d.normalized() * dmin
		p["ankle_" + s] = Vector3(ank.x, ank.y, sg * (Mannequin.HIP_W + 0.01))
		p["foot_fwd_" + s] = Vector3(0.3, 1, 0).normalized()   # ankles neutral: toes toward the ceiling
		p["foot_up_" + s] = Vector3(-1, 0.3, 0).normalized()
		p["knee_pole_" + s] = Vector3(0.6, 1, sg * 0.1)
	return p
