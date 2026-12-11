## Pallof press, one side shown (cable on the left): standing side-on to a cable at chest height, feet shoulder-width,
## knees soft, both hands on the handle at the sternum, a step out so the cable is tight; press the arms straight out
## in front, hold, bring the hands back to the chest. The body never turns toward the cable: hips and shoulders stay
## square, ribs down.
extends Exercise

const TOWER_Z := -1.25

var tower: Node3D
var handle: Node3D
var pulley := Vector3.ZERO
var chest := Vector3.ZERO
var out := Vector3.ZERO


func _init() -> void:
	Mannequin._measure()
	view = "three-quarter"
	cam = {"azimuth": 58.0, "elev": 12.0, "fov": 28.0}   # front, toward the right: the cable from the side, arms straight ahead
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [1.0, 1.0, 1.0], [1.6, 1.0, 0.0], [0.3, 0.0, 0.0]]
	var t := Mannequin.torso(_keys())
	var sh: Vector3 = (t.sh_l + t.sh_r) * 0.5
	chest = Vector3(t.pos.spine_03.x + Mannequin.CHEST_D + 0.07, sh.y - 0.17, 0)
	var R := Mannequin.UPPER + Mannequin.FORE + Mannequin.GRIP - 0.03
	out = Vector3(sh.x + sqrt(R * R - pow(chest.y - sh.y, 2) - pow(Mannequin.SH_W - 0.045, 2)), chest.y, 0)
	pulley = Vector3(0.2, chest.y, TOWER_Z + 0.12)


func build(root: Node3D) -> void:
	tower = Props.cable_tower(0.0, pulley, TOWER_Z)
	root.add_child(tower)
	handle = PropsBands.handle(root)


func _keys() -> Dictionary:
	var p := {"pelvis": Vector3(0, 0.915, 0), "pelvis_pitch": r(4.0), "lumbar_pitch": r(2.0), "thorax_pitch": r(0.0), "head_pitch": r(0.0)}
	feet(p, 0.03, 0.17, 10.0, 0.2)
	return p


func _c(u: float) -> Vector3:
	return chest.lerp(out, u)


func pose(u: float) -> Dictionary:
	var p := _keys()
	var c := _c(u)
	for s in ["l", "r"]:
		var sg := -1.0 if s == "l" else 1.0
		p["hand_" + s] = c + Vector3(0, 0, sg * 0.045)
		p["elbow_pole_" + s] = Vector3(-0.3, -1.0, sg * 0.6)
	return p


func update(u: float, _j: Dictionary) -> void:
	var c := _c(u)
	handle.transform = Transform3D(Look.frame(Vector3.RIGHT, Vector3.UP), c + Vector3(0, -0.005, 0))  # vertical grip, both hands
	var clip := c + (pulley - c).normalized() * 0.06
	Props.cable_to(tower, pulley, clip, (c.distance_to(pulley) - chest.distance_to(pulley)) * 0.5 + 0.06)
