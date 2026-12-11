## Chest-supported dumbbell row: adjustable bench at a low incline (~30 degrees), chest and belly on the pad, feet on
## the floor straddling the seat, dumbbells hanging straight down from the shoulders; row the elbows back past the
## ribs, squeezing the shoulder blades, chest stays on the pad; lower until the arms are straight. No shrugging.
extends Exercise

const INCLINE := 30.0                     # pad angle above horizontal
const SEAT := 0.45
const PAD0 := Vector3(-0.2, SEAT + 0.02, 0)  # bottom of the back pad's front surface (world); pad rises toward +X
const BX := -0.3                          # bench origin (world x)

var PEL := Vector3.ZERO
var ankle_x := 0.0

var db: Array[Node3D] = []
var low := {}
var top := {}


func _init() -> void:
	Mannequin._measure()
	# chest on the pad near its upper end; trunk parallel to the pad
	var up := Vector3(cos(r(INCLINE)), sin(r(INCLINE)), 0)
	var t0 := Mannequin.torso(_keys(0.0))
	PEL = PAD0 + up * 0.6 - _chest(t0)
	var hy := PEL.y - Mannequin.ANKLE_H
	ankle_x = PEL.x - sqrt(maxf(pow(Mannequin.THIGH + Mannequin.SHIN - 0.04, 2) - hy * hy - 0.017, 0.0))
	view = "three-quarter"
	cam = {"azimuth": -32.0, "elev": 22.0, "fov": 28.0}    # from behind and above: the back and the elbows' path
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_keys(0.0))
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.025
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		low[s] = sh + Vector3(0.02, -reach, sg * 0.02)
		# beside the lower ribs: elbow past the back
		top[s] = t.pos.spine_02 + t.bth.x * 0.02 + Vector3(0, 0, sg * (Mannequin.SH_W + 0.06)) + Vector3(0.0, -0.06, 0)


## Chest front point (pad contact) for torso landmarks t.
static func _chest(t: Dictionary) -> Vector3:
	return t.pos.spine_03 + t.bth.x * (Mannequin.CHEST_D + 0.01) - t.bth.y * 0.05


func _keys(u: float) -> Dictionary:
	var lean := r(90.0 - INCLINE)
	return {"pelvis": PEL, "pelvis_pitch": lean - r(10.0), "lumbar_pitch": lean, "thorax_pitch": lean,
		"head_pitch": lean + r(10.0), "scap_fwd": lerpf(0.01, -0.025, u)}


func build(root: Node3D) -> void:
	# the bench is turned to face -X so its back pad rises toward +X (local x = BX - world x)
	var b := Props.bench(SEAT, Vector2(-0.3, -0.12), INCLINE, Vector3(BX - PAD0.x, PAD0.y, 0))
	b.transform = Transform3D(Basis(Vector3.UP, PI), Vector3(BX, 0, 0))
	root.add_child(b)
	for i in 2:
		var d := Props.dumbbell(0.062, 0.07, 0.13)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		# feet on the floor behind, straddling the seat, legs long, knees soft
		p["ankle_" + s] = Vector3(ankle_x, Mannequin.ANKLE_H, sg * 0.22)
		p["foot_fwd_" + s] = Vector3(1, 0, sg * 0.15).normalized()
		p["knee_pole_" + s] = Vector3(1, -0.2, sg * 0.3)
		p["hand_" + s] = (low[s] as Vector3).lerp(top[s], u)
		p["elbow_pole_" + s] = Vector3(-0.8, 0.8, sg * 0.4)
	return p


## Neutral grip: handles front to back.
func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.UP, Vector3.RIGHT), j["hand_l" if i == 0 else "hand_r"])
