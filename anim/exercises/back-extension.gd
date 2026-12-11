## Back extension (45-degree bench): hips on the pad (pad just below the hip crease), heels locked under the rollers,
## arms crossed on the chest; bend at the hips with a flat back until the trunk hangs toward the floor, then squeeze
## the glutes and rise until the body is one straight line (no arching past it). Lowers under control.
extends Exercise

const LEG := 45.0                       # leg line above horizontal
const HIP := Vector3(0.0, 0.95, 0)
const DOWN := 82.0                      # hip bend at the bottom (coach round 5: stop at ~75-90°, spine flat)

var leg_dir := Vector3.ZERO


func _init() -> void:
	Mannequin._measure()
	view = "side"
	cam = {"azimuth": -12.0, "elev": 8.0, "fov": 28.0}   # side, a little from behind: glutes and lower back
	# start straight at the top, lower 2 s, pause, rise 1.1 s
	phases = [[0.4, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.1, 1.0, 0.0], [0.25, 0.0, 0.0]]
	leg_dir = Vector3(cos(r(LEG)), sin(r(LEG)), 0)


func _ankle(z: float) -> Vector3:
	return HIP - leg_dir * (Mannequin.THIGH + Mannequin.SHIN - 0.01) + Vector3(0, 0, z)


func build(root: Node3D) -> void:
	var nrm := Vector3(leg_dir.y, -leg_dir.x, 0)
	root.add_child(PropsMachines.back_extension(leg_dir, HIP - leg_dir * 0.1 + nrm * 0.1, _ankle(0.0)))


func pose(u: float) -> Dictionary:
	var line := 90.0 - LEG                 # trunk pitch on the straight line
	var trunk := r(line + DOWN * u)
	# flat spine: pelvis, lumbar and thorax share one pitch (the bend is at the hips only); head in line with it
	var p := {"pelvis": HIP, "pelvis_pitch": trunk, "lumbar_pitch": trunk, "thorax_pitch": trunk - r(10.0 * u),
		"head_pitch": trunk - r(28.0 * u)}   # counters the mesh's resting neck curve so the head stays in line
	var nrm := Vector3(leg_dir.y, -leg_dir.x, 0)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = _ankle(sg * 0.11)
		p["foot_fwd_" + s] = nrm                       # soles flat on the plate
		p["foot_up_" + s] = leg_dir
		p["knee_pole_" + s] = nrm
	# arms crossed on the chest: each hand on the opposite shoulder's front
	var t := Mannequin.torso(p)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var other: Vector3 = t["sh_" + ("r" if s == "l" else "l")]
		p["hand_" + s] = other + t.bth.x * (Mannequin.CHEST_D + 0.03) - t.bth.y * (0.07 + (0.04 if s == "r" else 0.0)) - Vector3(0, 0, -sg * 0.02)
		p["elbow_pole_" + s] = t.bth.x - t.bth.y * 0.6 + Vector3(0, 0, sg * 0.5)
		p["grip_" + s] = 0.4
	return p
