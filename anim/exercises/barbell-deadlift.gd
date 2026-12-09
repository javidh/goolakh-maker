## Barbell deadlift: mid-foot under the bar, shins to the bar, hands just outside the legs, chest up, back flat, hips
## above the knees; push the floor away, bar dragging up the legs, hips and shoulders rising together to lockout;
## lower the same line back to the floor.
extends Exercise

const BAR_X := 0.09      # over mid-foot, touching the shins
const HAND_Z := 0.215

var bb: Node3D


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 32.0, "elev": 8.0, "fov": 28.0}  # side, turned toward the front so the near plate does not hide the legs
	phases = [[0.4, 0.0, 0.0], [1.3, 0.0, 1.0], [0.35, 1.0, 1.0], [1.8, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	bb = Props.barbell(1)
	root.add_child(bb)


static func _torso(lean_deg: float, pel: Vector3) -> Dictionary:
	var l := r(lean_deg)
	return {"pelvis": pel, "pelvis_pitch": l, "lumbar_pitch": l, "thorax_pitch": l, "head_pitch": l * 0.7}


## Bar against the shins at the floor, against the thighs at the top.
static func _bar_x(u: float) -> float:
	return BAR_X + 0.035 * smoothstep(0.0, 0.6, u)


## Pelvis path drives the lift: knees extend first (hips rise with the shoulders, same back angle), then the hips come
## through to lockout. The back angle is solved so the shoulders stay just ahead of / over the bar, and the bar height
## follows from straight arms, so the bar travels up the legs over mid-foot.
const P0 := Vector3(-0.279, 0.691, 0)   # set-up (bar on the floor)


const DRDL := preload("res://exercises/dumbbell-romanian-deadlift.gd")


func pose(u: float) -> Dictionary:
	var p1 := Vector3(0.006, 0.95, 0)
	var pel := Vector3(lerpf(P0.x, p1.x, smoothstep(0.25, 1.0, u)), lerpf(P0.y, p1.y, smoothstep(0.0, 0.75, u)), 0)
	var bx := _bar_x(u)
	var p := {}
	for it in 4:  # the bar rides the shins/thighs: solve lean and bar height, then put the bar on the legs, repeat
		var target := bx + lerpf(0.06, -0.09, smoothstep(0.2, 1.0, u))
		var lo := 0.0
		var hi := 85.0
		for k in 30:  # shoulders' x grows with the lean: bisection
			var mid := (lo + hi) * 0.5
			var shx: float = Mannequin.torso(_torso(mid, pel)).sh_r.x
			if shx < target:
				lo = mid
			else:
				hi = mid
		var lean := (lo + hi) * 0.5
		var t := Mannequin.torso(_torso(lean, pel))
		var sh: Vector3 = t.sh_r
		var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.012
		var by := sh.y - sqrt(maxf(reach * reach - pow(bx - sh.x, 2) - pow(HAND_Z - sh.z, 2), 0.01))
		p = _torso(lean, pel)
		feet(p, 0.0, 0.12, 8.0, 0.2)
		for s in ["l", "r"]:
			var sg := -1.0 if s == "l" else 1.0
			p["hand_" + s] = Vector3(bx, by, sg * HAND_Z)
			p["elbow_pole_" + s] = Vector3(-0.3, 0, sg * 1.0)
			p["knee_pole_" + s] = Vector3(1, 0, sg * 0.35)
		if it < 3:
			bx = DRDL.leg_front_x(p, by) + 0.02
	return p


func update(_u: float, j: Dictionary) -> void:
	bb.position = (j.hand_l + j.hand_r) * 0.5
