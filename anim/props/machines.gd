## More gym props from primitives (library additions, D-011): kettlebell, leg-extension machine, hip
## adduction/abduction machine, 45-degree back-extension bench. Same style and materials as props.gd (Look palette);
## props know nothing about the mannequin: exercises place them and move their named children.
class_name PropsMachines
extends RefCounted


static func _frame() -> StandardMaterial3D:
	return Look.mat(Look.FRAME, 0.6, 0.15)


static func _pad() -> StandardMaterial3D:
	return Look.mat(Look.PAD, 0.9)


static func _steel() -> StandardMaterial3D:
	return Look.mat(Look.STEEL, 0.35, 0.8)


## Kettlebell: origin at the centre of the handle's grip bar (along local Z), bell body below along local -Y.
static func kettlebell(r := 0.1) -> Node3D:
	var n := Node3D.new()
	var bell := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = r
	sm.height = r * 2.0
	bell.mesh = sm
	bell.material_override = Look.mat(Look.ACCENT, 0.7)
	bell.position = Vector3(0, -r * 1.45, 0)
	bell.scale = Vector3(1, 0.95, 1)
	n.add_child(bell)
	# flat base
	var base := Props.cyl(n, r * 0.62, 0.02, Look.mat(Look.ACCENT, 0.7))
	base.position = Vector3(0, -r * 2.38, 0)
	# handle: a bar along Z and two horns down into the bell
	var bar := Props.cyl(n, 0.016, 0.13, _steel(), 12)
	bar.basis = Basis(Vector3.RIGHT, PI / 2)
	for s in [-1.0, 1.0]:
		var horn := Props.cyl(n, 0.016, 1.0, Look.mat(Look.ACCENT, 0.7), 12)
		Look.span(horn, Vector3(0, 0, s * 0.065), Vector3(0, -r * 0.75, s * r * 0.62))
	return n


## Seated machine shell: seat pad (top at seat_top, from x0 to x1), back pad leaning back `recline` degrees from
## vertical whose front surface passes through back_pt, a centre post and a base. Returns the node.
static func seat(seat_top: float, x0: float, x1: float, recline: float, back_pt: Vector3, width := 0.42) -> Node3D:
	var n := Node3D.new()
	var t := 0.07
	Props.box(n, Vector3(x1 - x0, t, width), Vector3((x0 + x1) * 0.5, seat_top - t * 0.5, 0), _pad())
	var a := deg_to_rad(recline)
	var up := Vector3(-sin(a), cos(a), 0)
	var nrm := Vector3(cos(a), sin(a), 0)
	var s0 := (seat_top + 0.03 - back_pt.y) / up.y
	var bottom := back_pt + up * s0
	var plen := 0.72
	Props.box(n, Vector3(t, plen, width - 0.04), bottom + up * plen * 0.5 - nrm * t * 0.5, _pad(), Look.frame(nrm, up))
	# post under the seat, a strut behind the back pad, base rails
	Props.box(n, Vector3(0.08, seat_top - t, 0.08), Vector3((x0 + x1) * 0.5, (seat_top - t) * 0.5, 0), _frame())
	var strut := Props.box(n, Vector3(1, 1, 1), Vector3.ZERO, _frame())
	Look.span(strut, Vector3(x0 - 0.05, 0.05, 0), bottom + up * plen * 0.6 - nrm * (t + 0.03), 0.07)
	Props.box(n, Vector3(x1 - x0 + 0.5, 0.05, 0.08), Vector3((x0 + x1) * 0.5 - 0.15, 0.025, 0), _frame())
	for x in [x0 - 0.35, x1 + 0.05]:
		Props.box(n, Vector3(0.08, 0.05, 0.6), Vector3(x, 0.025, 0), _frame())
	return n


## Side handles: short horizontal grips along X at each pos (world), on a post down to the seat frame.
static func handles(parent: Node3D, pts: Array) -> void:
	for p in pts:
		var g := Props.cyl(parent, 0.017, 0.14, Look.mat(Look.ACCENT, 0.7))
		g.transform = Transform3D(Basis(Vector3.BACK, PI / 2), p)
		var post := Props.box(parent, Vector3(0.03, 0.03, 0.03), Vector3.ZERO, _steel())
		Look.span(post, p - Vector3(0.07, 0, 0), p - Vector3(0.07, 0.18, 0), 0.03)


## Leg-extension machine: seat shell + pivot hub outside the right knee at `pivot` (world, z>0) + lever child "lever"
## (rotate it about Z; at angle 0 it hangs straight down) carrying the shin roller `roller_len` below the pivot.
## Weight stack behind the seat at stack_x (child "stack").
static func leg_extension(seat_top: float, x0: float, x1: float, recline: float, back_pt: Vector3, pivot: Vector3,
		roller_len: float, stack_x: float) -> Node3D:
	var n := seat(seat_top, x0, x1, recline, back_pt)
	var hub := Props.cyl(n, 0.05, 0.06, _steel())
	hub.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), pivot)
	Props.box(n, Vector3(0.07, pivot.y, 0.07), Vector3(pivot.x - 0.02, pivot.y * 0.5, pivot.z + 0.02), _frame())
	var lever := Node3D.new()
	lever.name = "lever"
	lever.position = pivot
	n.add_child(lever)
	var arm := Props.box(lever, Vector3(0.05, roller_len + 0.05, 0.04), Vector3(0, -(roller_len + 0.05) * 0.5, 0), _frame())
	arm.position.z = 0.0
	var roller := Props.cyl(lever, 0.055, 2.0 * pivot.z - 0.06, _pad())
	roller.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0, -roller_len, -pivot.z + 0.03))
	var tower := Node3D.new()
	n.add_child(tower)
	Props.box(tower, Vector3(0.10, 1.9, 0.10), Vector3(stack_x - 0.17, 0.95, 0), _frame())
	Props.box(tower, Vector3(0.5, 0.05, 0.5), Vector3(stack_x - 0.05, 0.025, 0), _frame())
	var st := Props.stack(tower, stack_x, 0.0, 0.08, 3)
	st.name = "stack"
	n.set_meta("stack", st)
	return n


## Hip adduction/abduction machine: seat shell + two leg arms pivoting about vertical axes at `pivot_x` under the
## seat front, z = ±pivot_z. Each arm (child "arm_l"/"arm_r", rotate about Y) carries a knee pad at `knee` (local to
## the arm at angle 0: forward along +X) on the inner (`inner` = true, adduction) or outer side, and a foot bar.
## Weight stack behind the seat at stack_x (meta "stack").
static func hip_machine(seat_top: float, x0: float, x1: float, recline: float, back_pt: Vector3, pivot_x: float,
		pivot_z: float, knee: Vector3, ankle: Vector3, inner: bool, stack_x: float) -> Node3D:
	var n := seat(seat_top, x0, x1, recline, back_pt, 0.46)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var arm := Node3D.new()
		arm.name = "arm_" + s
		arm.position = Vector3(pivot_x, seat_top - 0.12, sg * pivot_z)
		n.add_child(arm)
		# post at the pivot
		Props.box(n, Vector3(0.06, seat_top - 0.12, 0.06), Vector3(pivot_x, (seat_top - 0.12) * 0.5, sg * pivot_z), _frame())
		var kz := knee.z * sg - sg * pivot_z
		var pad_side := -sg if inner else sg      # inner pad sits toward the mid-line
		var kl := Vector3(knee.x - pivot_x, knee.y - arm.position.y, kz)
		var beam := Props.box(arm, Vector3(1, 1, 1), Vector3.ZERO, _frame())
		Look.span(beam, Vector3.ZERO, Vector3(kl.x, 0, kz + pad_side * 0.11), 0.05)
		var up := Props.box(arm, Vector3(1, 1, 1), Vector3.ZERO, _frame())
		Look.span(up, Vector3(kl.x, 0, kz + pad_side * 0.11), Vector3(kl.x, kl.y, kz + pad_side * 0.11), 0.04)
		# knee pad: a vertical pad against the side of the knee
		Props.box(arm, Vector3(0.2, 0.16, 0.05), Vector3(kl.x - 0.03, kl.y, kz + pad_side * 0.085), _pad())
		# foot bar under the ankle
		var al := Vector3(ankle.x - pivot_x, ankle.y - arm.position.y, ankle.z * sg - sg * pivot_z)
		var fb := Props.box(arm, Vector3(1, 1, 1), Vector3.ZERO, _frame())
		Look.span(fb, Vector3(kl.x, 0, kz + pad_side * 0.11), Vector3(al.x + 0.02, al.y - 0.07, al.z + pad_side * 0.11), 0.04)
		var peg := Props.cyl(arm, 0.02, 0.18, _steel())
		peg.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(al.x + 0.05, al.y - 0.075, al.z))
	var tower := Node3D.new()
	n.add_child(tower)
	Props.box(tower, Vector3(0.10, 1.7, 0.10), Vector3(stack_x - 0.17, 0.85, 0), _frame())
	Props.box(tower, Vector3(0.5, 0.05, 0.5), Vector3(stack_x - 0.05, 0.025, 0), _frame())
	var st := Props.stack(tower, stack_x, 0.0, 0.08, 3)
	n.set_meta("stack", st)
	return n


## 45-degree back-extension bench. `leg_dir`: unit vector from the ankles up to the hips (in the XY plane);
## `hip_pt`: where the pad's top meets the front of the thighs; `ankle`: ankle joint (heels locked under rollers).
static func back_extension(leg_dir: Vector3, hip_pt: Vector3, ankle: Vector3) -> Node3D:
	var n := Node3D.new()
	var nrm := Vector3(leg_dir.y, -leg_dir.x, 0)    # thigh front side (down and forward)
	var bb := Look.frame(leg_dir, -nrm)              # X along the legs, Y toward the body
	# hip pad: thick, its body-side face along the front of the thighs, top edge at the hip crease
	var pad_len := 0.34
	Props.box(n, Vector3(pad_len, 0.1, 0.42), hip_pt - leg_dir * (pad_len * 0.5 - 0.02) + nrm * 0.05, _pad(), bb)
	# foot plate under the soles and ankle rollers behind the calves
	var sole := ankle - leg_dir * (Mannequin.ANKLE_H + 0.015)
	Props.box(n, Vector3(0.03, 0.3, 0.4), sole + nrm * 0.07, _frame(), Look.frame(leg_dir, nrm))
	var roll := Props.cyl(n, 0.045, 0.36, _pad())
	roll.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), ankle + leg_dir * 0.06 - nrm * 0.085)
	# spine beam from the foot plate to under the hip pad, and a base on the floor
	var a := sole + nrm * 0.12
	var b := hip_pt - leg_dir * 0.2 + nrm * 0.14
	var beam := Props.box(n, Vector3(1, 1, 1), Vector3.ZERO, _frame())
	Look.span(beam, a, b, 0.08)
	var leg1 := Props.box(n, Vector3(1, 1, 1), Vector3.ZERO, _frame())
	Look.span(leg1, Vector3(b.x, 0.03, 0), b, 0.08)
	var leg2 := Props.box(n, Vector3(1, 1, 1), Vector3.ZERO, _frame())
	Look.span(leg2, Vector3(a.x, 0.03, 0), a, 0.08)
	Props.box(n, Vector3(absf(b.x - a.x) + 0.2, 0.05, 0.08), Vector3((a.x + b.x) * 0.5, 0.025, 0), _frame())
	for x in [a.x, b.x]:
		Props.box(n, Vector3(0.08, 0.05, 0.6), Vector3(x, 0.025, 0), _frame())
	return n
