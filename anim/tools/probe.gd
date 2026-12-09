## Print measured body constants and solved joints: godot --headless --path . -s tools/probe.gd -- <id> <u> [u ...]
extends SceneTree


func _init() -> void:
	var a := OS.get_cmdline_user_args()
	var ex: Exercise = load("res://exercises/%s.gd" % a[0]).new()
	var rig := Mannequin.new()
	print("THIGH %.3f SHIN %.3f ANKLE_H %.3f UPPER %.3f FORE %.3f GRIP %.3f HIP_W %.3f SH_W %.3f SEAT_DROP %.3f CHEST_D %.3f BACK_D %.3f BELLY_D %.3f" % [Mannequin.THIGH, Mannequin.SHIN, Mannequin.ANKLE_H, Mannequin.UPPER, Mannequin.FORE, Mannequin.GRIP, Mannequin.HIP_W, Mannequin.SH_W, Mannequin.SEAT_DROP, Mannequin.CHEST_D, Mannequin.BACK_D, Mannequin.BELLY_D])
	for i in range(1, a.size()):
		var u := float(a[i])
		rig.apply(ex.pose(u))
		print("u=%s" % u)
		for k in ["pel", "neck", "sh_r", "elbow_r", "hand_r", "hip_r", "knee_r", "ankle_r"]:
			print("  %-8s %s" % [k, str(rig.joints[k])])
		for w in rig.warnings:
			print("  WARN " + w)
		rig.warnings.clear()
	rig.free()
	quit()
