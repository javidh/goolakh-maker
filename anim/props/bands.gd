## Resistance bands, band handles, a door with a band anchor, the face-pull rope. Same style as props.gd (grey
## props; the glowing muscles stay the only colour). Props know nothing about the mannequin: exercises place them.
class_name PropsBands
extends RefCounted

const BAND := Color("59616c")      # band: a mid grey between the frame and the moving weight
const BAND_R := 0.009              # band radius at rest length; thins as it stretches


## One band strand (unit cylinder along Y); place it every frame with band_span().
static func band(parent: Node3D) -> MeshInstance3D:
	var c := Props.cyl(parent, 1.0, 1.0, Look.mat(BAND, 0.7), 10)
	return c


## Stretch strand `mi` from a to b. rest: its unstretched length; it thins as it lengthens (volume kept).
static func band_span(mi: MeshInstance3D, a: Vector3, b: Vector3, rest: float) -> void:
	var l := maxf(a.distance_to(b), 0.001)
	var r := BAND_R * clampf(sqrt(rest / l), 0.55, 1.2)
	Look.span(mi, a, b, r)


## Small band handle (grip cylinder along local Y) with a short strap tab toward -Y.
static func handle(parent: Node3D) -> Node3D:
	var n := Node3D.new()
	var g := Props.cyl(n, 0.016, 0.12, Look.mat(Look.ACCENT, 0.7), 12)
	g.position = Vector3.ZERO
	parent.add_child(n)
	return n


## A closed door in its frame. The door face is the plane x = x_face, facing -X (toward the user), centred on z.
## anchor_y: height of the band anchor (a strap in the door gap); returns the node with meta "anchor" (Vector3).
static func door(x_face: float, anchor_y: float, z := 0.0, width := 0.82, height := 2.03) -> Node3D:
	var n := Node3D.new()
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var slab := Look.mat(Look.PAD, 0.85)
	var t := 0.04
	Props.box(n, Vector3(t, height, width), Vector3(x_face + t * 0.5, height * 0.5, z), slab)
	# frame: two jambs and a header, standing a little proud of the slab, and a short wall stub either side
	for s in [-1.0, 1.0]:
		Props.box(n, Vector3(0.12, height + 0.06, 0.06), Vector3(x_face + 0.04, (height + 0.06) * 0.5, z + s * (width * 0.5 + 0.03)), frame)
	Props.box(n, Vector3(0.12, 0.06, width + 0.12), Vector3(x_face + 0.04, height + 0.03, z), frame)
	# anchor strap: a small dark tab sticking out of the gap above the hinge side, and the knob
	var anchor := Vector3(x_face - 0.03, anchor_y, z)
	Props.box(n, Vector3(0.05, 0.035, 0.03), anchor + Vector3(0.012, 0, 0), Look.mat(Color("2a2e35"), 0.8))
	var knob := Props.cyl(n, 0.025, 0.05, Look.mat(Look.STEEL, 0.35, 0.8), 12)
	knob.transform = Transform3D(Basis(Vector3.BACK, PI / 2), Vector3(x_face - 0.02, 1.0, z + width * 0.5 - 0.08))
	n.set_meta("anchor", anchor)
	return n


## Face-pull / pushdown rope: two strands; place with rope_place().
static func rope(parent: Node3D) -> Array[MeshInstance3D]:
	var out: Array[MeshInstance3D] = []
	var m := Look.mat(Look.ACCENT, 0.8)
	for i in 2:
		out.append(Props.cyl(parent, 0.014, 1.0, m, 10))
	return out


## Rope from the clip to each hand end (ends: Vector3 for left and right).
static func rope_place(strands: Array[MeshInstance3D], clip: Vector3, end_l: Vector3, end_r: Vector3) -> void:
	Look.span(strands[0], clip, end_l, 1.0)
	Look.span(strands[1], clip, end_r, 1.0)
