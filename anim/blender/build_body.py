"""Build anim/body/body.glb: a MakeHuman (MPFB, CC0 assets) athletic adult male with a game-engine rig and the 18
muscle ids of contract/PLAN.md painted as vertex regions (D-009).

Run (repo root):  anim/blender/build.sh          (wraps the command below with the isolated Blender user dir)
  BLENDER_USER_RESOURCES=anim/vendor/blender-user blender --background --python anim/blender/build_body.py -- [--check]
--check also writes anim/out/tmp/body-regions-*.png (front, back, side, three-quarter) with each region coloured.

Encoding: colour attribute "muscle" (point domain, float, linear), R = id / 32, id = 1..18 in contract order, 0 = base
(head, neck front, hands, feet, knees, shins). glTF COLOR_0. Godot decodes round(COLOR.r * 32).
Blender axes: Z up, -Y front, +X the body's left. The body is scaled so the hip joints sit 0.95 m above the floor.
"""
import bpy
import bmesh
import importlib
import math
import os
import sys
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "anim", "body", "body.glb")
CHECK_DIR = os.path.join(ROOT, "anim", "out", "tmp")

MUSCLES = ["chest", "front-delts", "side-delts", "rear-delts", "biceps", "triceps", "forearms", "traps", "lats",
           "upper-back", "lower-back", "abs", "obliques", "glutes", "quads", "hamstrings", "adductors", "calves"]
ID = {m: i + 1 for i, m in enumerate(MUSCLES)}

# Athletic, muscular adult male; calm proportions. MPFB macro values are 0..1 (0.5 = average).
MACROS = {"gender": 1.0, "age": 0.5, "muscle": 0.95, "weight": 0.42, "height": 0.62, "proportions": 1.0,
          "cupsize": 0.5, "firmness": 0.5, "race": {"african": 1 / 3, "asian": 1 / 3, "caucasian": 1 / 3}}
HIP_HEIGHT = 0.95


def mpfb(pkg, key):
    for m in list(sys.modules):
        if m.endswith(pkg):
            return getattr(importlib.import_module(m), key)
    raise RuntimeError(f"MPFB not loaded ({pkg}); run with BLENDER_USER_RESOURCES=anim/vendor/blender-user")


def build():
    HumanService = mpfb("mpfb.services.humanservice", "HumanService")
    TargetService = mpfb("mpfb.services.targetservice", "TargetService")
    def make(scale):
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        b = HumanService.create_human(macro_detail_dict=MACROS, scale=scale)
        return b, HumanService.add_builtin_rig(b, "game_engine")
    # MPFB's own scale (not an object transform) so mesh and bones stay in step: hip joints at HIP_HEIGHT
    body, rig = make(0.1)
    hip = (rig.matrix_world @ rig.data.bones["thigh_l"].head_local).z
    body, rig = make(0.1 * HIP_HEIGHT / hip)
    BONES_ALL.update(b.name for b in rig.data.bones)
    TargetService.bake_targets(body)
    if body.data.shape_keys:
        body.shape_key_clear()
    for m in list(body.modifiers):
        if m.type == "MASK":
            body.modifiers.remove(m)
    _strip_helpers(body)
    return body, rig


def _strip_helpers(body):
    """Delete helper geometry (clothes/hair/teeth helpers, joint cubes) but keep the eyeballs, bound to the head."""
    vg = body.vertex_groups
    keep = {vg[n].index for n in ("helper-l-eye", "helper-r-eye") if n in vg}
    drop = {vg[n].index for n in ("HelperGeometry", "JointCubes") if n in vg}
    eyes = []
    bm = bmesh.new()
    bm.from_mesh(body.data)
    deform = bm.verts.layers.deform.active
    kill = []
    for v in bm.verts:
        g = v[deform]
        if any(i in g for i in keep):
            eyes.append(v.index)
        elif any(i in g for i in drop):
            kill.append(v)
    eye_set = set(eyes)
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    bm.to_mesh(body.data)
    bm.free()
    # eyes follow the head bone
    head = vg.get("head")
    names = [g.name for g in vg]
    for v in body.data.vertices:
        if any(vg[n].index in [g.group for g in v.groups] for n in ("helper-l-eye", "helper-r-eye") if n in vg):
            for g in list(v.groups):
                if names[g.group] in BONES_ALL:
                    vg[names[g.group]].remove([v.index])
            head.add([v.index], 1.0, "REPLACE")
    # drop non-bone vertex groups
    for g in list(vg):
        if g.name not in BONES_ALL:
            vg.remove(g)


BONES_ALL = set()


def bone_axis(rig, name):
    b = rig.data.bones[name]
    return rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local


def paint(body, rig):
    """One muscle id per vertex, from anatomical landmarks (bone positions) + surface direction (normal)."""
    B = {b.name: bone_axis(rig, b.name) for b in rig.data.bones}
    z = lambda n, end=0: B[n][end].z
    hip_z = z("thigh_l")
    pelvis_z = z("pelvis")
    sp2_z = z("spine_02")
    sp3_z = z("spine_03")
    sh = B["upperarm_l"][0]
    sh_z, sh_x = sh.z, sh.x
    clav_z = z("clavicle_l")
    hip_x = B["thigh_l"][0].x
    names = [g.name for g in body.vertex_groups]
    me = body.data
    ids = [0] * len(me.vertices)
    mw = body.matrix_world
    for v in me.vertices:
        if not v.groups:
            continue
        dom = names[max(v.groups, key=lambda g: g.weight).group]
        p, n = mw @ v.co, (mw.to_3x3() @ v.normal).normalized()
        s = 1.0 if p.x >= 0 else -1.0
        ax = abs(p.x)
        side = dom[-2:] if dom[-2:] in ("_l", "_r") else ""
        bone = dom[:-2] if side else dom
        nf = -n.y            # + facing front
        nb = n.y             # + facing back
        out = n.x * s        # + facing away from the midline
        r = 0
        # ---- legs
        if bone in ("thigh", "calf", "foot", "ball"):
            a, b = B[bone + side]
            t = _t(p, a, b)
            phi = _angle(p, a, b, s)
            if bone == "thigh":
                if p.z > hip_z - 0.10 and (phi > 138 or phi < -165):
                    r = ID["glutes"]                        # down to the gluteal fold
                elif -165 <= phi < -40 and t < 0.78:
                    r = ID["adductors"]
                elif -40 <= phi <= 70:
                    # quad bellies: below the hip crease, stopping ~3 cm above the kneecap
                    r = ID["quads"] if 0.17 < t < 0.8 else 0
                elif 70 < phi <= 138:
                    r = 0                                   # outer thigh (IT band) stays neutral
                else:
                    r = ID["hamstrings"] if 0.18 < t < 0.88 else 0
            elif bone == "calf":
                if t < 0.72 and (phi > 100 or phi < -110):
                    r = ID["calves"]
        # ---- arms
        elif bone in ("upperarm", "lowerarm", "clavicle"):
            if bone == "lowerarm":
                a, b = B["lowerarm" + side]
                r = ID["forearms"] if _t(p, a, b) < 0.9 else 0
            else:
                a, b = B["upperarm" + side]
                t = _t(p, a, b)
                phi = _angle(p, a, b, s)
                if bone == "clavicle":
                    if p.z > sh_z - 0.02 and nb > -0.2 and ax < sh_x * 0.95:
                        r = ID["traps"]
                    elif nf > 0.3 and ax < sh_x * 0.9:
                        r = ID["chest"]
                    elif ax >= sh_x * 0.85:
                        r = _delt(phi)
                    else:
                        r = ID["traps"]
                if bone == "clavicle":
                    pass
                else:
                    # deltoid: the shoulder cap, longest on the outside (insertion V), none on the armpit side
                    reach = 0.42 - 0.2 * min(abs(phi - 60.0), 120.0) / 120.0
                    if t < reach and -80 < phi < 200:
                        r = _delt(phi)
                    elif -55 < phi < 55 and 0.3 < t < 0.86:
                        r = ID["biceps"]
                    elif (phi > 115 or phi < -150) and 0.22 < t < 0.9:
                        r = ID["triceps"]
                    else:
                        r = 0
        # ---- head, hands, feet
        elif bone in ("head", "hand") or bone.startswith(("index", "middle", "ring", "pinky", "thumb")):
            r = 0
        elif bone == "neck_01":
            r = ID["traps"] if nb > 0.2 and p.z < z("neck_01") + 0.05 else 0
        # ---- torso (pelvis, spine)
        else:
            pec_low = sh_z - 0.175 + 0.05 * min(ax / sh_x, 1.0)  # lower pec border rises toward the armpit
            if p.z < hip_z + 0.065 and nb > 0.35 and ax < hip_x + 0.065:
                r = ID["glutes"]
            elif p.z < hip_z + 0.07:
                r = 0                                       # groin, hip front and the side of the hip
            elif p.z > sh_z - 0.05 and (nb > 0.05 or (n.z > 0.6 and nf < 0.2)) and ax < sh_x:
                r = ID["traps"]
            elif nf > 0.35 and p.z > pec_low and p.z < clav_z - 0.015 and ax < sh_x * 1.02:
                r = ID["chest"]
            elif nf > 0.45 and ax < 0.075 and p.z < pec_low:
                r = ID["abs"]
            elif nb > 0.35 and ax < 0.1 and sp3_z + 0.03 < p.z < sh_z - 0.03:
                r = ID["upper-back"]
            elif nb > 0.3 and ax < 0.065 and p.z <= sp3_z + 0.03:
                r = ID["lower-back"]
            elif nb > -0.25 and sp2_z - 0.05 < p.z < sh_z - 0.07 and ax > 0.06:
                r = ID["lats"]
            elif p.z < sp3_z + 0.06:
                r = ID["obliques"]
            elif nf > 0.0:
                r = ID["chest"] if p.z > pec_low else ID["obliques"]
            else:
                r = ID["lats"]
        ids[v.index] = r
    ids = _smooth(me, ids, 3)
    ids, nid, w = _soften(me, ids, SOFTEN)
    attr = me.color_attributes.get("muscle") or me.color_attributes.new("muscle", "FLOAT_COLOR", "POINT")
    for i, r in enumerate(ids):
        attr.data[i].color = (r / 32.0, nid[i] / 32.0, w[i], 1.0)
    me.color_attributes.active_color = attr
    counts = {m: ids.count(ID[m]) for m in MUSCLES}
    print("REGIONS", counts, "base", ids.count(0))
    return ids


SOFTEN = 8  # Laplacian rounds on the region memberships: borders become smooth curves through the triangles


def _soften(me, ids, rounds):
    """Smooth one-hot region memberships over the mesh; per vertex keep the top two regions and the second's share.
    The shader draws the border where the share crosses 0.5: a smooth curve, not the mesh's edge staircase."""
    import numpy as np
    n = len(ids)
    m = np.zeros((n, len(MUSCLES) + 1), dtype=np.float32)
    m[np.arange(n), ids] = 1.0
    ei = np.zeros(len(me.edges) * 2, dtype=np.int64)
    me.edges.foreach_get("vertices", ei)
    ei = ei.reshape(-1, 2)
    deg = np.bincount(ei.ravel(), minlength=n).astype(np.float32)[:, None]
    for _ in range(rounds):
        acc = np.zeros_like(m)
        np.add.at(acc, ei[:, 0], m[ei[:, 1]])
        np.add.at(acc, ei[:, 1], m[ei[:, 0]])
        m = 0.5 * m + 0.5 * acc / np.maximum(deg, 1.0)
    order = np.argsort(-m, axis=1)
    a, b = order[:, 0], order[:, 1]
    ma, mb = m[np.arange(n), a], m[np.arange(n), b]
    w = np.where(ma + mb > 0, mb / np.maximum(ma + mb, 1e-6), 0.0)
    return a.tolist(), b.tolist(), w.tolist()


def _feather(me, ids, width):
    """For each vertex: the nearest other region along the surface and a blend weight toward it, 0.5 at the border
    falling to 0 at width/2 inside. Shader: colour = mix(colour(id), colour(neighbour), weight)."""
    import heapq
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        d = (me.vertices[a].co - me.vertices[b].co).length
        nb[a].append((b, d))
        nb[b].append((a, d))
    dist = [math.inf] * len(ids)
    other = list(ids)
    heap = []
    for i, ns in enumerate(nb):
        for j, d in ns:
            if ids[j] != ids[i] and d * 0.5 < dist[i]:
                dist[i] = d * 0.5          # the border runs through the middle of the edge
                other[i] = ids[j]
        if dist[i] < math.inf:
            heapq.heappush(heap, (dist[i], i))
    half = width * 0.5
    while heap:
        d, i = heapq.heappop(heap)
        if d > dist[i] or d > half:
            continue
        for j, l in nb[i]:
            nd = d + l
            if nd < dist[j] and ids[j] == ids[i]:
                dist[j] = nd
                other[j] = other[i]
                heapq.heappush(heap, (nd, j))
    w = [0.5 * max(0.0, 1.0 - dist[i] / half) if dist[i] < math.inf else 0.0 for i in range(len(ids))]
    return other, w


def _smooth(me, ids, rounds):
    """Majority vote over each vertex's neighbours: clean region borders instead of normal-noise staircases."""
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        nb[a].append(b)
        nb[b].append(a)
    for _ in range(rounds):
        new = list(ids)
        for i, ns in enumerate(nb):
            if not ns:
                continue
            votes = {}
            for j in ns + [i]:
                votes[ids[j]] = votes.get(ids[j], 0) + (2 if j == i else 1)
            new[i] = max(votes, key=votes.get)
        ids = new
    return ids


def _delt(phi):
    if -95 < phi < 25:
        return ID["front-delts"]
    if 25 <= phi < 100:
        return ID["side-delts"]
    return ID["rear-delts"]


def _t(p, a, b):
    d = b - a
    return max(0.0, min(1.0, (p - a).dot(d) / d.length_squared))


def _angle(p, a, b, s):
    """Angle (deg) of p around bone a->b: 0 = the body's front (-Y), +90 = away from the midline, ±180 = back."""
    d = (b - a).normalized()
    rv = (p - a) - d * (p - a).dot(d)
    outv = Vector((s, 0, 0))
    outv = (outv - d * outv.dot(d)).normalized()       # lateral side of the limb (top of an abducted arm)
    front = Vector((0, -1, 0))
    front = (front - d * front.dot(d) - outv * front.dot(outv)).normalized()
    return math.degrees(math.atan2(rv.dot(outv), rv.dot(front)))


PALETTE = [(0.25, 0.25, 0.27)] + [tuple(c) for c in [
    (0.9, 0.2, 0.2), (0.95, 0.6, 0.1), (0.95, 0.9, 0.2), (0.6, 0.35, 0.1), (0.2, 0.7, 0.3), (0.1, 0.5, 0.2),
    (0.5, 0.8, 0.9), (0.6, 0.3, 0.8), (0.2, 0.4, 0.95), (0.9, 0.4, 0.7), (0.4, 0.2, 0.5), (0.95, 0.95, 0.95),
    (0.7, 0.7, 0.2), (0.95, 0.45, 0.35), (0.2, 0.85, 0.8), (0.3, 0.3, 0.9), (0.85, 0.55, 0.95), (0.55, 0.9, 0.4)]]


def check_renders(body, ids):
    me = body.data
    dbg = me.color_attributes.new("debug", "FLOAT_COLOR", "POINT")
    for i, r in enumerate(ids):
        c = PALETTE[r]
        dbg.data[i].color = (c[0], c[1], c[2], 1.0)
    me.color_attributes.active_color = dbg
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "VERTEX"
    sc.render.resolution_x = sc.render.resolution_y = 700
    sc.render.film_transparent = False
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 2.0
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam
    os.makedirs(CHECK_DIR, exist_ok=True)
    for name, az in (("front", 0), ("back", 180), ("side", 90), ("threequarter", 35)):
        a = math.radians(az)
        cam.location = (4 * math.sin(a), -4 * math.cos(a), 1.0)
        cam.rotation_euler = (math.radians(90), 0, a)
        sc.render.filepath = os.path.join(CHECK_DIR, f"body-regions-{name}.png")
        bpy.ops.render.render(write_still=True)
    me.color_attributes.remove(dbg)
    me.color_attributes.active_color = me.color_attributes["muscle"]
    bpy.data.objects.remove(cam)


def export(body, rig):
    body.data.materials.clear()
    tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
    print("TRIS", tris, "VERTS", len(body.data.vertices))
    assert tris <= 30000, f"too many triangles: {tris}"
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                              export_skins=True, export_animations=False, export_morph=False,
                              export_materials="NONE", export_vertex_color="ACTIVE",
                              export_all_vertex_colors=False, export_normals=True, export_texcoords=False)
    print("WROTE", OUT, os.path.getsize(OUT))


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    body, rig = build()
    ids = paint(body, rig)
    if "--check" in args:
        check_renders(body, ids)
    export(body, rig)
