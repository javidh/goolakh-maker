## Gym props from primitives. Each builder returns a Node3D; moving parts are named children.
## Props know nothing about the mannequin: exercises place them and feed them positions.
class_name Props
extends RefCounted


static func box(parent: Node3D, size: Vector3, pos: Vector3, m: Material, basis := Basis()) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = b
	mi.material_override = m
	mi.transform = Transform3D(basis, pos)
	parent.add_child(mi)
	return mi


static func cyl(parent: Node3D, r: float, h: float, m: Material, segs := 24) -> MeshInstance3D:
	var c := CylinderMesh.new()
	c.top_radius = r
	c.bottom_radius = r
	c.height = h
	c.radial_segments = segs
	var mi := MeshInstance3D.new()
	mi.mesh = c
	mi.material_override = m
	parent.add_child(mi)
	return mi


## Hex dumbbell along local Y, centred on the handle. head_r: across-flats/2-ish.
static func dumbbell(head_r := 0.065, head_w := 0.07, handle := 0.13) -> Node3D:
	var d := Node3D.new()
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	var head := Look.mat(Look.ACCENT, 0.7)
	var h := cyl(d, 0.016, handle + 0.02, steel)
	h.position = Vector3.ZERO
	for s in [-1.0, 1.0]:
		var hd := cyl(d, head_r, head_w, head, 6)
		hd.position = Vector3(0, s * (handle * 0.5 + head_w * 0.5), 0)
	return d


## Adjustable bench seen from the side; the user sits facing +X.
## seat_top: seat surface height. seat_x: [rear, front] of the seat pad.
## back_deg: back pad angle from horizontal. back_line: a point on the back pad's front surface
## (the pad is placed so its front surface passes through it).
static func bench(seat_top: float, seat_x: Vector2, back_deg: float, back_line: Vector3) -> Node3D:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var t := 0.07
	var seat_len := seat_x.y - seat_x.x
	box(n, Vector3(seat_len, t, 0.29), Vector3((seat_x.x + seat_x.y) * 0.5, seat_top - t * 0.5, 0), pad)
	# back pad: direction up the pad, normal pointing at the user
	var a := deg_to_rad(back_deg)
	var up := Vector3(-cos(a), sin(a), 0)
	var nrm := Vector3(sin(a), cos(a), 0)
	var bb := Look.frame(nrm, up)
	# slide along the pad line so its bottom sits just above the seat rear
	var s0 := (seat_top + 0.02 - back_line.y) / up.y
	var bottom := back_line + up * s0
	var plen := 0.82
	box(n, Vector3(t, plen, 0.27), bottom + up * plen * 0.5 - nrm * t * 0.5, pad, bb)
	# frame: rail, legs, seat post, back support strut
	var rail_y := 0.06
	box(n, Vector3(1.07, 0.06, 0.07), Vector3(-0.2, rail_y, 0), frame)
	for x in [-0.70, 0.30]:
		box(n, Vector3(0.07, 0.05, 0.40), Vector3(x, 0.025, 0), frame)
	box(n, Vector3(0.06, seat_top - t - rail_y, 0.06), Vector3((seat_x.x + seat_x.y) * 0.5, (seat_top - t + rail_y) * 0.5, 0), frame)
	var strut_top := bottom + up * plen * 0.55 - nrm * (t + 0.03)
	var strut_bot := Vector3(-0.62, rail_y, 0)
	var st := box(n, Vector3(1, 1, 1), Vector3.ZERO, frame)
	Look.span(st, strut_bot, strut_top, 0.06)
	return n


## Angled foot plate. surface: a point on the plate face where the sole sits; nrm: face normal; along: plate long axis.
static func foot_plate(parent: Node3D, surface: Vector3, nrm: Vector3, along: Vector3, width: float) -> void:
	var b := Look.frame(nrm, along)
	box(parent, Vector3(0.03, 0.32, width), surface - nrm * 0.016 + b.y * 0.03, Look.mat(Look.FRAME, 0.6, 0.15), b)


## Low-pulley cable row station: long seat, foot plates, tower with weight stack.
## Moving children: "stack" (plates that lift), "cable" (span from pulley to handle), "handle" (V-grip; place it).
static func cable_row(seat_top: float, foot_surface: Vector3, foot_nrm: Vector3, pulley: Vector3) -> Node3D:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	# seat beam and pad
	box(n, Vector3(1.9, 0.08, 0.10), Vector3(0.2, 0.04, 0), frame)
	box(n, Vector3(0.08, seat_top - 0.11, 0.08), Vector3(-0.05, (seat_top - 0.07) * 0.5 + 0.04, 0), frame)
	box(n, Vector3(0.08, seat_top - 0.11, 0.08), Vector3(-0.45, (seat_top - 0.07) * 0.5 + 0.04, 0), frame)
	box(n, Vector3(0.62, 0.07, 0.30), Vector3(-0.2, seat_top - 0.035, 0), pad)
	# foot plates, one per foot, gap in the middle for the cable; each on a post from the base beam
	var along := foot_nrm.cross(Vector3.BACK).normalized()
	for z in [-0.13, 0.13]:
		var c := foot_surface + Vector3(0, 0, z)
		foot_plate(n, c, foot_nrm, along, 0.16)
		var post := box(n, Vector3(1, 1, 1), Vector3.ZERO, frame)
		Look.span(post, Vector3(c.x + 0.02, 0.06, z), c - foot_nrm * 0.03 - along * 0.05, 0.05)
	# pulley housing and wheel
	var wheel := cyl(n, 0.045, 0.03, steel)
	wheel.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), pulley)
	box(n, Vector3(0.06, pulley.y - 0.04, 0.06), Vector3(pulley.x + 0.03, (pulley.y - 0.04) * 0.5, 0.06), frame)
	box(n, Vector3(0.06, pulley.y - 0.04, 0.06), Vector3(pulley.x + 0.03, (pulley.y - 0.04) * 0.5, -0.06), frame)
	# tower and stack
	var tx := pulley.x + 0.36
	# one column behind the stack (keeps the plates visible from the side), top arm over the stack
	box(n, Vector3(0.10, 1.95, 0.10), Vector3(tx + 0.17, 0.975, 0), frame)
	box(n, Vector3(0.30, 0.08, 0.10), Vector3(tx + 0.07, 1.95, 0), frame)
	box(n, Vector3(0.55, 0.05, 0.5), Vector3(tx + 0.05, 0.025, 0), frame)
	box(n, Vector3(tx - pulley.x, 0.05, 0.10), Vector3((tx + pulley.x) * 0.5, 0.025, 0), frame)
	var top_wheel := cyl(n, 0.045, 0.03, steel)
	top_wheel.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(tx, 1.88, 0))
	for z in [-0.08, 0.08]:
		var rod := cyl(n, 0.012, 1.85, steel)
		rod.position = Vector3(tx, 0.95, z)
	var low := cyl(n, 0.006, 1.0, Look.mat(Color("15171b"), 0.5), 8)
	Look.span(low, pulley - Vector3(0, 0.045, 0), Vector3(tx, 0.06, 0))
	var pm := Look.mat(Look.PLATE, 0.6, 0.2)
	var stack := Node3D.new()
	stack.name = "stack"
	n.add_child(stack)
	for i in 12:
		var y := 0.08 + i * 0.05 + 0.022
		var parent: Node3D = stack if i >= 9 else n
		box(parent, Vector3(0.16, 0.044, 0.34), Vector3(tx, y, 0), pm)
	var top_pm := Look.mat(Look.ACCENT, 0.7)
	box(stack, Vector3(0.06, 0.05, 0.06), Vector3(tx, 0.08 + 12 * 0.05 + 0.03, 0), top_pm)
	var cable := cyl(n, 0.006, 1.0, Look.mat(Color("15171b"), 0.5), 8)
	cable.name = "cable"
	var up_cable := cyl(n, 0.006, 1.0, Look.mat(Color("15171b"), 0.5), 8)
	up_cable.name = "stack_cable"
	# V-handle: two neutral grips joined in front, clip toward the cable
	var h := Node3D.new()
	h.name = "handle"
	for s in [-1.0, 1.0]:
		var g := cyl(h, 0.017, 0.12, Look.mat(Look.ACCENT, 0.7))
		g.position = Vector3(0, 0, s * 0.055)
		var arm := box(h, Vector3(1, 1, 1), Vector3.ZERO, steel)
		Look.span(arm, Vector3(0, 0.06, s * 0.055), Vector3(0.11, 0.0, 0), 0.02)
		var arm2 := box(h, Vector3(1, 1, 1), Vector3.ZERO, steel)
		Look.span(arm2, Vector3(0, -0.06, s * 0.055), Vector3(0.11, 0.0, 0), 0.02)
	n.add_child(h)
	n.set_meta("tower_x", tx)
	return n


## Place the handle (grip centre, facing direction toward the pulley) and lift the stack by `lift` metres.
static func cable_row_update(n: Node3D, handle_centre: Vector3, pulley: Vector3, lift: float) -> void:
	var h: Node3D = n.get_node("handle")
	var to_p := (pulley - handle_centre).normalized()
	h.transform = Transform3D(Look.frame(to_p, Vector3.UP), handle_centre)
	var clip := handle_centre + to_p * 0.11
	Look.span(n.get_node("cable"), clip, pulley + Vector3(0, 0.04, 0) * 0.0)
	n.get_node("stack").position = Vector3(0, lift, 0)
	var tx: float = n.get_meta("tower_x")
	Look.span(n.get_node("stack_cable"), Vector3(tx, 0.08 + 12 * 0.05 + 0.05 + lift, 0), Vector3(tx, 1.84, 0))


# ---------------------------------------------------------------- shared props for the full set (same style)

## Olympic barbell along local Z, centred on the bar. Bumper plates (0.45 m) put the bar 0.225 m above the floor.
## plates: per side (0 = empty bar); plate_r 0.165 / plate_w 0.035 = a 25 lb iron plate.
static func barbell(plates := 1, plate_r := 0.225, plate_w := 0.05) -> Node3D:
	var n := Node3D.new()
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	var pm := Look.mat(Look.ACCENT, 0.7)
	var bar := cyl(n, 0.0145, 2.2, steel)
	bar.basis = Basis(Vector3.RIGHT, PI / 2)
	for s in [-1.0, 1.0]:
		var sl := cyl(n, 0.025, 0.42, steel)
		sl.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0, 0, s * 0.88))
		var col := cyl(n, 0.04, 0.03, steel)
		col.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0, 0, s * 0.655))
		for i in plates:
			var pl := cyl(n, plate_r, plate_w, pm, 32)
			pl.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(0, 0, s * (0.675 + plate_w * 0.5 + (plate_w + 0.005) * i)))
	return n


## Squat/bench rack: four posts at x0/x1, z ±0.62, J-hooks at hook_y, safety pins at pin_y (front to back).
static func rack(x0: float, x1: float, hook_y: float, pin_y: float, height := 2.1) -> Node3D:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	for x in [x0, x1]:
		for z in [-0.62, 0.62]:
			box(n, Vector3(0.07, height, 0.07), Vector3(x, height * 0.5, z), frame)
	for z in [-0.62, 0.62]:
		box(n, Vector3(x1 - x0 + 0.07, 0.06, 0.07), Vector3((x0 + x1) * 0.5, height - 0.03, z), frame)
		box(n, Vector3(x1 - x0 + 0.07, 0.05, 0.07), Vector3((x0 + x1) * 0.5, 0.025, z), frame)
		var pin := cyl(n, 0.018, x1 - x0 + 0.2, steel)
		pin.transform = Transform3D(Basis(Vector3.BACK, PI / 2), Vector3((x0 + x1) * 0.5, pin_y, z * 0.95))
		box(n, Vector3(0.08, 0.04, 0.05), Vector3(x0 + 0.06, hook_y, z), steel)
	return n


## Flat bench: pad from x0 to x1, top at top_y, width 0.29.
static func flat_bench(x0: float, x1: float, top_y := 0.43) -> Node3D:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	box(n, Vector3(x1 - x0, 0.07, 0.29), Vector3((x0 + x1) * 0.5, top_y - 0.035, 0), pad)
	for x in [x0 + 0.12, x1 - 0.12]:
		box(n, Vector3(0.06, top_y - 0.07, 0.06), Vector3(x, (top_y - 0.07) * 0.5, 0), frame)
		box(n, Vector3(0.07, 0.04, 0.42), Vector3(x, 0.02, 0), frame)
	box(n, Vector3(x1 - x0 - 0.24, 0.05, 0.06), Vector3((x0 + x1) * 0.5, 0.12, 0), frame)
	return n


## Exercise mat on the floor (thin, the body lies on y = thickness).
static func mat(x0: float, x1: float, width := 0.65, thick := 0.012) -> Node3D:
	var n := Node3D.new()
	box(n, Vector3(x1 - x0, thick, width), Vector3((x0 + x1) * 0.5, thick * 0.5, 0), Look.mat(Look.PAD, 0.95))
	return n


## Weight stack (plates that lift by `lift`) between two guide rods at x, z; child "stack" moves. Top of the rest
## stack at y0 + 12 * 0.05.
static func stack(parent: Node3D, x: float, z := 0.0, y0 := 0.08, moving := 3) -> Node3D:
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	var pm := Look.mat(Look.PLATE, 0.6, 0.2)
	var st := Node3D.new()
	st.name = "stack"
	parent.add_child(st)
	for zz in [-0.08, 0.08]:
		var rod := cyl(parent, 0.012, 1.85, steel)
		rod.position = Vector3(x, 0.95, z + zz)
	for i in 12:
		var p: Node3D = st if i >= 12 - moving else parent
		box(p, Vector3(0.16, 0.044, 0.34), Vector3(x, y0 + i * 0.05 + 0.022, z), pm)
	box(st, Vector3(0.06, 0.05, 0.06), Vector3(x, y0 + 12 * 0.05 + 0.03, z), Look.mat(Look.ACCENT, 0.7))
	return st


## Cable tower: column at x (+0.17 behind the stack), stack in front, a pulley at pulley (world). Children:
## "stack" (lift it), "cable" (span pulley -> handle via cable_to()).
static func cable_tower(x: float, pulley: Vector3, z := 0.0) -> Node3D:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	box(n, Vector3(0.10, 2.2, 0.10), Vector3(x + 0.17, 1.1, z), frame)
	box(n, Vector3(0.55, 0.05, 0.5), Vector3(x + 0.05, 0.025, z), frame)
	box(n, Vector3(absf(pulley.x - x) + 0.25, 0.07, 0.08), Vector3((pulley.x + x) * 0.5 + 0.08, 2.2, z), frame)
	stack(n, x, z)
	var w := cyl(n, 0.045, 0.03, steel)
	w.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), pulley)
	var arm := box(n, Vector3(1, 1, 1), Vector3.ZERO, frame)
	Look.span(arm, pulley + Vector3(0.06 * signf(x - pulley.x), 0, 0), Vector3(x + 0.12, pulley.y, z), 0.06)
	var cable := cyl(n, 0.006, 1.0, Look.mat(Color("15171b"), 0.5), 8)
	cable.name = "cable"
	return n


## Point the tower's cable from its pulley to `to` and lift its stack.
static func cable_to(n: Node3D, pulley: Vector3, to: Vector3, lift: float) -> void:
	Look.span(n.get_node("cable"), pulley, to)
	n.get_node("stack").position = Vector3(0, lift, 0)


## Straight handle bar along local Z (cable bar, pulldown bar, pull-up bar grip). len: total length.
static func bar(len: float, r := 0.016) -> Node3D:
	var n := Node3D.new()
	var c := cyl(n, r, len, Look.mat(Look.STEEL, 0.35, 0.8))
	c.basis = Basis(Vector3.RIGHT, PI / 2)
	return n


## Fixed pull-up bar at height y, along Z, with two posts at z ±0.65 and x.
static func pullup_frame(x: float, y: float) -> Node3D:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	for z in [-0.65, 0.65]:
		box(n, Vector3(0.08, y + 0.1, 0.08), Vector3(x - 0.05, (y + 0.1) * 0.5, z), frame)
	var b := bar(1.4, 0.016)
	b.position = Vector3(x, y, 0)
	n.add_child(b)
	return n
