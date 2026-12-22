"""
Gets the house ready for the web, in two passes with a rough bake between them.

  blender -b model/out/house.blend --python model/unwrap.py -- sort    -> model/out/lit.blend
      sorts it into three light pictures (indoors, outdoors, furniture) and gives every face its own patch in one
  blender -b model/out/lit.blend --python model/unwrap.py -- final     -> lit.blend again, and public/house/house.glb
      throws away every face the rough bake found pitch dark (nobody can ever see it), lays the rest out
      again with more room, adds the garden trees and writes the model file
"""
import bpy, bmesh, math, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from plants import Tree
OUT = os.path.join(HERE, "out"); WEB = os.path.join(HERE, "..", "public", "house"); os.makedirs(WEB, exist_ok=True)
MODE = sys.argv[sys.argv.index("--") + 1]
sc = bpy.context.scene
CUTOUT = {"glass", "shade", "bulb", "fire"}        # these make or pass light, so they need no light picture


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o


def indoors(c, n):
    x, y, z = c.x + n.x * 0.03, c.z + n.z * 0.03, -c.y - n.y * -0.03
    return (-9.0 < x < 3.0 and 0.98 < y < 4.0 and -3.0 < z < 3.0) or (3.0 <= x < 9.0 and 0.98 < y < 4.6 and -4.0 < z < 3.5)


if MODE == "sort":
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    key = lambda o: o.data.materials[0]["key"]
    for o in meshes:                                   # every piece needs the same layers before joining
        if "Color" not in o.data.color_attributes: 
            ca = o.data.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
    sets = {}
    for o in meshes:
        k = key(o); sets.setdefault("plain|" + k if k in CUTOUT else ("in" if o["group"] == "shell" else "goods"), []).append(o)
    made = {name: join(objs, name) for name, objs in sets.items()}
    goods, shell = made["goods"], made["in"]
    out = shell.copy(); out.data = shell.data.copy(); out.name = "out"; sc.collection.objects.link(out)
    for o, want in ((shell, True), (out, False)):
        bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update()
        drop = [f for f in bm.faces if indoors(f.calc_center_median(), f.normal) != want or (not want and f.normal.z < -0.9 and f.calc_center_median().z < 0.75)]
        bmesh.ops.delete(bm, geom=drop, context="FACES"); bm.to_mesh(o.data); bm.free()
else:
    shell, out, goods = (bpy.data.objects[k] for k in ("in", "out", "goods"))
    for o in (shell, out, goods):
        lm = np.load(os.path.join(OUT, f"light_{o.name}.npy")).max(2); h, w = lm.shape
        bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv["Light"]; dark = []
        for f in bm.faces:
            p = [l[uv].uv for l in f.loops]; cx, cy = sum(q.x for q in p) / len(p), sum(q.y for q in p) / len(p); top = 0
            for q in p:
                for t in (0.0, 0.35, 0.7, 0.93):
                    x, y = cx + (q.x - cx) * t, cy + (q.y - cy) * t; top = max(top, lm[min(h - 1, max(0, int((1 - y) * h))), min(w - 1, max(0, int(x * w)))])
            if top < 2e-4: dark.append(f)
        n = len(bm.faces); lost = sum(f.calc_area() for f in dark); bmesh.ops.delete(bm, geom=dark, context="FACES"); bm.to_mesh(o.data); bm.free()
        o.data.uv_layers.remove(o.data.uv_layers["Light"]); print(f"HIDDEN {o.name}: {len(dark)} of {n} faces, {lost:.0f} m2", flush=True)

for o, margin in ((shell, 0.0012), (out, 0.0012), (goods, 0.0010)):
    t = time.time(); me = o.data
    lay = me.uv_layers.new(name="Light"); me.uv_layers.active = lay
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), margin_method="FRACTION", island_margin=margin, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers["Light"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    st = np.empty(len(me.polygons), np.int32); n = st.copy(); ar = np.empty(len(me.polygons), np.float32); me.polygons.foreach_get("loop_start", st); me.polygons.foreach_get("loop_total", n); me.polygons.foreach_get("area", ar)
    cr = np.zeros(len(st)); 
    for k in range(1, int(n.max()) - 1):
        ok = n > k + 1; a, b, c = uv[st[ok]], uv[st[ok] + k], uv[st[ok] + k + 1]; cr[ok] += np.abs((b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1])) / 2
    print(f"UNWRAP {o.name}: {len(me.polygons)} faces, {ar.sum():.0f} m2, {cr.sum() * 100:.0f}% of the picture used, {math.sqrt(cr.sum() / ar.sum()) * 2048:.0f} dots per metre at 2048, {time.time() - t:.0f}s", flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "lit.blend"))

if MODE == "sort":
    sys.exit(0)
# ---------- the model file ----------
parts = []
for o in (shell, out, goods):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o; at = o.name
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.separate(type="MATERIAL"); bpy.ops.object.mode_set(mode="OBJECT")
    for p in list(bpy.context.selected_objects):
        if not p.data.polygons: continue
        p.name = at + "|" + p.data.materials[p.data.polygons[0].material_index]["key"]; parts.append(p)
parts += [o for o in bpy.data.objects if o.name.startswith("plain|")]
for p in parts:                                    # even shading across bevels
    if p.name.split("|")[1] not in CUTOUT and p.name.split("|")[0] != "goods":
        m = p.modifiers.new("even", "WEIGHTED_NORMAL"); m.keep_sharp = True

def tree_mesh(name, t):
    V = np.array(t.v); me = bpy.data.meshes.new(name + "|wood"); me.from_pydata(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1).tolist(), [], t.f)
    u = me.uv_layers.new(name="UVMap"); idx = np.array(t.f).ravel(); u.data.foreach_set("uv", np.array(t.uv)[idx].astype(np.float32).ravel()); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    P, T, N, Cc, Fc = t.cards(); ml = bpy.data.meshes.new(name + "|leaf"); ml.from_pydata(np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1).tolist(), [], Fc.tolist())
    u = ml.uv_layers.new(name="UVMap"); idx = Fc.ravel(); u.data.foreach_set("uv", T[idx].astype(np.float32).ravel())
    u = ml.uv_layers.new(name="Light"); u.data.foreach_set("uv", np.stack([Cc[idx], np.zeros(len(idx))], 1).astype(np.float32).ravel())
    ml.polygons.foreach_set("use_smooth", [True] * len(ml.polygons)); nn = np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1); ml.normals_split_custom_set(nn[idx].tolist())
    for m in (me, ml):
        o = bpy.data.objects.new(m.name, m); sc.collection.objects.link(o); parts.append(o)
    print("TREE", name, len(t.f), "wood", len(Fc), "leaf tris", flush=True)
tree_mesh("tall", Tree(11, height=8.6, stems=3, first=0.26, spread=0.72, levels=2, spray=0.60, thick=0.9, girth=0.0085, sides=6, twigs=7))
tree_mesh("round", Tree(23, height=6.2, stems=1, first=0.26, spread=1.05, levels=2, spray=0.60, thick=2.0, girth=0.014, sides=7, twigs=10))

bpy.ops.object.select_all(action="DESELECT")
for p in parts: p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
f = os.path.join(WEB, "house.glb")
kw = dict(filepath=f, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_materials="NONE", export_normals=True, export_texcoords=True, export_animations=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
          export_draco_position_quantization=14, export_draco_normal_quantization=9, export_draco_texcoord_quantization=13, export_draco_color_quantization=8)
props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
if "export_vertex_color" in props: kw["export_vertex_color"] = "ACTIVE"
bpy.ops.export_scene.gltf(**{k: v for k, v in kw.items() if k in props})
print("GLB", os.path.getsize(f) // 1024, "KB", len(parts), "parts", flush=True)
