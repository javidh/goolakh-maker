## Barbell row: hinged to about 45 degrees, back flat, knees soft, bar hanging below the shoulders; pull it to the
## lower ribs with the elbows driving back (~45 degrees from the body), lower to straight arms. Torso stays still.
extends Exercise

const GRIP_Z := 0.25

var bb: Node3D
var top: Vector3
var low: Vector3


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 50.0, "elev": 14.0, "fov": 18.0}  # front-side 45° around, 25° above, long lens: back, bar path, lats clear of the plates
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025
	low = sh + Vector3.DOWN * sqrt(reach * reach - pow(GRIP_Z - Mannequin.SH_W, 2))
	# lower ribs: on the front of the torso (which faces down-forward in the hinge), a bar's radius off the skin
	top = t.pos.spine_03 + t.bth.x * (Mannequin.BELLY_D + 0.03) + t.bth.y * 0.02


func build(root: Node3D) -> void:
	bb = Props.barbell(1, 0.165, 0.035)  # 25 lb iron plates: a beginner load, small in frame
	root.add_child(bb)


func _keys() -> Dictionary:
	var lean := r(45.0)
	var p := {"pelvis": Vector3(-0.16, 0.84, 0), "pelvis_pitch": lean * 0.9, "lumbar_pitch": lean,
		"thorax_pitch": lean, "head_pitch": r(30.0)}
	feet(p, 0.0, 0.15, 10.0, 0.3)
	return p


func _bar(u: float) -> Vector3:
	return low.lerp(top, u)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	var c := _bar(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0, sg * GRIP_Z)
		p["elbow_pole_" + s] = Vector3(-0.6, 0.8, sg * 0.6)  # elbows back and up, ~45 degrees out
	return p


func update(u: float, _j: Dictionary) -> void:
	bb.position = _bar(u)
