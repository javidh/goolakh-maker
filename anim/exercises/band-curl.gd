## Band curl: standing on the middle of a band, an end in each hand, palms forward, elbows pinned at the sides; curl
## the hands to the shoulders, squeeze, lower slowly against the band. Body and elbows stay still.
extends Exercise

const FOOT_X := 0.03
const REST := 0.55        # each strand's unstretched length (foot to hand)

var strands: Array[MeshInstance3D] = []
var handles: Array[Node3D] = []


func _init() -> void:
	view = "three-quarter"
	cam = {"azimuth": 45.0, "elev": 4.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.35, 1.0, 1.0], [2.0, 1.0, 0.0], [0.25, 0.0, 0.0]]


func build(root: Node3D) -> void:
	for i in 2:
		strands.append(PropsBands.band(root))
		handles.append(PropsBands.handle(root))
	# the band's middle under both arches (a flat strap across the floor between the feet)
	var mid := PropsBands.band(root)
	PropsBands.band_span(mid, Vector3(FOOT_X + 0.05, 0.012, -0.2), Vector3(FOOT_X + 0.05, 0.012, 0.2), 0.4)


func pose(u: float) -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.94, 0), "pelvis_pitch": r(2.0), "head_pitch": r(0.0)}
	feet(p, FOOT_X, 0.13, 8.0)
	var t := Mannequin.torso(p)
	var a := r(lerpf(4.0, 140.0, u))
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var sh: Vector3 = t["sh_" + s]
		var elbow := sh + Mannequin.UPPER * Vector3(0.06, -1.0, sg * 0.15).normalized()
		var hand := elbow + (Mannequin.FORE + Mannequin.GRIP - 0.004) * Vector3(sin(a), -cos(a), sg * lerpf(0.25, 0.05, u)).normalized()
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = elbow - (sh + hand) * 0.5 + Vector3(-0.02, 0, 0)
	return p


func update(_u: float, j: Dictionary) -> void:
	for i in 2:
		var s := "l" if i == 0 else "r"
		var sg := -1.0 if i == 0 else 1.0
		var h: Vector3 = j["hand_" + s]
		# palms forward: handle across (along Z); the strand leaves the bottom of the fist toward the foot
		handles[i].transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.BACK), h)
		var foot := Vector3(FOOT_X + 0.05, 0.015, sg * 0.2)
		PropsBands.band_span(strands[i], foot, h + (foot - h).normalized() * 0.03, REST)
