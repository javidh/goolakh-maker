## Farmer carry: heavy dumbbells at the sides, standing tall with the shoulders back, walking with short, quick steps;
## the torso stays upright and level (no leaning to a side), arms long, handles crushed. The hips stay centred and the
## planted feet slide back instead: on the textureless floor this reads as walking, like a camera following the hips.
## Two strides (four steps) per loop.
extends Exercise

const STEP := 0.46        # step length (front heel to back heel at contact): short steps
const STANCE := 0.6       # share of each foot's cycle on the floor
const PEL_Y := 0.905

var db: Array[Node3D] = []


func _init() -> void:
	view = "side"
	cam = {"azimuth": 34.0, "elev": 6.0, "fov": 28.0}
	phases = [[2.4, 0.0, 1.0]]


## Walking is continuous: progress is linear in time (no easing), so the loop has no pause.
func u_at(t: float) -> float:
	return clampf(t / seconds(), 0.0, 1.0)


func build(root: Node3D) -> void:
	for i in 2:
		var d := Props.dumbbell(0.075, 0.085, 0.13)
		root.add_child(d)
		db.append(d)


func pose(u: float) -> Dictionary:
	var c := u * 2.0                  # two gait cycles per loop
	var bob := -0.012 * cos(c * TAU * 2.0)
	var p := {"pelvis": Vector3(0, PEL_Y + bob, 0), "pelvis_pitch": r(2.0), "lumbar_pitch": r(0.0),
		"thorax_pitch": r(-2.0), "head_pitch": r(0.0), "scap_fwd": -0.01}
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var ph := fposmod(c + (0.0 if s == "l" else 0.5), 1.0)
		var x: float
		var lift := 0.0
		var pitch := 0.0              # foot pitch (deg): + = toes down (push-off), - = toes up (heel strike)
		if ph < STANCE:
			var k := ph / STANCE      # planted: slides from front to back
			x = lerpf(STEP * 0.5, -STEP * 0.5, k)
			pitch = 22.0 * smoothstep(0.75, 1.0, k)
		else:
			var k := (ph - STANCE) / (1.0 - STANCE)  # swing: from back to front, lifted
			x = lerpf(-STEP * 0.5, STEP * 0.5, ease_io(k))
			lift = 0.07 * sin(k * PI)
			pitch = lerpf(22.0, -8.0, smoothstep(0.0, 0.7, k)) * (1.0 - smoothstep(0.85, 1.0, k))
		var a := r(pitch)
		var ff := Vector3(cos(a), -sin(a), 0)
		var fu := Vector3(sin(a), cos(a), 0)
		# rotate about the ball when toes down, about the heel when toes up, so the sole stays on the floor
		var ankle := Vector3(x, Mannequin.ANKLE_H + lift, sg * 0.11)
		if pitch > 0.0:
			var rest := Vector3(0.13, -0.064, 0)
			ankle = Vector3(x, Mannequin.ANKLE_H, sg * 0.11) + rest - Look.frame(ff, fu) * rest + Vector3(0, lift, 0)
		else:
			var heel := Vector3(-0.05, -0.06, 0)
			ankle = Vector3(x, Mannequin.ANKLE_H, sg * 0.11) + heel - Look.frame(ff, fu) * heel + Vector3(0, lift, 0)
		p["ankle_" + s] = ankle
		p["foot_fwd_" + s] = ff
		p["foot_up_" + s] = fu
		p["knee_pole_" + s] = Vector3(1, -0.05, 0)
	var t := Mannequin.torso(p)
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.02
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var sway := 0.015 * sin(c * TAU + (0.0 if s == "l" else PI))  # heavy bells barely swing
		p["hand_" + s] = sh + Vector3(sway, -sqrt(reach * reach - 0.0036), sg * 0.06)
		p["elbow_pole_" + s] = Vector3(-1, 0, sg * 0.4)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		db[i].transform = Transform3D(Look.frame(Vector3.UP, Vector3.RIGHT), j["hand_l" if i == 0 else "hand_r"])
