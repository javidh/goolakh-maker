## Overhead dumbbell triceps extension: seated tall on an upright bench, one dumbbell overhead in both hands, upper
## arms close to the head with elbows pointing forward; lower it behind the head by bending the elbows, straighten.
extends Exercise

const SEAT_TOP := 0.47
const RECLINE := 4.0

var db: Node3D


func _init() -> void:
	view = "side"
	cam = {"azimuth": 25.0, "elev": 6.0, "fov": 28.0}
	# overhead, lower behind the head 2 s, stretch, extend 1 s, overhead
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.25, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]


func build(root: Node3D) -> void:
	var t := Mannequin.torso(_keys())
	root.add_child(Props.bench(SEAT_TOP, Vector2(-0.17, 0.25), 90.0 - RECLINE, t.pel - t.bth.x * Mannequin.BACK_D))
	db = Props.dumbbell(0.065, 0.07, 0.13)
	root.add_child(db)


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(0, SEAT_TOP + Mannequin.SEAT_DROP, 0), "pelvis_pitch": r(-RECLINE), "head_pitch": r(-2.0)}
	feet(p, 0.44, 0.24, 15.0, 0.6)
	return p


func _elbow(t: Dictionary, s: String) -> Vector3:
	var sg := -1.0 if s == "l" else 1.0
	return t["sh_" + s] + Mannequin.UPPER * Vector3(0.22, 1.0, -sg * 0.3).normalized()


## Forearm direction: straight up (extended) rotating back and down behind the head.
func _fdir(u: float) -> Vector3:
	var a := r(lerpf(4.0, 128.0, u))
	return Vector3(-sin(a), cos(a), 0)


func _centre(t: Dictionary, u: float) -> Vector3:
	var e := (_elbow(t, "l") + _elbow(t, "r")) * 0.5
	return e + _fdir(u) * (Mannequin.FORE + Mannequin.GRIP - 0.01)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var t := Mannequin.torso(p)
	var c := _centre(t, u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		var hand := c + Vector3(0, 0, sg * 0.045)
		var elbow := _elbow(t, s)
		p["hand_" + s] = hand
		p["elbow_pole_" + s] = elbow - (t["sh_" + s] + hand) * 0.5 + Vector3(0.05, 0, 0)
	return p


## Palms cup the top plate; the dumbbell runs along the forearms, below the hands.
func update(u: float, j: Dictionary) -> void:
	var f := _fdir(u)
	var c: Vector3 = (j.hand_l + j.hand_r) * 0.5
	db.transform = Transform3D(Look.frame(Vector3.BACK.cross(f), f), c - f * 0.1)
