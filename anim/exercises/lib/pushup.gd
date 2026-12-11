## Push-up family (floor, wall, decline, close grip, triceps extension): a straight body pivoting at the ankles,
## hands flat on a surface. Subclasses set the fields in _init() and call setup(); u = 0 top (arms long), 1 bottom.
class_name PushUp
extends Exercise

var wrist := Vector3(0.02, 0.03, 0)   # wrist joint (z = 0 line); hands at z = ±hand_z
var hand_z := 0.27
var surf_n := Vector3.UP              # surface normal, pointing toward the body
var surf_p := Vector3.ZERO            # a point on the hand surface
var fingers := Vector3.RIGHT
var palm := Vector3.DOWN
var gap := 0.06                       # chest front to the surface plane at the bottom
var ankle := Vector3(-1.2, 0.12, 0)
var feet_w := 0.1
var feet_flat := false
var toe_dir := Vector3(0.55, -0.83, 0)
var elbow_pole := Vector3(-0.8, 0.3, 0.8)   # z is mirrored per side
var head_tuck := 8.0
var align := true                     # move the feet so the shoulders sit over the hands at the bottom
var align_dx := 0.03                  # shoulders this far ahead of the wrists at the bottom
var phi_lo := -45.0
var phi_hi := 89.0
var top_phi := 0.0
var bottom_phi := 0.0
var bottom_fn: Callable               # optional: f(phi) rising, 0 at the bottom (default: chest gap)


func setup() -> void:
	Mannequin._measure()
	var reach := Mannequin.UPPER + Mannequin.FORE
	if align:
		for i in 25:
			bottom_phi = _bottom()
			var t := Mannequin.torso(BW.plank_line(ankle, bottom_phi, head_tuck))
			ankle.x -= BW.sh_mid(t).x - (wrist.x + align_dx)
	bottom_phi = _bottom()
	top_phi = BW.solve(func(ph: float) -> float:
		var t := Mannequin.torso(BW.plank_line(ankle, ph, head_tuck))
		var sh := Vector3(BW.sh_mid(t).x, BW.sh_mid(t).y, 0)
		return sh.distance_to(Vector3(wrist.x, wrist.y, 0) + Vector3(0, 0, 0)) - _arm(reach - 0.035), r(phi_lo), r(phi_hi))


## Shoulder-to-wrist distance in the side plane that gives `d` in 3D (hands sit wider than the shoulders).
func _arm(d: float) -> float:
	var dz := hand_z - Mannequin.SH_W
	return sqrt(maxf(d * d - dz * dz, 0.01))


func _bottom() -> float:
	if bottom_fn.is_valid():
		return BW.solve(bottom_fn, r(phi_lo), r(phi_hi))
	return BW.solve(func(ph: float) -> float:
		var t := Mannequin.torso(BW.plank_line(ankle, ph, head_tuck))
		return (BW.chest(t) - surf_p).dot(surf_n) - gap, r(phi_lo), r(phi_hi))


func pose(u: float) -> Dictionary:
	var p := BW.plank_line(ankle, lerpf(top_phi, bottom_phi, u), head_tuck)
	if feet_flat:
		for s in ["l", "r"]:
			BW.foot_flat(p, s, ankle.x, (-1.0 if s == "l" else 1.0) * feet_w, ankle.y - Mannequin.ANKLE_H)
			p["knee_pole_" + s] = Vector3(0, -1, 0)
	else:
		BW.toes(p, ankle, feet_w, toe_dir)
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		BW.flat_hand(p, s, wrist + Vector3(0, 0, sg * hand_z), t["sh_" + s], fingers, palm)
		p["elbow_pole_" + s] = Vector3(elbow_pole.x, elbow_pole.y, sg * elbow_pole.z)
	return p
