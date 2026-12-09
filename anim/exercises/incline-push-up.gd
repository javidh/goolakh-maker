## Incline push-up: hands on the bench edge a bit wider than the shoulders, body a straight line from head to heels on
## the toes; the chest lowers to the bench edge (elbows ~45°) and pushes back up, pivoting at the feet.
extends Exercise

const BENCH := 0.43
const HAND := Vector3(0.02, BENCH + 0.03, 0)  # wrist joint just above the pad at its near edge (x = 0)

var ankle_x := 0.0
var top_phi := 0.0
var bottom_phi := 0.0


func _init() -> void:
	view = "side"
	cam = {"azimuth": 25.0, "elev": 10.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	Mannequin._measure()  # body constants are measured lazily
	var reach := Mannequin.UPPER + Mannequin.FORE   # shoulder to wrist
	# place the feet so that at the bottom (chest at the bench edge) the shoulders are just over the hands
	ankle_x = -1.2
	for i in 25:
		bottom_phi = _solve(0.0)
		var t := Mannequin.torso(_body(bottom_phi))
		ankle_x -= float(t.sh_r.x) - (HAND.x + 0.03)
	bottom_phi = _solve(0.0)
	top_phi = _solve(reach - 0.04)


## Body pitched forward as one straight line, pivoting at the ankles; phi = body angle above horizontal.
func _body(phi: float) -> Dictionary:
	var ankle := Vector3(ankle_x, 0.12, 0)
	var d := Vector3(cos(phi), sin(phi), 0)
	var hip := ankle + d * (Mannequin.THIGH + Mannequin.SHIN - 0.004)
	var lean := PI / 2 - phi
	return {"pelvis": hip, "pelvis_pitch": lean, "lumbar_pitch": lean, "thorax_pitch": lean, "head_pitch": lean - r(8.0)}


## phi for a given shoulder-to-hand distance (0 = chest down on the bench edge).
func _solve(dist: float) -> float:
	var lo := deg_to_rad(5.0)
	var hi := deg_to_rad(70.0)
	for i in 40:
		var mid := (lo + hi) * 0.5
		var t := Mannequin.torso(_body(mid))
		var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
		var d: float
		if dist <= 0.0:
			# chest front just above the bench top
			var chest: Vector3 = t.pos.spine_03 + t.bth.x * Mannequin.CHEST_D
			d = chest.y - (BENCH + 0.02)
		else:
			d = sh.distance_to(HAND) - dist
		if d > 0.0:
			hi = mid
		else:
			lo = mid
	return (lo + hi) * 0.5


func pose(u: float) -> Dictionary:
	var p := _body(lerpf(top_phi, bottom_phi, u))
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(ankle_x, 0.12, sg * 0.1)
		p["foot_fwd_" + s] = Vector3(0.55, -0.83, 0).normalized()   # on the toes, heels up
		p["foot_up_" + s] = Vector3(0.83, 0.55, 0).normalized()
		p["knee_pole_" + s] = Vector3(0, -1, 0)
		# flat open hand: wrist on the pad edge, fingers forward (+X), palm down on the pad
		var wrist := HAND + Vector3(0, 0, sg * (Mannequin.SH_W + 0.07))
		var t := Mannequin.torso(p)
		var sh: Vector3 = t["sh_" + s]
		p["hand_" + s] = wrist + (wrist - sh).normalized() * Mannequin.GRIP   # IK end = wrist + grip along the forearm
		p["finger_dir_" + s] = Vector3(1, 0, 0)
		p["palm_" + s] = Vector3.DOWN
		p["grip_" + s] = 0.0
		p["elbow_pole_" + s] = Vector3(-0.8, 0.3, sg * 0.8)  # elbows back and ~45° out
	return p


func build(root: Node3D) -> void:
	root.add_child(Props.flat_bench(-0.06, 1.1, BENCH))  # hands on its near edge (x = 0)
