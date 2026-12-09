## Standing barbell overhead press: feet hip-width, glutes squeezed, bar on the front shoulders, grip just outside the
## shoulders, forearms vertical; the bar goes straight up to lockout over mid-foot, the head moves back to let it pass
## and comes through once it is past the forehead; lowers the same path. Torso stays tall.
extends Exercise

var bar: Node3D
var bar_x := 0.0
var bottom_y := 0.0
var top_y := 0.0


func _init() -> void:
	view = "side"
	cam = {"azimuth": 25.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys(0.0))
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP
	var half := Mannequin.SH_W + 0.05
	bar_x = sh.x + 0.09                        # resting on the front delts; same x all the way up (over mid-foot)
	bottom_y = sh.y + 0.05
	var dx := bar_x - sh.x
	top_y = sh.y + sqrt(reach * reach - dx * dx - pow(half - Mannequin.SH_W, 2)) - 0.03


func _keys(u: float) -> Dictionary:
	# head goes back while the bar passes the face (u ~0.05-0.45), then through
	var back := smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.4, 0.6, u))
	return {
		"pelvis": Vector3(0, 0.935, 0), "pelvis_pitch": r(-2.0), "lumbar_pitch": r(-2.0), "thorax_pitch": r(-1.0),
		"head_pitch": r(-1.0 - 16.0 * back) + r(4.0) * smoothstep(0.6, 1.0, u),
		"scap_up": 0.025 * u,
	}


func build(root: Node3D) -> void:
	bar = Props.barbell(0)  # empty bar (the plan starts here); plates would hide the body from this camera
	root.add_child(bar)


func _bar(u: float) -> Vector3:
	return Vector3(bar_x, lerpf(bottom_y, top_y, u), 0)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	feet(p, bar_x - 0.07, 0.15, 10.0)            # mid-foot under the bar
	var c := _bar(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0, sg * (Mannequin.SH_W + 0.05))
		p["elbow_pole_" + s] = Vector3(0.6, -1.0, sg * 0.5)  # elbows under/in front of the bar
	return p


func update(u: float, _j: Dictionary) -> void:
	bar.position = _bar(u)
