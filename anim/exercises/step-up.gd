## Step-up, one side shown (left leg works): face a knee-high box with the whole left foot on top; drive through
## that foot to stand tall on the box (the right foot just follows, no push from it), then step the right foot back
## down slowly. Chest tall.
extends Exercise

const BOX := 0.40
const BOX_X := 0.18          # front edge of the box
const FOOT_X := 0.36         # left ankle on the box
const Z := 0.1

var leg := 0.0


func _init() -> void:
	view = "side"
	cam = {"azimuth": 18.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.2, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	Mannequin._measure()
	leg = Mannequin.THIGH + Mannequin.SHIN


func build(root: Node3D) -> void:
	root.add_child(PropsHome.plyo_box(BOX_X, BOX_X + 0.5, BOX, 0.6))


func pose(u: float) -> Dictionary:
	var k := ease_io(u)
	var lean := r(lerpf(14.0, 2.0, k))
	var p := {
		"pelvis": Vector3(lerpf(0.04, FOOT_X - 0.02, k), lerpf(0.90, BOX + 0.93, k), 0),
		"pelvis_pitch": lean,
		"lumbar_pitch": lean,
		"thorax_pitch": lean * 0.9,
		"head_pitch": lean * 0.3,
	}
	BW.foot_flat(p, "l", FOOT_X, -Z, BOX)
	p["knee_pole_l"] = Vector3(1, 0, -0.08)
	# right foot: on the floor behind, rises on its toes, then follows up to land beside the left foot
	var t := Mannequin.torso(p)
	var f := ease_io(clampf((u - 0.3) / 0.7, 0.0, 1.0))
	var floor_a := Vector3(-0.12, Mannequin.ANKLE_H, Z)
	var box_a := Vector3(FOOT_X, BOX + Mannequin.ANKLE_H, Z)
	var a := floor_a.lerp(box_a, f) + Vector3(0, 0.16 * sin(f * PI), 0)
	var hip: Vector3 = t.hip_r
	if a.distance_to(hip) > leg - 0.01:   # still on the floor: hang the foot from the hip (toes trail)
		a = hip + (a - hip).normalized() * (leg - 0.01)
	a.y = maxf(a.y, Mannequin.ANKLE_H)
	p["ankle_r"] = a
	var heel := clampf((u - 0.05) / 0.4, 0.0, 1.0) * (1.0 - f)
	var fa := r(35.0 * heel)
	p["foot_fwd_r"] = Vector3(cos(fa), -sin(fa), 0)
	p["foot_up_r"] = Vector3(sin(fa), cos(fa), 0)
	p["knee_pole_r"] = Vector3(1, 0, 0.05)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var sw := r(lerpf(-12.0, 4.0, k) * (1.0 if s == "r" else -1.0))   # small natural arm swing
		p["hand_" + s] = sh + Vector3(sin(sw), -cos(sw), 0) * reach + Vector3(0, 0, sg * 0.05)
		p["elbow_pole_" + s] = Vector3(-1, 0, sg * 0.3)
		p["grip_" + s] = 0.4
	return p
