## Hanging knee raise: dead hang from the bar, belly braced, legs straight down; raise the knees toward the chest past
## hip height, curling the pelvis up (posterior tilt) at the top; lower slowly without swinging.
extends Exercise

const BAR := Vector3(0.0, 2.3, 0)
const HAND_Z := 0.26
const CURL := 22.0          # pelvis posterior tilt at the top (degrees)
const THIGH_UP := 108.0     # thigh angle from hanging straight down at the top (past horizontal)
const KNEE_BEND := 95.0     # knee flexion at the top

var hang_sh := Vector3.ZERO  # shoulder midpoint in the dead hang (fixed: no swing)


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 38.0, "elev": 5.0, "fov": 28.0, "margin": 0.05}  # three-quarter: both legs and both posts show
	phases = [[0.35, 0.0, 0.0], [1.2, 0.0, 1.0], [0.3, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	Mannequin._measure()  # body sizes are measured from body.glb on first use
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.008
	var dz := HAND_Z - Mannequin.SH_W
	hang_sh = BAR + Vector3(-0.02, -sqrt(reach * reach - dz * dz - 0.02 * 0.02), 0)


## Full pull-up bar: two posts at the bar's ends; the three-quarter camera puts the body between them.
func build(root: Node3D) -> void:
	root.add_child(Props.pullup_frame(BAR.x, BAR.y))


func pose(u: float) -> Dictionary:
	var curl := r(-CURL * u)            # pelvis tips back (bottom forward)
	var keys := {"pelvis_pitch": curl, "lumbar_pitch": curl * 0.6, "thorax_pitch": r(2.0 * u), "head_pitch": r(4.0 * u)}
	keys.pelvis = Vector3.ZERO
	var t0 := Mannequin.torso(keys)
	var sh0: Vector3 = (t0.sh_l + t0.sh_r) * 0.5
	var p := keys.duplicate()
	p.pelvis = hang_sh - Vector3(sh0.x, sh0.y, 0)
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = Vector3(BAR.x, BAR.y, sg * HAND_Z)
		p["elbow_pole_" + s] = Vector3(-0.2, 0, sg)
		var hip: Vector3 = t["hip_" + s]
		# thigh swings up in front; the shin hangs from the knee (knee bends as the thigh rises)
		var ta := r(THIGH_UP * ease_io(u))
		var thigh_dir := Vector3(sin(ta), -cos(ta), 0)
		var knee := hip + thigh_dir * Mannequin.THIGH
		var kb := r(KNEE_BEND * smoothstep(0.0, 0.7, u) + 4.0)
		var sa := ta - kb                       # shin angle from straight down, rotated back by the knee bend
		var shin_dir := Vector3(sin(sa), -cos(sa), 0)
		var ank := knee + shin_dir * Mannequin.SHIN
		p["ankle_" + s] = Vector3(ank.x, ank.y, sg * (Mannequin.HIP_W + 0.005))
		p["knee_pole_" + s] = Vector3(cos(ta), sin(ta), sg * 0.05)  # kneecap faces forward/up with the thigh
		# relaxed feet: slightly pointed, toes forward
		var fwd := Vector3(cos(sa), sin(sa), 0) * 0.8 + shin_dir * 0.6
		p["foot_fwd_" + s] = fwd.normalized()
		p["foot_up_" + s] = -shin_dir
	return p
