## Single-leg calf raise, one side shown (left foot works): ball of the left foot on a step edge, right foot hooked
## behind the left ankle, a hand on the rail for balance only; rise high, pause, lower the heel below the step.
extends CalfRaise


func _init() -> void:
	view = "side"
	cam = {"azimuth": 12.0, "elev": 4.0, "fov": 28.0}
	phases = [[0.3, 0.0, 0.0], [1.0, 0.0, 1.0], [0.8, 1.0, 1.0], [2.0, 1.0, 0.0], [0.3, 0.0, 0.0]]
	single = true
