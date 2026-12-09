## Pull-up: full hang from a fixed bar, hands a bit wider than the shoulders, palms away; shoulders pull down first,
## then the chest rises until the chin is over the bar; lower all the way under control. Legs still, no swing.
extends Exercise

const BAR := Vector3(0.0, 2.3, 0)
const GRIP_Z := 0.33

var hang_y: float
var top_y: float


func _init() -> void:
	Mannequin._measure()
	view = "three-quarter"
	cam = {"azimuth": -50.0, "elev": 2.0, "fov": 28.0, "margin": 0.05}  # rear three-quarter, a little below the bar
	phases = [[0.35, 0.0, 0.0], [1.2, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	var t0 := Mannequin.torso(_keys(0.0, 0.0))  # pelvis at y = 0: shoulder height above the pelvis
	var dz := GRIP_Z - Mannequin.SH_W
	var rise: float = t0.sh_r.y
	hang_y = BAR.y - sqrt(reach * reach - dz * dz - pow(BAR.x - t0.sh_r.x, 2)) - rise
	top_y = BAR.y - 0.06 - rise  # chin over the bar: shoulders a little below it


func build(root: Node3D) -> void:
	var f := Props.pullup_frame(BAR.x, BAR.y)
	root.add_child(f)
	for n in f.get_children():  # the posts are drawn but don't drive framing; the bar does
		if n is MeshInstance3D and (n as MeshInstance3D).mesh is BoxMesh:
			n.add_to_group("noframe")


func _keys(u: float, y: float) -> Dictionary:
	var lean := r(lerpf(0.0, -8.0, u))  # chest up to the bar
	return {"pelvis": Vector3(-0.02, y, 0), "pelvis_pitch": lean * 0.5, "lumbar_pitch": lean, "thorax_pitch": lean,
		"head_pitch": r(-6.0), "scap_up": lerpf(0.035, -0.015, minf(u * 2.0, 1.0))}


func pose(u: float) -> Dictionary:
	var p := _keys(u, lerpf(hang_y, top_y, u))
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hip: Vector3 = t["hip_" + s]
		# legs hang straight below, knees soft, toes pointing down
		p["ankle_" + s] = hip + Vector3(0.05, -(Mannequin.THIGH + Mannequin.SHIN - 0.02), sg * 0.01)
		p["foot_fwd_" + s] = Vector3(0.6, -1.0, 0).normalized()
		p["foot_up_" + s] = Vector3(1.0, 0.6, 0).normalized()
		p["knee_pole_" + s] = Vector3(1, 0, 0)
		p["hand_" + s] = BAR + Vector3(0, 0, sg * GRIP_Z)
		p["hand_dir_" + s] = Vector3.UP
		p["elbow_pole_" + s] = Vector3(-0.1, -0.6, sg * 1.0)  # elbows out and down
	return p
