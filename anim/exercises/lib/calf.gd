## Calf raise on a step edge (both feet or one): balls of the feet on the edge, heels free; rise as high as possible,
## pause, lower the heels below the step for a full stretch. Knees straight (not locked), body vertical over the
## balls. One hand on a rail for balance. u: 0 = heels at the bottom (stretch), 1 = top.
class_name CalfRaise
extends Exercise

const STEP := 0.18
const EDGE := 0.0          # step's back edge (the step runs toward +X)
const BALL_X := 0.035      # balls of the feet just on the edge
const RAIL_Z := -0.40
const RAIL_Y := STEP + 1.0
const DOWN := -22.0        # heel below the edge (deg)
const UP := 34.0

var single := false


func build(root: Node3D) -> void:
	root.add_child(PropsHome.step(EDGE, STEP, 0.34, 1.1))
	root.add_child(PropsHome.rail(EDGE + 0.05, RAIL_Z, RAIL_Y, 0.7))


func pose(u: float) -> Dictionary:
	var deg := lerpf(DOWN, UP, u)
	var p := {}
	var zl := -0.03 if single else -0.11
	BW.heel_up(p, "l", Vector3(BALL_X, STEP, zl), deg)
	var al: Vector3 = p.ankle_l
	var pz := -0.03 if single else 0.0
	var leg := Mannequin.THIGH + Mannequin.SHIN - 0.012
	var px := BALL_X - 0.06
	var dz := (pz - Mannequin.HIP_W) - al.z
	var dx := px - al.x
	p["pelvis"] = Vector3(px, al.y + sqrt(leg * leg - dx * dx - dz * dz), pz)
	p["pelvis_pitch"] = r(1.0)
	p["lumbar_pitch"] = r(0.0)
	p["thorax_pitch"] = r(-1.0)
	p["head_pitch"] = r(0.0)
	p["knee_pole_l"] = Vector3(1, 0, 0)
	if single:
		# right foot hooked behind the left ankle, knee bent
		p["ankle_r"] = al + Vector3(-0.13, 0.12, 0.07)
		p["foot_fwd_r"] = Vector3(0.6, -0.8, -0.1).normalized()
		p["foot_up_r"] = Vector3(0.8, 0.6, 0).normalized()
		p["knee_pole_r"] = Vector3(1, 0, 0.1)
	else:
		BW.heel_up(p, "r", Vector3(BALL_X, STEP, 0.11), deg)
		p["knee_pole_r"] = Vector3(1, 0, 0)
	var t := Mannequin.torso(p)
	# left hand rests on the rail; right hand on the hip
	p["hand_l"] = Vector3(t.sh_l.x + 0.1, RAIL_Y + 0.01, RAIL_Z)
	p["elbow_pole_l"] = Vector3(-0.5, -1, -0.4)
	p["hand_r"] = t.pel + Vector3(0.0, 0.12, Mannequin.HIP_W + 0.085)
	p["elbow_pole_r"] = Vector3(-0.5, 0, 1)
	return p
