## Pike push-up family: hands on the floor, legs straight to the feet (floor or bench), hips high; the head lowers
## toward the floor in front of the hands, elbows ~45° from the body. Legs pivot at the ankles (angle alpha above
## horizontal toward the hands), trunk pitch beta (> 90 = upside down). u = 0 top (arms long), 1 bottom.
class_name Pike
extends Exercise

const MAT := 0.012
var wrist := Vector3(0, MAT + 0.03, 0)
var hand_z := 0.25
var ankle := Vector3.ZERO
var toe_dir := Vector3(0.55, -0.83, 0)
var beta0 := 128.0       # trunk pitch at the top (deg)
var beta1 := 150.0       # at the bottom
var arm_back := 0.10     # top: shoulders this far behind the wrists
var crown_gap := 0.07    # bottom: top of the head this far above the floor
var alpha0 := 0.0
var alpha1 := 0.0
var leg := 0.0


func _keys(alpha: float, beta: float) -> Dictionary:
	var hip := ankle + Vector3(cos(alpha), sin(alpha), 0) * leg
	return {"pelvis": hip, "pelvis_pitch": beta, "lumbar_pitch": beta, "thorax_pitch": beta, "head_pitch": beta - r(8.0)}


static func crown(t: Dictionary) -> Vector3:
	return t.pos.head + t.bhead.y * 0.2


func setup(_top_alpha := 0.0) -> void:
	Mannequin._measure()
	leg = Mannequin.THIGH + Mannequin.SHIN - 0.006
	var reach := sqrt(pow(Mannequin.UPPER + Mannequin.FORE - 0.035, 2) - pow(hand_z - Mannequin.SH_W, 2))
	# top: place the ankles so the shoulders sit arm_back behind the wrists on straight arms
	var sh_top := Vector3(wrist.x - arm_back, wrist.y + sqrt(reach * reach - arm_back * arm_back), 0)
	# top: leg angle that puts the shoulders at the right height, then slide the feet so they sit arm_back behind
	alpha0 = BW.solve(func(a: float) -> float:
		return BW.sh_mid(Mannequin.torso(_keys_at(Vector3.ZERO, a, r(beta0)))).y + ankle.y - sh_top.y, r(0.0), r(89.0))
	ankle.x = sh_top.x - BW.sh_mid(Mannequin.torso(_keys_at(Vector3.ZERO, alpha0, r(beta0)))).x
	alpha1 = BW.solve(func(a: float) -> float:
		var t := Mannequin.torso(_keys(a, r(beta1)))
		return crown(t).y - (MAT + crown_gap), r(0.0), alpha0)


## keys with the ankle at origin (to measure offsets)
func _keys_at(o: Vector3, alpha: float, beta: float) -> Dictionary:
	var hip := o + Vector3(cos(alpha), sin(alpha), 0) * (Mannequin.THIGH + Mannequin.SHIN - 0.006)
	return {"pelvis": hip, "pelvis_pitch": beta, "lumbar_pitch": beta, "thorax_pitch": beta}


func pose(u: float) -> Dictionary:
	var p := _keys(lerpf(alpha0, alpha1, u), lerpf(r(beta0), r(beta1), u))
	BW.toes(p, ankle, 0.1, toe_dir)
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		BW.flat_hand(p, s, wrist + Vector3(0, 0, sg * hand_z), t["sh_" + s], Vector3.RIGHT, Vector3.DOWN)
		p["elbow_pole_" + s] = Vector3(-0.8, 0.1, sg * 0.6)
	return p
