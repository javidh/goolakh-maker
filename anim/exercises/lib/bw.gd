## Helpers shared by the bodyweight clips (library additions, plan minor 1). Pure functions of the pose dictionary.
class_name BW
extends RefCounted


static func r(deg: float) -> float:
	return deg_to_rad(deg)


## Bisection on a monotonic f over [lo, hi]: the x where f(x) crosses 0. `rising`: f grows with x.
static func solve(f: Callable, lo: float, hi: float, rising := true) -> float:
	for i in 48:
		var mid := (lo + hi) * 0.5
		var v: float = f.call(mid)
		if (v > 0.0) == rising:
			hi = mid
		else:
			lo = mid
	return (lo + hi) * 0.5


## A foot standing on its ball at `ball` (floor point under the ball joint), heel raised by `deg` (negative: heel
## dropped below the ball, e.g. off a step edge). Toes point along +X.
static func heel_up(p: Dictionary, s: String, ball: Vector3, deg: float) -> void:
	var a := deg_to_rad(deg)
	var ff := Vector3(cos(a), -sin(a), 0)
	var fu := Vector3(sin(a), cos(a), 0)
	var rest := Vector3(0.13, -0.064, 0)   # rest foot: ball joint ~0.13 ahead of the ankle, ~0.065 below it
	p["ankle_" + s] = ball + Vector3(0, 0.008, 0) - Look.frame(ff, fu) * rest
	p["foot_fwd_" + s] = ff
	p["foot_up_" + s] = fu


## Flat foot on a surface at height y.
static func foot_flat(p: Dictionary, s: String, x: float, z: float, y := 0.0, toe_out := 0.0) -> void:
	var sg := -1.0 if s == "l" else 1.0
	var a := deg_to_rad(toe_out) * sg
	p["ankle_" + s] = Vector3(x, y + Mannequin.ANKLE_H, z)
	p["foot_fwd_" + s] = Vector3(cos(a), 0, sin(a))
	p["foot_up_" + s] = Vector3.UP


## Open hand flat on a surface: wrist at `wrist`, fingers along `fingers`, palm facing `palm` (into the surface).
## The IK end point lies GRIP beyond the wrist along the forearm (shoulder -> wrist).
static func flat_hand(p: Dictionary, s: String, wrist: Vector3, sh: Vector3, fingers: Vector3, palm: Vector3) -> void:
	p["hand_" + s] = wrist + (wrist - sh).normalized() * Mannequin.GRIP
	p["finger_dir_" + s] = fingers.normalized()
	p["palm_" + s] = palm.normalized()
	p["grip_" + s] = 0.0


## Straight body pivoting at the ankles (push-up family), facing +X; phi = body angle above horizontal.
## `head_tuck`: degrees the head drops below the body line (gaze down).
static func plank_line(ankle: Vector3, phi: float, head_tuck := 8.0) -> Dictionary:
	var d := Vector3(cos(phi), sin(phi), 0)
	var hip := ankle + d * (Mannequin.THIGH + Mannequin.SHIN - 0.004)
	var lean := PI / 2 - phi
	return {"pelvis": hip, "pelvis_pitch": lean, "lumbar_pitch": lean, "thorax_pitch": lean,
		"head_pitch": lean - r(head_tuck)}


## Chest front point (nipple height) of torso t.
static func chest(t: Dictionary) -> Vector3:
	return t.pos.spine_03 + t.bth.x * Mannequin.CHEST_D


## Shoulder centre of torso t.
static func sh_mid(t: Dictionary) -> Vector3:
	return (t.sh_l + t.sh_r) * 0.5


## Both legs straight along the body line, feet on the toes (heels up), ankles at `ankle` ± half_w.
static func toes(p: Dictionary, ankle: Vector3, half_w: float, toe_dir := Vector3(0.55, -0.83, 0)) -> void:
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(ankle.x, ankle.y, sg * half_w)
		p["foot_fwd_" + s] = toe_dir.normalized()
		p["foot_up_" + s] = Vector3(-toe_dir.y, toe_dir.x, 0).normalized()
		p["knee_pole_" + s] = Vector3(0, -1, 0)


## Front of the face (nose tip, roughly) of torso t.
static func face(t: Dictionary) -> Vector3:
	return t.pos.head + t.bhead.y * 0.09 + t.bhead.x * 0.105


## Keep a swinging foot within reach of its hip: pull the ankle toward the hip when the leg would over-stretch.
static func reach_ankle(p: Dictionary, s: String, slack := 0.006) -> void:
	var t := Mannequin.torso(p)
	var hip: Vector3 = t["hip_" + s]
	var a: Vector3 = p["ankle_" + s]
	var leg := Mannequin.THIGH + Mannequin.SHIN - slack
	if a.distance_to(hip) > leg:
		p["ankle_" + s] = hip + (a - hip).normalized() * leg
