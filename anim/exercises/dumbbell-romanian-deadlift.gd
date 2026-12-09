## Dumbbell Romanian deadlift: stand tall with the dumbbells in front of the thighs, soft knees that stay soft,
## push the hips back with a flat back, slide the weights down the legs to below the knees, drive the hips forward.
extends Exercise

const LEAN := 72.0        # degrees of hinge at the stretch
const HIP_BACK := 0.2     # pelvis travels back this far
const HAND_Z := 0.155

var db: Array[Node3D] = []


func _init() -> void:
	view = "side"
	cam = {"azimuth": 0.0, "elev": 6.0, "fov": 28.0}
	phases = [[0.4, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.1, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.062, 0.07, 0.13)
		root.add_child(d)
		db.append(d)


static func hinge_pose(u: float, lean_max: float, hip_back: float, half_w: float) -> Dictionary:
	var lean := r(lerpf(0.0, lean_max, u))
	var px := -hip_back * u
	# soft knees: hip-to-ankle distance a little under the straight leg, kept constant
	var d := Mannequin.THIGH + Mannequin.SHIN - 0.025
	var dz := Mannequin.HIP_W - half_w
	var py := Mannequin.ANKLE_H + sqrt(d * d - px * px - dz * dz)
	var p := {
		"pelvis": Vector3(px, py, 0),
		"pelvis_pitch": lean,
		"lumbar_pitch": lean,
		"thorax_pitch": lean,
		"head_pitch": lean * 0.85,  # neck long, gaze down-forward
	}
	feet(p, 0.0, half_w, 6.0, 0.15)
	return p


# Front of the leg (m in front of the bone line), measured from body.glb: thigh from hip to knee, shin knee to ankle.
const THIGH_FRONT := [0.10, 0.105, 0.112, 0.114, 0.114, 0.109, 0.102, 0.081, 0.071, 0.061, 0.053]
const SHIN_FRONT := [0.053, 0.041, 0.033, 0.034, 0.033, 0.030, 0.030, 0.028, 0.028, 0.037, 0.04]


static func _table(tab: Array, t: float) -> float:
	var f := clampf(t, 0.0, 1.0) * (tab.size() - 1)
	var i := mini(int(f), tab.size() - 2)
	return lerpf(tab[i], tab[i + 1], f - i)


## x of the front surface of the (right) leg at height y, for pose p: the bar or weights ride on it.
static func leg_front_x(p: Dictionary, y: float) -> float:
	var t := Mannequin.torso(p)
	var hip: Vector3 = t.hip_r
	var ank: Vector3 = p.ankle_r
	var knee := Mannequin.ik(hip, ank, Mannequin.THIGH, Mannequin.SHIN, p.knee_pole_r)
	var segs := [[knee, ank, SHIN_FRONT], [hip, knee, THIGH_FRONT]]
	if y >= knee.y:
		segs = [[hip, knee, THIGH_FRONT]]
	else:
		segs = [[knee, ank, SHIN_FRONT]]
	var a: Vector3 = segs[0][0]
	var b: Vector3 = segs[0][1]
	var tt := clampf((y - a.y) / (b.y - a.y), 0.0, 1.0) if absf(b.y - a.y) > 0.001 else 0.0
	var c := a.lerp(b, tt)
	var dir := (b - a).normalized()
	return c.x + _table(segs[0][2], tt) / maxf(absf(dir.y), 0.3)


## Hands hang (straight arms) to a weight path that rides the front of the legs; `clear` = weight centre to skin.
static func ride_legs(p: Dictionary, hand_z: float, clear: float) -> void:
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.012
	var bx := 0.15
	var hy := 0.0
	for k in 4:
		hy = INF
		for s in ["l", "r"]:
			var sg := -1.0 if s == "l" else 1.0
			var sh: Vector3 = t["sh_" + s]
			hy = minf(hy, sh.y - sqrt(maxf(reach * reach - pow(bx - sh.x, 2) - pow(sg * hand_z - sh.z, 2), 0.01)))
		bx = leg_front_x(p, hy) + clear
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = Vector3(bx, hy, sg * hand_z)
		p["elbow_pole_" + s] = Vector3(-0.3, 0, sg * 1.0)


func pose(u: float) -> Dictionary:
	var p := hinge_pose(u, LEAN, HIP_BACK, Mannequin.HIP_W + 0.01)
	ride_legs(p, HAND_Z, 0.065)  # dumbbell heads against the thighs / shins
	return p


## Dumbbells hang from the fists, handles across the body (pronated grip in front of the thighs).
func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), j["hand_l" if i == 0 else "hand_r"])
