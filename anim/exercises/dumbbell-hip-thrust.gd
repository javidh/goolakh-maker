## Dumbbell hip thrust: upper back (just under the shoulder blades) on the long edge of a flat bench, feet flat about
## hip-width, a dumbbell across the hip crease held at both ends; drive the hips up until the body is flat from
## shoulders to knees (shins vertical, chin tucked, ribs down), pause, lower slowly. Rotates about the bench edge.
extends Exercise

const BENCH := 0.43
const EDGE := Vector3(0.0, BENCH, 0)   # bench edge (the bench runs along Z, its pad behind the edge toward -X)
const TOP := -92.0                     # trunk pitch at the top: flat (a touch past level at the hips, no arch)
const BOTTOM := -48.0                  # hips low, near the floor

var db: Node3D
var ankle_x := 0.0
var contact := Vector3.ZERO            # back surface point that rests on the edge (pelvis at the origin, per pitch)


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": 14.0, "elev": 10.0, "fov": 28.0, "margin": 0.06}
	# start at the bottom, drive up, squeeze, lower slowly
	phases = [[0.35, 0.0, 0.0], [1.0, 0.0, 1.0], [0.6, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var top := _keys(1.0)
	var t := Mannequin.torso(top)
	# shins vertical at the top: the knee straight above the ankle, a thigh's length from the hip
	var ky := Mannequin.ANKLE_H + Mannequin.SHIN
	ankle_x = t.hip_r.x + sqrt(maxf(Mannequin.THIGH * Mannequin.THIGH - pow(ky - t.hip_r.y, 2), 0.0)) - 0.01


static func _pitches(u: float) -> Array:
	var tp := lerpf(BOTTOM, TOP, u)
	return [r(tp + 4.0 * u), r(tp), r(tp + 14.0 * u - 2.0)]   # pelvis, lumbar, thorax: neutral; the upper back rolls over the edge with the head


## Pelvis placed so the back's contact point sits on the bench edge.
func _keys(u: float) -> Dictionary:
	var pt := _pitches(u)
	var k := {"pelvis": Vector3.ZERO, "pelvis_pitch": pt[0], "lumbar_pitch": pt[1], "thorax_pitch": pt[2]}
	k["head_pitch"] = pt[2] + r(lerpf(35.0, 72.0, u))   # chin tucked: at the top the gaze ends on the knees (coach round 5)
	var t := Mannequin.torso(k)
	var c: Vector3 = t.pos.spine_03 - t.bth.y * 0.06 - t.bth.x * (Mannequin.BACK_D + 0.005)
	k["pelvis"] = EDGE + Vector3(0, 0.035, 0) - c
	return k


func build(root: Node3D) -> void:
	var b := Props.flat_bench(-0.55, 0.55, BENCH)  # turned across: its long edge (x = 0) under the upper back
	b.transform = Transform3D(Basis(Vector3.UP, PI / 2), Vector3(-0.145, 0, 0))
	root.add_child(b)
	db = Props.dumbbell(0.075, 0.08, 0.13)
	root.add_child(db)


func pose(u: float) -> Dictionary:
	var p := _keys(u)
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(ankle_x, Mannequin.ANKLE_H, sg * 0.14)
		p["foot_fwd_" + s] = Vector3(1, 0, sg * 0.12).normalized()
		p["knee_pole_" + s] = Vector3(0.3, 1, sg * 0.15)
	# dumbbell across the hip crease; hands hold its ends
	var c := _db(t)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0.03, sg * 0.13)
		p["elbow_pole_" + s] = Vector3(-0.3, 0.2, sg * 1.0)
		p["grip_" + s] = 0.7
	return p


func _db(t: Dictionary) -> Vector3:
	return t.pel + t.bpel.x * 0.16 + t.bpel.y * 0.02


func update(_u: float, j: Dictionary) -> void:
	db.transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), _db(j))
