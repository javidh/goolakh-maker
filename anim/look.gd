## Shared palette and material helpers (the only thing rig, props and stage share).
class_name Look
extends RefCounted

# Colours from ui/tokens.md (dark theme, first definition wins); fallbacks if a token is missing.
static var _tok := {}
static var BG: Color:
	get: return tok("clip-bg", "20242b")
# The clip figure is lighter than the body map's --muscle-base/--muscle-neutral (#252930/#2C3139, ~1.1:1 on
# --clip-bg once lit): user feedback 2026-12-09 "skin tone too dark, no contrast". Clip-only tokens; the fallbacks
# are the animator's values until ui/tokens.md defines --clip-figure-base / --clip-figure-neutral.
static var BASE: Color:          # head, hands, feet, joints, bone cores
	get: return tok("clip-figure-base", "6b727c")
static var MUSCLE: Color:        # muscles not worked in this clip
	get: return tok("clip-figure-neutral", "78808b")
static var LINE: Color:          # silhouette outline
	get: return tok("muscle-line", "4a525d")
# Props stay grey so the glowing muscles are the only colour in the clip.
const ACCENT := Color("6b7480")    # the weight being moved: lighter grey than the frame
const STEEL := Color("9aa2ac")
const FRAME := Color("3b424c")
const PAD := Color("31363e")
const PLATE := Color("4f5762")
const MAT := Color("1f2328")     # floor mat: its lit top stays darker than the (light) figure lying on it


static func tok(name: String, fallback: String) -> Color:
	if _tok.is_empty():
		var path := ProjectSettings.globalize_path("res://").path_join("../ui/tokens.md")
		var f := FileAccess.open(path, FileAccess.READ)
		_tok["_loaded"] = "1"
		if f:
			var re := RegEx.create_from_string("--([a-z0-9-]+):\\s*(#[0-9A-Fa-f]{6})")
			for m in re.search_all(f.get_as_text()):
				if not _tok.has(m.get_string(1)):
					_tok[m.get_string(1)] = m.get_string(2)
	return Color(_tok.get(name, "#" + fallback))


static func hl_primary() -> Color:
	return tok("muscle-primary", "ff8a4c")


static func hl_secondary() -> Color:
	return tok("muscle-secondary", "a8522e")


## Muscle highlight. energy > 0: emissive (blooms); 0: flat colour.
## energy > 0: an even emissive fill over the whole surface (no rim/fresnel) that blooms softly;
## 0: flat colour, lit, no specular.
static func glow(c: Color, energy: float) -> StandardMaterial3D:
	var m := mat(c, 1.0)
	m.metallic_specular = 0.0
	if energy > 0.0:
		m.albedo_color = c * 0.12
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = energy
	return m


static func mat(c: Color, rough := 0.85, metal := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	m.metallic = metal
	return m


## Basis whose X is `fwd`, Y is `up` (orthogonalised), Z = X x Y.
static func frame(fwd: Vector3, up: Vector3) -> Basis:
	var x := fwd.normalized()
	var y := (up - x * up.dot(x)).normalized()
	return Basis(x, y, x.cross(y))


static func perp(v: Vector3) -> Vector3:
	var h := Vector3.UP if absf(v.normalized().dot(Vector3.UP)) < 0.9 else Vector3.RIGHT
	return v.cross(h).normalized()


## Cylinder/box node `n` (unit mesh along Y) stretched from a to b.
static func span(n: Node3D, a: Vector3, b: Vector3, thick := 1.0) -> void:
	var d := b - a
	var l := maxf(d.length(), 0.0001)
	var y := d / l
	var x := perp(y)
	var z := x.cross(y)
	n.transform = Transform3D(Basis(x * thick, y * l, z * thick), (a + b) * 0.5)
