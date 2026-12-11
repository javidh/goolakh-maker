## Band pull-apart: standing tall, a band held in both hands at shoulder height, arms straight in front a bit
## narrower than the shoulders, palms down; pull the band apart until it touches the chest, arms straight, shoulder
## blades squeezed; return slowly. No shrug, no elbow bend.
extends Exercise

const REST := 0.45    # band length between the hands when it starts to pull

var band: MeshInstance3D
var b0 := 0.0
var b1 := 0.0


func _init() -> void:
	Mannequin._measure()
	view = "three-quarter"
	cam = {"azimuth": -18.0, "elev": 20.0, "fov": 28.0}   # behind the right side, above: rear delts, upper back and the band
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = t.sh_r
	var reach := _reach()
	# start: hands ~0.16 either side of the mid-line; end: the band lies on the chest front
	b0 = asin((0.16 - sh.z) / reach)
	var chest_x: float = t.neck.x + Mannequin.CHEST_D + 0.03
	b1 = acos(clampf((chest_x - sh.x) / reach, -1.0, 1.0))


static func _reach() -> float:
	return Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.935, 0), "pelvis_pitch": r(1.0), "head_pitch": r(0.0), "scap_fwd": 0.0}
	feet(p, 0.0, 0.14, 8.0)
	return p


func build(root: Node3D) -> void:
	band = PropsBands.band(root)


func pose(u: float) -> Dictionary:
	var p := _keys()
	p["scap_fwd"] = lerpf(0.012, -0.012, u)   # shoulder blades from slightly apart to squeezed
	var t := Mannequin.torso(p)
	var b := lerpf(b0, b1, u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var dir := Vector3(cos(b), lerpf(0.0, -0.08, u), sg * sin(b)).normalized()
		p["hand_" + s] = sh + dir * _reach()
		p["elbow_pole_" + s] = Vector3(-0.2, -1.0, sg * 0.3)
		p["grip_" + s] = 0.85
	return p


func update(_u: float, j: Dictionary) -> void:
	var hl: Vector3 = j["hand_l"]
	var hr: Vector3 = j["hand_r"]
	PropsBands.band_span(band, hl + Vector3(0, 0, -0.04), hr + Vector3(0, 0, 0.04), REST)
