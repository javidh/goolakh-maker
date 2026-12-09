## Lights, seamless backdrop, environment and camera. Knows nothing about exercises beyond the camera dict.
class_name Stage
extends RefCounted

## Floor that renders exactly the background colour and only darkens where the key light's shadow falls:
## no horizon line, the body still stands on something.
const CATCHER := """
shader_type spatial;
render_mode ambient_light_disabled, specular_disabled, diffuse_lambert;
uniform vec3 bg : source_color;
uniform float strength = 0.55;
void fragment() { ALBEDO = vec3(1.0); EMISSION = bg; }
void light() { DIFFUSE_LIGHT -= bg * (1.0 - ATTENUATION) * strength; }
"""


## cam: {azimuth: deg (0 = body's right side, + toward the front), elev: deg, fov: deg, [margin]: fraction}
## The camera direction is fixed; target and distance are fitted later by fit().
static func build(root: Node3D, cam: Dictionary) -> Camera3D:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Look.BG
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("9aa4b3")
	env.ambient_light_energy = 0.6
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.ssao_enabled = true
	env.ssao_radius = 0.5
	env.ssao_intensity = 1.2
	env.glow_enabled = true            # bloom on the primary muscles (emissive)
	env.glow_intensity = 0.55
	for lv in 7:                       # tight bloom only: no orange spill onto neighbouring surfaces
		env.set_glow_level(lv, 1.0 if lv <= 1 else 0.0)
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.05  # only the primary glow blooms, not steel highlights
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	var we := WorldEnvironment.new()
	we.environment = env
	root.add_child(we)

	var az := float(cam.azimuth)
	_light(root, Vector3(-55, az + 35.0, 0), 1.5, Color("fff4e6"), true)    # key, casts the floor shadow
	_light(root, Vector3(-15, az - 70.0, 0), 0.45, Color("c9d6ff"), false)  # fill
	_light(root, Vector3(-20, az + 180.0, 0), 1.3, Color("ffffff"), false)  # rim: silhouette on the dark bg

	var sm := ShaderMaterial.new()
	var sh := Shader.new()
	sh.code = CATCHER
	sm.shader = sh
	sm.set_shader_parameter("bg", Look.BG)
	var floor_mesh := PlaneMesh.new()
	floor_mesh.size = Vector2(400, 400)
	var fl := MeshInstance3D.new()
	fl.mesh = floor_mesh
	fl.material_override = sm
	fl.add_to_group("noframe")
	root.add_child(fl)

	var c := Camera3D.new()
	c.fov = cam.get("fov", 28.0)
	root.add_child(c)
	c.current = true
	return c


## Place the camera on its fixed direction so every point fits with a margin (fraction of the half-frame).
## `pts`: world points the clip must show over the whole rep (body and props).
static func fit(c: Camera3D, cam: Dictionary, pts: PackedVector3Array) -> void:
	var az := deg_to_rad(float(cam.azimuth))
	var el := deg_to_rad(float(cam.elev))
	var back := Vector3(sin(az) * cos(el), sin(el), cos(az) * cos(el))  # camera -> its +Z
	var b := Basis.looking_at(-back, Vector3.UP)
	var t := tan(deg_to_rad(c.fov) * 0.5) * (1.0 - float(cam.get("margin", 0.08)))
	# camera-space coordinates relative to the origin; centre on the x/y extents, then find the distance
	var lo := Vector3(INF, INF, INF)
	var hi := -lo
	for p in pts:
		var q := b.inverse() * p
		lo = lo.min(q)
		hi = hi.max(q)
	var centre := b * Vector3((lo.x + hi.x) * 0.5, (lo.y + hi.y) * 0.5, 0.0)
	var d := 0.0
	for p in pts:
		var q := b.inverse() * (p - centre)  # q.z: + toward the camera
		d = maxf(d, q.z + maxf(absf(q.x), absf(q.y)) / t)
	c.transform = Transform3D(b, centre + back * d)


static func _light(root: Node3D, rot_deg: Vector3, energy: float, col: Color, shadow: bool) -> void:
	var l := DirectionalLight3D.new()
	l.rotation_degrees = rot_deg
	l.light_energy = energy
	l.light_color = col
	l.shadow_enabled = shadow
	if shadow:
		l.shadow_blur = 2.5
		l.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
		l.directional_shadow_max_distance = 10.0
		l.shadow_bias = 0.06
		l.shadow_normal_bias = 2.0
	root.add_child(l)
