## Home props for the bodyweight moves (no checklist item: a wall, a door frame, a step or stair, a towel).
## Same primitives and greys as props.gd; they know nothing about the mannequin.
class_name PropsHome
extends RefCounted

const WOOD := Color("454c57")   # door frame / step: a shade lighter than the gym frame so it reads as trim, still grey


## Door frame (no door, no wall around it, so the body stays visible): two jambs and a header.
## The opening is centred on `centre` (floor level) and spans `width` along `along` (unit, horizontal);
## `depth` is the wall thickness, measured along along x UP. Jamb faces: `inner` edges at centre ± along * width/2.
static func door_frame(centre: Vector3, along: Vector3, width := 0.82, height := 2.03, depth := 0.14) -> Node3D:
	var n := Node3D.new()
	var m := Look.mat(WOOD, 0.8)
	var a := along.normalized()
	var d := a.cross(Vector3.UP).normalized()  # through the wall
	var b := Basis(a, Vector3.UP, d)
	var jw := 0.09  # jamb width along the wall
	for s in [-1.0, 1.0]:
		Props.box(n, Vector3(jw, height + jw, depth), centre + a * s * (width * 0.5 + jw * 0.5) + Vector3.UP * (height + jw) * 0.5, m, b)
	Props.box(n, Vector3(width + 2.0 * jw, jw, depth), centre + Vector3.UP * (height + jw * 0.5), m, b)
	return n


## A flat wall panel facing -X at x (its face), width along Z, centred on z.
static func wall(x: float, width := 1.4, height := 2.2, z := 0.0) -> Node3D:
	var n := Node3D.new()
	Props.box(n, Vector3(0.1, height, width), Vector3(x + 0.05, height * 0.5, z), Look.mat(Look.PAD, 0.95))
	return n


## A stair step / low box: top at `top`, front edge at x = edge (the step extends toward +X by `deep`), width along Z.
static func step(edge: float, top := 0.18, deep := 0.32, width := 0.9) -> Node3D:
	var n := Node3D.new()
	Props.box(n, Vector3(deep, top, width), Vector3(edge + deep * 0.5, top * 0.5, 0), Look.mat(WOOD, 0.8))
	return n


## Plyo-style box (step-up): top at `top`, from x0 to x1, width along Z.
static func plyo_box(x0: float, x1: float, top := 0.45, width := 0.6) -> Node3D:
	var n := Node3D.new()
	var m := Look.mat(WOOD, 0.8)
	Props.box(n, Vector3(x1 - x0, top - 0.03, width), Vector3((x0 + x1) * 0.5, (top - 0.03) * 0.5, 0), m)
	Props.box(n, Vector3(x1 - x0 + 0.01, 0.03, width + 0.01), Vector3((x0 + x1) * 0.5, top - 0.015, 0), Look.mat(Look.PAD, 0.95))
	return n


## Hand rail on one post (for balance), rail along X at height y, post at (x, z).
static func rail(x: float, z: float, y := 1.0, len := 0.6) -> Node3D:
	var n := Node3D.new()
	var m := Look.mat(Look.STEEL, 0.35, 0.8)
	var post := Props.cyl(n, 0.02, y, m)
	post.position = Vector3(x, y * 0.5, z)
	var r := Props.bar(len, 0.017)
	r.transform = Transform3D(Basis(Vector3.UP, PI / 2), Vector3(x, y, z))
	n.add_child(r)
	return n


## Folded towel lying flat (moves with the heels): a thin slab centred at its node origin.
static func towel(len := 0.28, width := 0.32) -> Node3D:
	var n := Node3D.new()
	Props.box(n, Vector3(len, 0.012, width), Vector3(0, 0.006, 0), Look.mat(Color("5a626d"), 0.98))
	return n


## Kitchen counter / sturdy table: top at `top`, from x0 (front edge, toward the body) to x1, width along Z.
static func counter(x0: float, x1: float, top := 0.9, width := 1.2) -> Node3D:
	var n := Node3D.new()
	var m := Look.mat(WOOD, 0.8)
	Props.box(n, Vector3(x1 - x0, 0.04, width), Vector3((x0 + x1) * 0.5, top - 0.02, 0), Look.mat(Look.PAD, 0.9))
	Props.box(n, Vector3(x1 - x0 - 0.06, top - 0.04, width - 0.06), Vector3((x0 + x1) * 0.5 + 0.03, (top - 0.04) * 0.5, 0), m)
	return n


## The edge of a doorway seen side-on: one jamb (its inner face at x = jamb_x, facing -X, centred on z) and the wall
## running on toward +X. Used when the body stands in the opening facing the jamb (one-arm moves).
static func door_edge(jamb_x: float, z := 0.0, height := 2.12, depth := 0.14) -> Node3D:
	var n := Node3D.new()
	var m := Look.mat(WOOD, 0.8)
	Props.box(n, Vector3(0.09, height, depth + 0.02), Vector3(jamb_x + 0.045, height * 0.5, z), m)
	Props.box(n, Vector3(0.35, height, depth), Vector3(jamb_x + 0.09 + 0.175, height * 0.5, z), Look.mat(Look.PAD, 0.95))
	return n
