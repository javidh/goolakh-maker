## Leg extension: back on the pad, knees at the seat's front edge in line with the machine's pivot, roller pad on the
## lower shins, hands on the side handles; straighten the legs, pause at the top, lower slowly. Hips stay on the seat.
extends Exercise

const SEAT := 0.5
const RECLINE := 12.0
const FLEX0 := 92.0        # knee bend at the start (degrees; 0 = straight)
const FLEX1 := 4.0         # top: legs straight, not snapped
const ROLLER := 0.36       # roller below the knee pivot, along the shin (lower shin, above the ankle)

var hip := Vector3.ZERO
var knee := Vector3.ZERO
var mach: Node3D


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": 18.0, "elev": 10.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.6, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	hip = Vector3(0, SEAT + Mannequin.SEAT_DROP, 0)
	knee = hip + Vector3(Mannequin.THIGH, -0.01, 0)


func _keys() -> Dictionary:
	var lean := r(-RECLINE)
	return {"pelvis": hip, "pelvis_pitch": lean, "lumbar_pitch": lean, "thorax_pitch": lean, "head_pitch": r(-4.0)}


func _shin(u: float) -> Vector3:
	var a := r(lerpf(FLEX0, FLEX1, u))   # knee bend: shin direction from the thigh line, rotating down
	return Vector3(cos(a), -sin(a), 0)


func build(root: Node3D) -> void:
	var t := Mannequin.torso(_keys())
	var back_pt: Vector3 = t.pel - t.bth.x * (Mannequin.BACK_D + 0.02)
	var pivot := Vector3(knee.x, knee.y, 0.27)
	mach = PropsMachines.leg_extension(SEAT, -0.22, knee.x - 0.07, RECLINE, back_pt, pivot, ROLLER, -0.75)
	root.add_child(mach)
	PropsMachines.handles(root, [hip + Vector3(0.02, -0.08, -0.29), hip + Vector3(0.02, -0.08, 0.29)])


func pose(u: float) -> Dictionary:
	var p := _keys()
	var d := _shin(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var k := knee + Vector3(0, 0, sg * 0.12)
		p["ankle_" + s] = Vector3(hip.x, hip.y, sg * 0.12) + (k - Vector3(hip.x, hip.y, sg * 0.12)).normalized() * Mannequin.THIGH + d * Mannequin.SHIN
		var fwd := Vector3(-d.y, d.x, 0)             # toes: perpendicular to the shin, pointing forward / up
		p["foot_fwd_" + s] = (fwd + d * 0.25).normalized()
		p["foot_up_" + s] = -d
		p["knee_pole_" + s] = Vector3(0.3, 1, 0)
		p["hand_" + s] = hip + Vector3(0.02, -0.08, sg * 0.29)
		p["elbow_pole_" + s] = Vector3(-0.6, 0.2, sg * 0.7)
	return p


func update(u: float, _j: Dictionary) -> void:
	var d := _shin(u)
	var lever: Node3D = mach.get_node("lever")
	lever.rotation = Vector3(0, 0, atan2(d.x, -d.y))     # 0 = hanging straight down
	# the roller sits in front of the shin: offset by its radius + the shin's thickness
	lever.position = Vector3(knee.x, knee.y, 0.27) + Vector3(-d.y, d.x, 0) * 0.085
	(mach.get_meta("stack") as Node3D).position = Vector3(0, 0.22 * u, 0)
