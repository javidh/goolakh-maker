## The body: anim/body/body.glb (MakeHuman/MPFB, CC0; built by anim/blender/build_body.py, D-009), its game-engine
## skeleton driven from a pose Dictionary each frame. World axes: +X = facing, +Y = up, +Z = body's right; metres.
## Torso by joint angles (forward kinematics on the real bone chain), limbs by two-bone IK to hand/foot targets, so
## feet stay planted and hands stay on the equipment. Muscles glow by painted region (shader below, ui/tokens.md).
## Segment lengths and body depths are measured from the model, so exercises written against these names fit it.
class_name Mannequin
extends Node3D

# ---- measured from body.glb on first use (see _measure); read by exercises
static var THIGH: float
static var SHIN: float
static var ANKLE_H: float     # ankle joint above the sole
static var UPPER: float
static var FORE: float
static var GRIP: float        # wrist to the centre of a closed fist
static var HIP_W: float
static var SH_W: float
static var SEAT_DROP: float   # pelvis centre above a seat it sits on
static var CHEST_D: float     # spine line to the front of the chest (at nipple height)
static var BACK_D: float      # spine line to the back surface (shoulder-blade height)
static var BELLY_D: float     # spine line to the front of the belly (navel height)
static var _R := {}           # rest data (world space), filled by _measure()

const MUSCLES := ["chest", "front-delts", "side-delts", "rear-delts", "biceps", "triceps", "forearms", "traps",
	"lats", "upper-back", "lower-back", "abs", "obliques", "glutes", "quads", "hamstrings", "adductors", "calves"]
const W := Basis(Vector3(0, 0, -1), Vector3(0, 1, 0), Vector3(1, 0, 0))  # skeleton (+Z front, +X left) -> world

const SHADER := """
shader_type spatial;
render_mode specular_disabled;
uniform int prim_mask;          // bit i set: muscle id i (1..18) is primary
uniform int sec_mask;
uniform vec3 base_col : source_color;
uniform vec3 neutral_col : source_color;
uniform vec3 prim_col : source_color;
uniform vec3 sec_col : source_color;
uniform float prim_glow = 0.3;  // mild emissive on top of lit shading, so the muscle's form still reads
varying float muscle;   // 0 = base (head, hands, joints), 1 = a muscle region
varying float prim;
varying float sec;
float bit(int mask, int id) { return id > 0 && ((mask >> id) & 1) == 1 ? 1.0 : 0.0; }
void vertex() {
	// COLOR: r = region id / 32, g = nearest other region / 32, b = blend toward it (0.5 at the border).
	// Interpolated per-vertex amounts are cut by smoothstep per pixel, so borders are smooth curves, not stair steps.
	int a = int(round(COLOR.r * 32.0));
	int b = int(round(COLOR.g * 32.0));
	float w = COLOR.b;
	muscle = mix(a > 0 ? 1.0 : 0.0, b > 0 ? 1.0 : 0.0, w);
	prim = mix(bit(prim_mask, a), bit(prim_mask, b), w);
	sec = mix(bit(sec_mask, a), bit(sec_mask, b), w);
}
void fragment() {
	float m = smoothstep(0.3, 0.7, muscle);
	float p = smoothstep(0.3, 0.7, prim);
	float s = smoothstep(0.3, 0.7, sec);
	vec3 c = mix(base_col, neutral_col, m);
	c = mix(c, sec_col, s);
	c = mix(c, prim_col, p);
	ALBEDO = c;
	EMISSION = prim_col * p * prim_glow;
	ROUGHNESS = 0.75;
}
"""

var warnings: PackedStringArray = []
var joints := {}          # last solved world positions/frames, for props and checks
var _sk: Skeleton3D
var _mat: ShaderMaterial
var _gl := {}             # bone name -> posed global (world) transform, this frame


func _init() -> void:
	_measure()
	var scene: Node3D = load("res://body/body.glb").instantiate()
	scene.transform = Transform3D(W, Vector3.ZERO)
	add_child(scene)
	_sk = scene.find_children("*", "Skeleton3D", true, false)[0]
	var mi: MeshInstance3D = scene.find_children("*", "MeshInstance3D", true, false)[0]
	_mat = ShaderMaterial.new()
	_mat.shader = Shader.new()
	_mat.shader.code = SHADER
	_mat.set_shader_parameter("base_col", Look.BASE)
	_mat.set_shader_parameter("neutral_col", Look.MUSCLE)
	_mat.set_shader_parameter("prim_col", Look.hl_primary())
	_mat.set_shader_parameter("sec_col", Look.hl_secondary())
	mi.material_override = _mat


## Primary muscles: lit --muscle-primary with a mild glow; secondary: lit --muscle-secondary; edges feathered.
func set_highlight(primary: Array, secondary: Array) -> void:
	var pm := 0
	var sm := 0
	for id in primary:
		assert(id in MUSCLES, "unknown muscle id " + str(id))
		pm |= 1 << (MUSCLES.find(id) + 1)
	for id in secondary:
		assert(id in MUSCLES, "unknown muscle id " + str(id))
		sm |= 1 << (MUSCLES.find(id) + 1)
	_mat.set_shader_parameter("prim_mask", pm)
	_mat.set_shader_parameter("sec_mask", sm)


# ------------------------------------------------------------------ rest data
static func _measure() -> void:
	if not _R.is_empty():
		return
	var scene: Node3D = load("res://body/body.glb").instantiate()
	var sk: Skeleton3D = scene.find_children("*", "Skeleton3D", true, false)[0]
	var mi: MeshInstance3D = scene.find_children("*", "MeshInstance3D", true, false)[0]
	var gl := {}
	var parent := {}
	var order: Array = []
	for i in sk.get_bone_count():
		var n := sk.get_bone_name(i)
		var g := sk.get_bone_global_rest(i)
		gl[n] = Transform3D(W * g.basis, W * g.origin)
		var pi := sk.get_bone_parent(i)
		parent[n] = sk.get_bone_name(pi) if pi >= 0 else ""
		order.append(n)
	_R.gl = gl
	_R.parent = parent
	_R.order = order
	var h := func(n: String) -> Vector3: return gl[n].origin
	THIGH = h.call("thigh_l").distance_to(h.call("calf_l"))
	SHIN = h.call("calf_l").distance_to(h.call("foot_l"))
	ANKLE_H = h.call("foot_l").y
	UPPER = h.call("upperarm_l").distance_to(h.call("lowerarm_l"))
	FORE = h.call("lowerarm_l").distance_to(h.call("hand_l"))
	GRIP = h.call("hand_l").distance_to(h.call("middle_01_l")) * 0.8
	HIP_W = absf(h.call("thigh_l").z)
	SH_W = absf(h.call("upperarm_l").z)
	_R.hipc = (h.call("thigh_l") + h.call("thigh_r")) * 0.5
	# body depths from the mesh (rest pose, world axes), near the mid-line
	var verts: PackedVector3Array = mi.mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]
	var sp := func(y: float) -> float:  # spine line x at height y (between spine bones)
		return lerpf(h.call("spine_02").x, h.call("neck_01").x, clampf((y - h.call("spine_02").y) / (h.call("neck_01").y - h.call("spine_02").y), 0.0, 1.0))
	var depth := func(y: float, front: bool) -> float:
		var best := 0.0
		for v in verts:
			var p := W * v
			if absf(p.y - y) < 0.02 and absf(p.z) < 0.09:
				var d: float = (p.x - sp.call(y)) * (1.0 if front else -1.0)
				best = maxf(best, d)
		return best
	var sh_y: float = h.call("upperarm_l").y
	CHEST_D = depth.call(sh_y - 0.17, true)
	BACK_D = depth.call(sh_y - 0.12, false)
	BELLY_D = depth.call(h.call("spine_01").y + 0.02, true)
	SEAT_DROP = 0.09  # hip joints above the seat when sitting on the sit bones (a standing mesh can't show it)
	scene.free()


# ------------------------------------------------------------------ torso FK
## Torso landmarks from the angle keys. Pitches are radians from vertical, + = leaning forward.
## keys: pelvis (Vector3, centre between the hip joints), pelvis_pitch, lumbar_pitch, thorax_pitch, head_pitch,
##       scap_fwd / scap_up (m: shoulder blades forward = protracted, up = shrugged),
##       [root] (Basis applied to the whole trunk about the pelvis before the pitches; default identity)
static func torso(p: Dictionary) -> Dictionary:
	_measure()
	var gl: Dictionary = _R.gl
	var o := func(n: String) -> Vector3: return gl[n].origin
	var pp: float = p.get("pelvis_pitch", 0.0)
	var lp: float = p.get("lumbar_pitch", pp)
	var tp: float = p.get("thorax_pitch", lp)
	var hp: float = p.get("head_pitch", tp)
	var R: Basis = p.get("root", Basis.IDENTITY)  # whole-body orientation about the pelvis (e.g. lying on one side)
	var t := {}
	t.pel = p.pelvis
	t.bpel = R * Basis(Vector3.BACK, -pp)
	t.blum = R * Basis(Vector3.BACK, -lp)
	t.bth = R * Basis(Vector3.BACK, -tp)
	t.bhead = R * Basis(Vector3.BACK, -hp)
	t.bmid = R * Basis(Vector3.BACK, -(lp + tp) * 0.5)
	t.bneck = R * Basis(Vector3.BACK, -(tp + hp) * 0.5)
	t.rot = {pelvis = t.bpel, spine_01 = t.blum, spine_02 = t.bmid, spine_03 = t.bth, neck_01 = t.bneck,
		head = t.bhead, clavicle_l = t.bth, clavicle_r = t.bth}
	var pos := {}
	pos.pelvis = t.pel + t.bpel * (o.call("pelvis") - _R.hipc)
	pos.spine_01 = pos.pelvis + t.bpel * (o.call("spine_01") - o.call("pelvis"))
	pos.spine_02 = pos.spine_01 + t.blum * (o.call("spine_02") - o.call("spine_01"))
	pos.spine_03 = pos.spine_02 + t.bmid * (o.call("spine_03") - o.call("spine_02"))
	pos.neck_01 = pos.spine_03 + t.bth * (o.call("neck_01") - o.call("spine_03"))
	pos.head = pos.neck_01 + t.bneck * (o.call("head") - o.call("neck_01"))
	var scap: Vector3 = t.bth.x * p.get("scap_fwd", 0.0) + t.bth.y * p.get("scap_up", 0.0)
	for s in ["l", "r"]:
		pos["clavicle_" + s] = pos.spine_03 + t.bth * (o.call("clavicle_" + s) - o.call("spine_03")) + scap
		pos["upperarm_" + s] = pos["clavicle_" + s] + t.bth * (o.call("upperarm_" + s) - o.call("clavicle_" + s))
		pos["thigh_" + s] = t.pel + t.bpel * (o.call("thigh_" + s) - _R.hipc)
		t["sh_" + s] = pos["upperarm_" + s]
		t["hip_" + s] = pos["thigh_" + s]
	t.pos = pos
	t.mid = pos.spine_02
	t.neck = pos.neck_01
	t.neck_top = pos.head
	return t


## Two-bone IK: middle joint for root->target with bone lengths a, b, bent toward `pole`.
static func ik(root: Vector3, target: Vector3, a: float, b: float, pole: Vector3) -> Vector3:
	var d := target - root
	var dist := clampf(d.length(), absf(a - b) + 0.001, a + b - 0.0005)
	var dir := d.normalized()
	var ca := clampf((a * a + dist * dist - b * b) / (2.0 * a * dist), -1.0, 1.0)
	var pp := pole - dir * pole.dot(dir)
	if pp.length() < 0.0001:
		pp = Look.perp(dir)
	pp = pp.normalized()
	return root + dir * (ca * a) + pp * (sqrt(1.0 - ca * ca) * a)


## Rotation taking a bone's rest (direction, reference) to its posed (direction, reference).
static func _aim(r_dir: Vector3, r_ref: Vector3, dir: Vector3, ref: Vector3) -> Basis:
	return Look.frame(dir, ref) * Look.frame(r_dir, r_ref).inverse()


static func _perp_to(v: Vector3, axis: Vector3, fallback: Vector3) -> Vector3:
	var a := axis.normalized()
	var q := v - a * v.dot(a)
	return q if q.length() > 0.02 * v.length() + 0.0001 else fallback - a * fallback.dot(a)


# ------------------------------------------------------------------ pose
## Pose keys (besides torso()): for s in l/r:
##   hand_s (fist centre), elbow_pole_s, [hand_dir_s];  ankle_s, foot_fwd_s (toe direction),
##   [foot_up_s] (sole normal, default up), knee_pole_s, [grip_s] (0 = open flat hand .. 1 = closed grip, default 1),
##   [finger_dir_s, palm_s] (bend the wrist: fingers along finger_dir_s, palm facing palm_s; default: hand follows forearm).
func apply(p: Dictionary) -> void:
	var t := torso(p)
	var gl: Dictionary = _R.gl
	var o := func(n: String) -> Vector3: return gl[n].origin
	joints = t.duplicate()
	_gl.clear()
	var rot := {}   # bone -> world rotation applied to its rest global basis
	var org := {}   # bone -> world head position (driven bones only)
	for k in t.rot:
		rot[k] = t.rot[k]
	for k in t.pos:
		org[k] = t.pos[k]
	for s in ["l", "r"]:
		# legs
		var hip: Vector3 = t["hip_" + s]
		var ankle: Vector3 = p["ankle_" + s]
		if hip.distance_to(ankle) > THIGH + SHIN + 0.002:
			warnings.append("leg_%s short by %.3f" % [s, hip.distance_to(ankle) - THIGH - SHIN])
		var pole: Vector3 = p["knee_pole_" + s]
		var knee := ik(hip, ankle, THIGH, SHIN, pole)
		var r_th: Vector3 = o.call("calf_" + s) - o.call("thigh_" + s)
		var r_sh: Vector3 = o.call("foot_" + s) - o.call("calf_" + s)
		rot["thigh_" + s] = _aim(r_th, Vector3.RIGHT, knee - hip, pole)
		rot["calf_" + s] = _aim(r_sh, Vector3.RIGHT, ankle - knee, pole)
		org["thigh_" + s] = hip
		org["calf_" + s] = knee
		var ff: Vector3 = p["foot_fwd_" + s]
		var fu: Vector3 = p.get("foot_up_" + s, Vector3.UP)
		var r_ff: Vector3 = o.call("ball_" + s) - o.call("foot_" + s)
		r_ff.y = 0.0
		rot["foot_" + s] = Look.frame(ff, fu) * Look.frame(r_ff, Vector3.UP).inverse()
		rot["ball_" + s] = rot["foot_" + s]
		org["foot_" + s] = ankle
		# arms
		var sh: Vector3 = t["sh_" + s]
		var hand: Vector3 = p["hand_" + s]
		if sh.distance_to(hand) > UPPER + FORE + GRIP + 0.002:
			warnings.append("arm_%s short by %.3f" % [s, sh.distance_to(hand) - UPPER - FORE - GRIP])
		var epole: Vector3 = p["elbow_pole_" + s]
		var elbow := ik(sh, hand, UPPER, FORE + GRIP, epole)
		var fdir := (hand - elbow).normalized()
		var wrist := elbow + fdir * FORE
		var r_ua: Vector3 = o.call("lowerarm_" + s) - o.call("upperarm_" + s)
		var r_fa: Vector3 = o.call("hand_" + s) - o.call("lowerarm_" + s)
		# twist reference: where the forearm folds to (rest and posed); a straight arm falls back to the pole
		var r_fold := _perp_to(r_fa, r_ua, Vector3.RIGHT)
		var fold := _perp_to(wrist - elbow, elbow - sh, -epole)
		rot["upperarm_" + s] = _aim(r_ua, r_fold, elbow - sh, fold)
		rot["lowerarm_" + s] = _aim(r_fa, -r_ua, wrist - elbow, -(elbow - sh))
		rot["hand_" + s] = rot["lowerarm_" + s]
		if p.has("finger_dir_" + s):  # wrist bent: fingers along finger_dir_s, palm facing palm_s (e.g. flat on a pad)
			var r_fd: Vector3 = o.call("middle_01_" + s) - o.call("hand_" + s)
			rot["hand_" + s] = _aim(r_fd, _palm_rest(s), p["finger_dir_" + s], p.get("palm_" + s, Vector3.DOWN))
		org["upperarm_" + s] = sh
		org["lowerarm_" + s] = elbow
		org["hand_" + s] = wrist
		joints["knee_" + s] = knee
		joints["elbow_" + s] = elbow
		joints["wrist_" + s] = wrist
		joints["hand_" + s] = hand
		joints["ankle_" + s] = ankle
	# globals in bone order (parents first); undriven bones follow their parent; fingers curl into a grip
	var inv := Transform3D(W, Vector3.ZERO).affine_inverse()
	for n in _R.order:
		var rest: Transform3D = gl[n]
		var par: String = _R.parent[n]
		var g: Transform3D
		if rot.has(n):
			var origin: Vector3
			if org.has(n):
				origin = org[n]
			else:
				var pg: Transform3D = _gl[par]
				origin = pg * (gl[par].affine_inverse() * rest.origin)
			g = Transform3D(rot[n] * rest.basis, origin)
		elif par != "":
			g = _gl[par] * (gl[par].affine_inverse() * rest)
			g = _curl(n, g, float(p.get("grip_" + n.right(1), 1.0)))
		else:
			g = rest
		_gl[n] = g
	for n in _R.order:
		var i := _sk.find_bone(n)
		var par: String = _R.parent[n]
		var local: Transform3D = (inv * _gl[n]) if par == "" else (_gl[par].affine_inverse() * _gl[n])
		_sk.set_bone_pose_position(i, local.origin)
		_sk.set_bone_pose_rotation(i, local.basis.get_rotation_quaternion())


## Rest palm normal (the side the fingers close toward), world space.
static func _palm_rest(s: String) -> Vector3:
	var gl: Dictionary = _R.gl
	var rh: Vector3 = gl["hand_" + s].origin
	var across: Vector3 = gl["index_01_" + s].origin - gl["pinky_01_" + s].origin
	var along: Vector3 = gl["middle_01_" + s].origin - rh
	var nrm := across.cross(along).normalized()
	if (gl["thumb_01_" + s].origin - rh).dot(nrm) < 0.0:
		nrm = -nrm
	return nrm


## Close the fingers around a handle: each finger bone bends toward the palm.
func _curl(n: String, g: Transform3D, amount := 1.0) -> Transform3D:
	var s := n.right(1)
	var finger := n.get_slice("_", 0)
	if finger not in ["index", "middle", "ring", "pinky", "thumb"]:
		return g
	var hand: Transform3D = _gl["hand_" + s]
	var gl: Dictionary = _R.gl
	# palm normal in the hand's rest frame, carried by the posed hand
	var rh: Transform3D = gl["hand_" + s]
	var across: Vector3 = gl["index_01_" + s].origin - gl["pinky_01_" + s].origin
	var along: Vector3 = gl["middle_01_" + s].origin - rh.origin
	var nrm := across.cross(along).normalized()
	if (gl["thumb_01_" + s].origin - rh.origin).dot(nrm) < 0.0:
		nrm = -nrm
	var to_posed: Basis = hand.basis * rh.basis.inverse()
	nrm = to_posed * nrm
	var bone_dir := g.basis.y.normalized()  # glTF bones point along +Y
	var axis := bone_dir.cross(nrm).normalized()
	var deg: float = 28.0 if finger == "thumb" else {"01": 55.0, "02": 75.0, "03": 55.0}[n.get_slice("_", 1)]
	return Transform3D(Basis(axis, deg_to_rad(deg * amount)) * g.basis, g.origin)
