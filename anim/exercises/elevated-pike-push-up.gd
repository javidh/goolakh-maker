## Feet-up pike push-up: feet on a bench, hands walked in so the hips are over the shoulders (trunk near vertical,
## upside down); lower the head toward the floor just in front of the hands, push back up. Slow, elbows ~45°.
extends Pike

const BENCH := 0.43


func _init() -> void:
	view = "side"
	cam = {"azimuth": 20.0, "elev": 8.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [2.0, 0.0, 1.0], [0.2, 1.0, 1.0], [1.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	ankle = Vector3(-1.0, BENCH + 0.11, 0)
	beta0 = 166.0
	beta1 = 176.0
	arm_back = 0.04
	setup(40.0)


func build(root: Node3D) -> void:
	var m := Props.mat(ankle.x + 0.3, 0.4)
	m.add_to_group("noframe")
	root.add_child(m)
	root.add_child(Props.flat_bench(ankle.x - 0.75, ankle.x + 0.1, BENCH))
