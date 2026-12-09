## Assisted pull-up (machine): kneeling on the assistance platform, full hang from handles a bit wider than the
## shoulders; pull until the chin clears the handles, lower slowly to a full hang. The platform rises with the body,
## the counterweight goes the other way. Legs still.
extends Exercise

const BAR := Vector3(0.0, 2.25, 0)
const GRIP_Z := 0.34
const TOWER_X := -0.55

var hang_y: float
var top_y: float
var platform: Node3D
var counter: Node3D


func _init() -> void:
	Mannequin._measure()
	view = "three-quarter"
	cam = {"azimuth": 50.0, "elev": 4.0, "fov": 28.0, "margin": 0.05}  # front three-quarter
	phases = [[0.35, 0.0, 0.0], [1.2, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	var t0 := Mannequin.torso(_keys(0.0, 0.0))
	var dz := GRIP_Z - Mannequin.SH_W
	var rise: float = t0.sh_r.y
	hang_y = BAR.y - sqrt(reach * reach - dz * dz - pow(BAR.x - t0.sh_r.x, 2)) - rise
	top_y = BAR.y - 0.06 - rise


func build(root: Node3D) -> void:
	var frame := Look.mat(Look.FRAME, 0.6, 0.15)
	var pad := Look.mat(Look.PAD, 0.9)
	var steel := Look.mat(Look.STEEL, 0.35, 0.8)
	var m := Node3D.new()
	m.add_to_group("noframe")  # tall frame and stack: drawn, framing follows the body, handles and platform
	root.add_child(m)
	# two uprights behind the user, a top frame with forward handle arms, a floor base
	for z in [-0.42, 0.42]:
		Props.box(m, Vector3(0.09, BAR.y + 0.15, 0.09), Vector3(TOWER_X + 0.2, (BAR.y + 0.15) * 0.5, z), frame)
		var arm := Props.box(m, Vector3(1, 1, 1), Vector3.ZERO, frame)
		Look.span(arm, Vector3(TOWER_X + 0.2, BAR.y + 0.1, z), Vector3(BAR.x, BAR.y + 0.04, z), 0.06)
		var h := Props.cyl(m, 0.017, 0.16, steel)
		h.transform = Transform3D(Basis(Vector3.RIGHT, PI / 2), Vector3(BAR.x, BAR.y, z * GRIP_Z / 0.42))
		var hb := Props.box(m, Vector3(0.03, 0.04, 0.03), Vector3(BAR.x, BAR.y + 0.03, z * GRIP_Z / 0.42), frame)
	Props.box(m, Vector3(0.9, 0.05, 0.95), Vector3(TOWER_X + 0.25, 0.025, 0), frame)
	Props.box(m, Vector3(0.12, BAR.y + 0.15, 0.85), Vector3(TOWER_X + 0.2, BAR.y + 0.2, 0), frame).scale = Vector3(1, 0.04, 1)
	counter = Props.stack(m, TOWER_X - 0.05, 0.0)
	# knee platform on a lever (moves with the body)
	platform = Node3D.new()
	root.add_child(platform)
	Props.box(platform, Vector3(0.5, 0.06, 0.5), Vector3(-0.2, 0, 0), pad)
	var lever := Props.box(platform, Vector3(1, 1, 1), Vector3.ZERO, frame)
	Look.span(lever, Vector3(-0.2, -0.03, 0), Vector3(TOWER_X + 0.2, -0.25, 0), 0.06)


func _keys(u: float, y: float) -> Dictionary:
	var lean := r(lerpf(0.0, -8.0, u))
	return {"pelvis": Vector3(-0.02, y, 0), "pelvis_pitch": lean * 0.5, "lumbar_pitch": lean, "thorax_pitch": lean,
		"head_pitch": r(-6.0), "scap_up": lerpf(0.035, -0.015, minf(u * 2.0, 1.0))}


func _knee_y(t: Dictionary) -> float:
	return t.hip_r.y - Mannequin.THIGH * 0.99


func pose(u: float) -> Dictionary:
	var p := _keys(u, lerpf(hang_y, top_y, u))
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hip: Vector3 = t["hip_" + s]
		# kneeling: thighs hang straight down, shins lie back along the platform
		var knee := Vector3(hip.x + 0.02, _knee_y(t), hip.z)
		p["ankle_" + s] = knee + Vector3(-Mannequin.SHIN * 0.97, 0.0, 0)
		p["foot_fwd_" + s] = Vector3(-0.3, -1.0, 0).normalized()
		p["foot_up_" + s] = Vector3(-1.0, 0.3, 0).normalized()
		p["knee_pole_" + s] = Vector3(1, -0.1, 0)
		p["hand_" + s] = BAR + Vector3(0, 0, sg * GRIP_Z)
		p["hand_dir_" + s] = Vector3.UP
		p["elbow_pole_" + s] = Vector3(-0.1, -0.6, sg * 1.0)
	return p


func update(u: float, j: Dictionary) -> void:
	var y: float = _knee_y(j) - 0.075  # platform top under the knees and shins
	platform.position = Vector3(0, y, 0)
	counter.position = Vector3(0, (top_y - lerpf(hang_y, top_y, u)) * 0.5, 0)
