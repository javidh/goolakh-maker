## Seated cable row: feet on the plates with knees slightly bent, sit tall with arms straight, pull the handle to
## the belly squeezing the shoulder blades, let the arms go straight again slowly. No rocking, no shrugging.
extends Exercise

const SEAT_TOP := 0.42
const PULLEY := Vector3(1.04, 0.5, 0)
const ANKLE := Vector3(0.76, 0.29, 0.13)

var station: Node3D
var foot_up := Vector3(-0.86, 0.51, 0).normalized()  # sole normal: plate tilted back toward the user
var foot_fwd := Vector3(0.51, 0.86, 0).normalized()
var h0: Vector3  # handle centre with arms straight


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": -24.0, "elev": 10.0, "fov": 28.0, "max_y": 1.3}  # rear three-quarter: upper back visible
	# arms long, pull 1.1 s, squeeze, return 2 s, settle
	phases = [[0.35, 0.0, 0.0], [1.1, 0.0, 1.0], [0.4, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]
	var t := Mannequin.torso(_torso_keys(0.0))
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	var reach := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.045  # elbows soft, not locked
	# arms straight toward the pulley; grips sit 5.5 cm either side of the centre line
	h0 = sh + (PULLEY - sh).normalized() * sqrt(reach * reach - pow(Mannequin.SH_W - 0.055, 2))


func build(root: Node3D) -> void:
	var surface := Vector3(ANKLE.x, ANKLE.y, 0) - foot_up * Mannequin.ANKLE_H + foot_fwd * 0.05
	station = Props.cable_row(SEAT_TOP, surface, foot_up, PULLEY)
	root.add_child(station)


func _torso_keys(u: float) -> Dictionary:
	var lean := r(lerpf(9.0, -3.0, u))
	return {
		"pelvis": Vector3(0, SEAT_TOP + Mannequin.SEAT_DROP, 0),
		"pelvis_pitch": lean * 0.9,
		"lumbar_pitch": lean,
		"thorax_pitch": lean,
		"head_pitch": lean * 0.4,
		"scap_fwd": lerpf(0.045, -0.035, u),
	}


func _handle(u: float) -> Vector3:
	var belly := Vector3(Mannequin.BELLY_D + 0.07, SEAT_TOP + Mannequin.SEAT_DROP + 0.17, 0)
	return h0.lerp(belly, u)


func pose(u: float) -> Dictionary:
	var p := _torso_keys(u)
	var h := _handle(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["ankle_" + s] = Vector3(ANKLE.x, ANKLE.y, sg * ANKLE.z)
		p["foot_fwd_" + s] = foot_fwd
		p["foot_up_" + s] = foot_up
		p["knee_pole_" + s] = Vector3(0, 1, sg * 0.15)
		p["hand_" + s] = h + Vector3(0, 0, sg * 0.055)
		p["hand_dir_" + s] = (PULLEY - h).normalized()
		p["elbow_pole_" + s] = Vector3(-1.0, -0.7, sg * 0.25)
	return p


func update(u: float, _j: Dictionary) -> void:
	var h := _handle(u)
	Props.cable_row_update(station, h, PULLEY, h0.distance_to(h) * 0.5)  # 2:1 pulley
