## Entry point. Usage (from anim/): godot --path . [--write-movie ...] -- <exercise-id> [--info]
## --info prints "FRAMES=<n> SECONDS=<s> VIEW=<v>" and quits (run with --headless).
extends Node3D

var ex: Exercise
var rig: Mannequin
var frame := 0
var total := 0


func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	var id: String = args[0] if args.size() > 0 else "goblet-squat"
	var path := "res://exercises/%s.gd" % id
	if not ResourceLoader.exists(path):
		printerr("no exercise script: " + path)
		get_tree().quit(2)
		return
	ex = load(path).new()
	total = ex.frames()
	if "--info" in args:
		print("FRAMES=%d SECONDS=%.3f VIEW=%s KEYS=%s" % [total, (total - 1) / float(Exercise.FPS), ex.view, ",".join(_keys())])
		get_tree().quit()
		return
	if OS.has_environment("GK_CAM_AZ"):  # review stills only (e.g. a front close-up); clips use the brief's camera
		ex.cam.azimuth = float(OS.get_environment("GK_CAM_AZ"))
	var cam := Stage.build(self, ex.cam)
	ex.build(self)
	rig = Mannequin.new()
	add_child(rig)
	var m := muscles_for(id)
	rig.set_highlight(m.primary, m.secondary)
	Stage.fit(cam, ex.cam, _extent(ex.cam.get("max_y", INF), ex.cam.get("max_x", INF)))
	_pose(0)


## Every mesh corner over the whole rep (13 samples), clipped at max_y / max_x (to crop big machines).
func _extent(max_y: float, max_x: float) -> PackedVector3Array:
	var pts := PackedVector3Array()
	for i in 13:
		var u := i / 12.0
		rig.apply(ex.pose(u))
		ex.update(u, rig.joints)
		# the body: posed joints padded by the flesh around them (a skinned mesh's AABB is its rest pose)
		for k in rig.joints:
			var j = rig.joints[k]
			if j is Vector3:
				for d in [Vector3.ZERO, Vector3(0.12, 0, 0), Vector3(-0.12, 0, 0), Vector3(0, 0.14, 0), Vector3(0, -0.1, 0), Vector3(0, 0, 0.12), Vector3(0, 0, -0.12)]:
					pts.append(j + d)
		for n in find_children("*", "MeshInstance3D", true, false):
			var mi := n as MeshInstance3D
			if not mi.visible or mi.skin != null or _noframe(mi):
				continue
			var a := mi.get_aabb()
			for k in 8:
				var p := mi.global_transform * a.get_endpoint(k)
				p.y = minf(p.y, max_y)
				p.x = minf(p.x, max_x)
				pts.append(p)
	rig.warnings.clear()
	return pts


## primary/secondary muscle ids for an exercise, from plan/plan.json (contract/PLAN.md v2).
static func muscles_for(id: String) -> Dictionary:
	var path := ProjectSettings.globalize_path("res://").path_join("../plan/plan.json")
	var plan: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(path))
	for e in plan.exercises:
		if e.id == id:
			return {primary = e.get("primary", []), secondary = e.get("secondary", [])}
	return {primary = [], secondary = []}


## Props (or any ancestor) in group "noframe" are drawn but not used for framing (racks, towers, posts).
func _noframe(n: Node) -> bool:
	while n != null and n != self:
		if n.is_in_group("noframe"):
			return true
		n = n.get_parent()
	return false


## Review frames: start, middle of the first moving phase, end of it (+ half the following hold).
func _keys() -> PackedStringArray:
	var acc := 0.0
	for i in ex.phases.size():
		var ph: Array = ex.phases[i]
		if float(ph[1]) != float(ph[2]):
			var hold := float(ex.phases[i + 1][0]) * 0.5 if i + 1 < ex.phases.size() else 0.0
			return PackedStringArray(["0", str(int(round((acc + float(ph[0]) * 0.5) * Exercise.FPS))),
				str(int(round((acc + float(ph[0]) + hold) * Exercise.FPS)))])
		acc += float(ph[0])
	return PackedStringArray(["0", str(total / 3), str(2 * total / 3)])


func _process(_dt: float) -> void:
	if rig == null:
		return
	_pose(frame)
	frame += 1


func _pose(f: int) -> void:
	var t := f / float(Exercise.FPS)
	var u := ex.u_at(minf(t, ex.seconds()))
	rig.apply(ex.pose(u))
	ex.update(u, rig.joints)
	if rig.warnings.size() > 0:
		for w in rig.warnings:
			print("WARN frame %d: %s" % [f, w])
		rig.warnings.clear()
