## Pike push-up: from a push-up, walk the feet in so the hips are high and the body is an upside-down V; bend the
## elbows (about 45° from the body) to lower the head to the floor just in front of the hands; push back up.
extends Pike


func _init() -> void:
	view = "side"
	cam = {"azimuth": 20.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	ankle = Vector3(-1.0, MAT + 0.11, 0)
	beta0 = 130.0
	beta1 = 158.0
	setup(52.0)


func build(root: Node3D) -> void:
	var m := Props.mat(ankle.x - 0.25, 0.45)
	m.add_to_group("noframe")
	root.add_child(m)
