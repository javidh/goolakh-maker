## Leg press (45-degree sled): back and hips flat on the pad, feet shoulder-width mid-platform, hands on the side
## handles; lower the platform until the knees are about 90 degrees (hips stay down), push back up without locking
## the knees hard. The machine (seat, back pad, rails, sled with platform and weight horns) is built here.
extends Exercise

const RAIL := Vector3(0.7071, 0.7071, 0)   # sled travel direction (up and away)
const PEL := Vector3(0.0, 0.42, 0)
const RECLINE := -50.0                     # torso pitch: back pad reclined

var sled: Node3D
var s_top := 0.0
var s_bot := 0.0
var foot_off := Vector3.ZERO               # platform surface point relative to the hip line


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 34.0, "fov": 28.0}
	phases = [[0.45, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.05, 1.0, 0.0], [0.25, 0.0, 0.0]]
	Mannequin._measure()
	# feet sit a little above the hip line on the platform so the shins end near the platform's middle
	var perp := Vector3(-RAIL.y, RAIL.x, 0)
	foot_off = perp * 0.16
	var hip: Vector3 = PEL
	var legs := Mannequin.THIGH + Mannequin.SHIN
	# platform surface distance along the rail: knees soft at the top, ~90 degrees at the bottom
	s_top = _s_for(legs * 0.96)
	s_bot = _s_for(sqrt(Mannequin.THIGH * Mannequin.THIGH + Mannequin.SHIN * Mannequin.SHIN))


## Rail position s where the hip-to-ankle distance is d.
func _s_for(d: float) -> float:
	var lo := 0.0
	var hi := 2.0
	for i in 40:
		var m := (lo + hi) * 0.5
		if (_ankle(m, 0.0) - PEL).length() < d:
			lo = m
		else:
			hi = m
	return lo


func _ankle(s: float, z: float) -> Vector3:
	return PEL + RAIL * s + foot_off - RAIL * Mannequin.ANKLE_H + Vector3(0, 0, z)


func build(root: Node3D) -> void:
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	var t := Mannequin.torso(_torso(0.0))
	# back pad along the reclined torso, seat pad under the sit bones (perpendicular to the back)
	var back_pt: Vector3 = t.pel - t.bth.x * (Mannequin.BACK_D + 0.035)
	Props.box(root, Vector3(0.07, 0.8, 0.42), back_pt + t.bth.y * 0.36, pad, Basis(Vector3.BACK, deg_to_rad(-RECLINE)))
	var seat_b := Basis(Vector3.BACK, deg_to_rad(18.0))  # seat tilts up toward the front a little
	var seat_c: Vector3 = t.pel - seat_b.y * (Mannequin.SEAT_DROP + 0.035) - seat_b.x * 0.06
	Props.box(root, Vector3(0.3, 0.07, 0.42), seat_c, pad, seat_b)
	Props.box(root, Vector3(0.08, seat_c.y - 0.05, 0.3), Vector3(seat_c.x, (seat_c.y - 0.05) * 0.5, 0), frame)
	Props.box(root, Vector3(0.08, back_pt.y + 0.2, 0.3), Vector3(back_pt.x - 0.25, (back_pt.y + 0.2) * 0.5, 0), frame)
	# side handles by the hips
	for z in [-0.3, 0.3]:
		var h := Props.cyl(root, 0.017, 0.14, steel)
		h.position = PEL + Vector3(-0.04, -0.06, z * 1.0)
	# base and rails (one each side, under the sled)
	# long frame parts stay out of the auto-framing (group "noframe") so the body fills the clip
	for z in [-0.3, 0.3]:
		Props.box(root, Vector3(2.3, 0.05, 0.06), Vector3(0.6, 0.025, z), frame).add_to_group("noframe")
	for z in [-0.34, 0.34]:
		var rail := Props.box(root, Vector3(1, 1, 1), Vector3.ZERO, frame)
		Look.span(rail, PEL + RAIL * 0.35 + Vector3(0, -0.28, z), PEL + RAIL * 1.55 + Vector3(0, -0.28, z), 0.06)
		rail.add_to_group("noframe")
		var leg := Props.box(root, Vector3(1, 1, 1), Vector3.ZERO, frame)
		var top_end := PEL + RAIL * 1.55 + Vector3(0, -0.28, z)
		Look.span(leg, Vector3(top_end.x, 0.06, z), top_end, 0.07)
		leg.add_to_group("noframe")
	# sled: platform (face toward the user), carriage, weight horns with plates
	sled = Node3D.new()
	root.add_child(sled)
	var pb := Look.frame(-RAIL, Vector3(-RAIL.y, RAIL.x, 0))
	Props.box(sled, Vector3(0.04, 0.55, 0.62), foot_off + RAIL * 0.02, pad, pb)
	Props.box(sled, Vector3(0.05, 0.6, 0.7), foot_off + RAIL * 0.07 + Vector3(0, -0.05, 0), frame, pb)
	var pm := Look.mat(Look.ACCENT, 0.7)
	for z in [-0.4]:  # far side only: a near-side plate would hide the legs from the camera
		var horn := Props.cyl(sled, 0.025, 0.18, steel)
		horn.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), foot_off + RAIL * 0.12 + Vector3(0, -0.1, z * 1.05))
		var plate := Props.cyl(sled, 0.2, 0.045, pm, 32)
		plate.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), foot_off + RAIL * 0.12 + Vector3(0, -0.1, z * 1.15))


func _torso(_u: float) -> Dictionary:
	var lean := r(RECLINE)
	return {"pelvis": PEL, "pelvis_pitch": lean + r(8.0), "lumbar_pitch": lean, "thorax_pitch": lean,
		"head_pitch": lean + r(15.0)}


func _s(u: float) -> float:
	return lerpf(s_top, s_bot, u)


func pose(u: float) -> Dictionary:
	var p := _torso(u)
	var s := _s(u)
	var knee := Vector3(-RAIL.y, RAIL.x, 0)  # knees bend up toward the chest
	for side in ["l", "r"]:
		var sg := -1.0 if side == "l" else 1.0
		p["ankle_" + side] = _ankle(s, sg * 0.16)
		p["foot_fwd_" + side] = Vector3(-RAIL.y, RAIL.x, 0)      # toes up along the platform
		p["foot_up_" + side] = -RAIL                             # sole on the platform
		p["knee_pole_" + side] = knee + Vector3(0, 0, sg * 0.15)
		p["hand_" + side] = PEL + Vector3(-0.04, -0.06, sg * 0.3)   # handles beside the seat, behind the thighs
		p["elbow_pole_" + side] = Vector3(-0.6, 0.3, sg * 0.6)
	return p


func update(u: float, _j: Dictionary) -> void:
	sled.position = PEL + RAIL * _s(u)
