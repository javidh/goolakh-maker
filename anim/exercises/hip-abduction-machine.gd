## Hip abduction machine: sitting tall against the back pad holding the handles, knees bent, the pads on the outer
## knees; push the knees out wide with the hips, then return slowly. The torso stays still (no rocking).
extends Exercise

const SEAT := 0.47
const RECLINE := 14.0
const PIVOT_X := 0.0        # leg arms pivot under the hip joints (world x), z = +-PIVOT_Z
const PIVOT_Z := 0.106      # = the hip joints, so the pads stay on the knees

var mach: Node3D


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 35.0, "elev": 26.0, "fov": 28.0}   # front-side from above: knees travel out; a glimpse of the seated glutes
	phases = [[0.3, 0.0, 0.0], [1.1, 0.0, 1.0], [0.5, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


## u: 0 = knees together (6 degrees each side), 1 = knees out (36 degrees).
static func spread(u: float) -> float:
	return lerpf(6.0, 36.0, u)


static func hip_pt() -> Vector3:
	return Vector3(0, SEAT + Mannequin.SEAT_DROP, 0)


static func keys() -> Dictionary:
	var lean := r(-RECLINE)
	return {"pelvis": hip_pt(), "pelvis_pitch": lean + r(4.0), "lumbar_pitch": lean, "thorax_pitch": lean,
		"head_pitch": r(-3.0)}


## Knee and ankle of one leg at `deg` out from straight ahead (thigh horizontal, shin hanging).
static func leg(s: String, deg: float) -> Array:
	var sg := -1.0 if s == "l" else 1.0
	var h := hip_pt() + Vector3(0, 0, sg * Mannequin.HIP_W)
	var a := r(deg)
	var k := h + Vector3(cos(a), -0.02, sg * sin(a)) * Mannequin.THIGH
	var ank := k + Vector3(-0.05, -Mannequin.SHIN + 0.01, 0)
	return [k, ank]


static func seated(deg: float) -> Dictionary:
	var p := keys()
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var kl: Array = leg(s, deg)
		p["ankle_" + s] = kl[1]
		var out := Vector3(cos(r(deg)), 0, sg * sin(r(deg)))
		p["foot_fwd_" + s] = out
		p["knee_pole_" + s] = out + Vector3(0, 0.3, 0)
		# handles beside the hips
		p["hand_" + s] = Vector3(t.pel.x + 0.05, t.pel.y - 0.04, sg * 0.3)
		p["elbow_pole_" + s] = Vector3(-0.6, 0.2, sg * 0.8)
	return p


## The machine: seat shell, two leg arms (pads inner for adduction, outer for abduction), handles.
static func machine(root: Node3D, inner: bool) -> Node3D:
	var t := Mannequin.torso(keys())
	var back_pt: Vector3 = t.pel - t.bth.x * (Mannequin.BACK_D + 0.02)
	var kl: Array = leg("r", 0.0)
	var m := PropsMachines.hip_machine(SEAT, -0.22, 0.3, RECLINE, back_pt, PIVOT_X, PIVOT_Z, kl[0], kl[1], inner, -0.7)
	root.add_child(m)
	PropsMachines.handles(root, [Vector3(t.pel.x + 0.05, t.pel.y - 0.04, -0.3), Vector3(t.pel.x + 0.05, t.pel.y - 0.04, 0.3)])
	return m


## Swing the leg arms to `deg` (they follow the knees) and lift the stack.
static func move(m: Node3D, deg: float, lift: float) -> void:
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		# arm pivots near the hip line: rotate so it follows the thigh
		(m.get_node("arm_" + s) as Node3D).rotation = Vector3(0, -sg * r(deg), 0)
	(m.get_meta("stack") as Node3D).position = Vector3(0, 0.2 * lift, 0)


func build(root: Node3D) -> void:
	mach = machine(root, false)


func pose(u: float) -> Dictionary:
	return seated(spread(u))


func update(u: float, _j: Dictionary) -> void:
	move(mach, spread(u), u)
