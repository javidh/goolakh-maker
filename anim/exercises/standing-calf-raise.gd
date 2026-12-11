## Standing calf raise: balls of both feet on a step edge, a hand on a rail for balance; rise as high as possible,
## pause at the top, lower the heels below the step for a full stretch. No bouncing, knees stay straight.
extends CalfRaise


func _init() -> void:
	view = "side"
	cam = {"azimuth": 12.0, "elev": 4.0, "fov": 28.0}
	# start at the bottom stretch (heels down), rise 1 s, pause 1 s at the top, lower 2 s, short pause at the stretch
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.8, 1.0, 1.0], [2.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	single = false
