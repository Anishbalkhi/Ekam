"""
Works out how the morning light falls on the tower, its plot and the cars (a clear morning sky, a low warm sun and
light bouncing between surfaces; lamps are off by day), stores it as pictures, and writes the model file for the page.

  blender -b model/out/tower.blend --python model/towerbake.py -- <tower px> <site px> <cars px> <samples>
      e.g. 4096 4096 1024 64 (final), 1024 1024 512 8 (a quick look)
Writes model/out/tex/tw_light_*.png (then node model/towerpack.cjs), public/tower/light.json, public/tower/tower.glb.
"""
import bpy, bmesh, json, math, os, sys, time
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from oidn import denoise
from textures import save
a = sys.argv[sys.argv.index("--") + 1:]
RES = {"tower": int(a[0]), "site": int(a[1]), "cars": int(a[2])}; SPP = int(a[3])
TEX = os.path.join(HERE, "out", "tex"); WEB = os.path.join(HERE, "..", "public", "tower"); os.makedirs(WEB, exist_ok=True)
sc = bpy.context.scene

# ---------- the morning sky, as a picture, the same colours the page paints ----------
SUN_DIR = Vector((-0.55, -0.68, 0.48)).normalized()       # Blender axes; the page's sunDir (-0.55, 0.48, 0.68)
def srgb2lin(c): c = np.asarray(c, float); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
hexc = lambda h: srgb2lin([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
ZEN, MID, HOR, GRD = hexc("#4f7fc0"), hexc("#94b6dc"), hexc("#e6dccd"), hexc("#7a7062")
w, h = 1024, 512
u, v = np.meshgrid((np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h)
phi, lat = (u - 0.5) * 2 * np.pi, (v - 0.5) * np.pi
d = np.stack([-np.cos(phi) * np.cos(lat), np.sin(phi) * np.cos(lat), np.sin(lat)], -1)
y = d[..., 2]
sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
c = np.where(y[..., None] > 0, HOR + (MID - HOR) * sm(0, 0.18, y)[..., None], HOR + (GRD - HOR) * sm(0, 0.06, -y)[..., None])
c = np.where(y[..., None] > 0.18, MID + (ZEN - MID) * sm(0.18, 0.7, y)[..., None], c)
s = np.clip((d @ np.array(SUN_DIR)), 0, 1)
c = c + np.array([1.0, 0.9, 0.75]) * (s ** 8 * 0.35 * (1 - sm(0, 0.4, y)))[..., None]
img = bpy.data.images.new("sky", w, h, float_buffer=True); img.colorspace_settings.name = "Linear Rec.709"
img.pixels.foreach_set(np.concatenate([c, np.ones((h, w, 1))], 2).astype(np.float32).ravel())
wd = bpy.data.worlds.new("dusk"); sc.world = wd; wd.use_nodes = True
t = wd.node_tree.nodes.new("ShaderNodeTexEnvironment"); t.image = img
wd.node_tree.links.new(t.outputs[0], wd.node_tree.nodes["Background"].inputs[0])
wd.node_tree.nodes["Background"].inputs[1].default_value = 0.75   # less blue fill, so sun and shade differ more
sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 5.5; sun.color = (1.0, 0.89, 0.76); sun.angle = math.radians(1.5)
so = bpy.data.objects.new("sun", sun); so.rotation_euler = (-SUN_DIR).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(so)

# ---------- the lamps tower.py placed ----------
for kind, p, power in ([] if True else json.load(open(os.path.join(HERE, "out", "tower_lamps.json")))):   # by day the lamps are off
    p = Vector(p)
    if kind == "point":
        L = bpy.data.lights.new(kind, "POINT"); L.energy = power; L.shadow_soft_size = 0.1; rot = None
    elif kind == "area":
        L = bpy.data.lights.new(kind, "AREA"); L.energy = power; L.size = 1.2; L.size_y = 0.2; L.shape = "RECTANGLE"; rot = Vector((0, 0, -1))
    else:
        L = bpy.data.lights.new(kind, "SPOT"); L.energy = power; L.shadow_soft_size = 0.05
        L.spot_size = math.radians({"spot_down": 110, "up": 26, "spot_up": 60}[kind]); L.spot_blend = 0.6
        rot = Vector((0, 0, -1)) if kind == "spot_down" else Vector((0, 0.08 if kind == "up" else 0.3, 1)).normalized()
    L.color = (0.82, 0.9, 1.0) if kind == "area" and p.z > 3 and abs(p.y) > 1 else (1.0, 0.72, 0.45)
    o = bpy.data.objects.new(kind, L); o.location = p; sc.collection.objects.link(o)
    if rot is not None:
        o.rotation_euler = rot.to_track_quat("-Z", "Y").to_euler()

# ---------- materials as the light sees them ----------
for m in bpy.data.materials:
    b = m.node_tree.nodes.get("Principled BSDF") if m.node_tree else None
    if not b: continue
    b.inputs["Metallic"].default_value = 0.0
    if m.name in ("glow", "strip", "lamp", "cool"):
        b.inputs["Emission Strength"].default_value = 0.0      # lamps are off by day
    if m.name in ("rail_glass", "cap_glass"):
        b.inputs["Transmission Weight"].default_value = 1.0; b.inputs["Roughness"].default_value = 0.05
    if m.name in ("leaf", "frond"):
        im = bpy.data.images.load(os.path.join(TEX, "twigs.png" if m.name == "leaf" else "tw_frond.png"))
        tn = m.node_tree.nodes.new("ShaderNodeTexImage"); tn.image = im
        m.node_tree.links.new(tn.outputs["Color"], b.inputs["Base Color"]); m.node_tree.links.new(tn.outputs["Alpha"], b.inputs["Alpha"])
    if m.name == "pane":      # lit rooms glow out onto balconies and sills
        at = m.node_tree.nodes.new("ShaderNodeAttribute"); at.attribute_name = "Col"
        sp = m.node_tree.nodes.new("ShaderNodeSeparateColor"); gt = m.node_tree.nodes.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.01
        mu = m.node_tree.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = 0.0   # rooms add no light by day
        m.node_tree.links.new(at.outputs["Color"], sp.inputs[0]); m.node_tree.links.new(sp.outputs[1], gt.inputs[0]); m.node_tree.links.new(gt.outputs[0], mu.inputs[0])
        b.inputs["Emission Color"].default_value = (1.0, 0.68, 0.4, 1); m.node_tree.links.new(mu.outputs[0], b.inputs["Emission Strength"])
for n in ("capsule_a", "capsule_b"):
    bpy.data.objects[n].hide_render = True

# ---------- light pictures ----------
sc.render.engine = "CYCLES"; cy = sc.cycles; cy.device = "CPU"
cy.samples = SPP; cy.use_denoising = False; cy.use_adaptive_sampling = False
cy.max_bounces = 6; cy.diffuse_bounces = 4; cy.glossy_bounces = 2; cy.transmission_bounces = 4; cy.transparent_max_bounces = 16
cy.sample_clamp_indirect = 8; cy.caustics_reflective = cy.caustics_refractive = False
sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False


def spread(img, mask, n):
    for _ in range(n):
        if mask.all(): break
        s = np.zeros_like(img); wt = np.zeros(mask.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            m = np.roll(mask, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1)) * m[..., None]; wt += m
        new = ~mask & (wt > 0); img[new] = s[new] / wt[new][:, None]; mask = mask | new
    img[~mask] = np.median(img[mask], 0) if mask.any() else 0
    return img


def lin2srgb(x): return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 0), 1 / 2.4) - 0.055)


scales = {}
for name, res in RES.items():
    t0 = time.time(); o = bpy.data.objects[name]
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    for mod in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if "Light" not in o.data.uv_layers:
        o.data.uv_layers.new(name="Light")
    o.data.uv_layers.active = o.data.uv_layers["Light"]
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0, area_weight=0.0, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=2.0 / res, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")
    print("UNWRAP", name, len(o.data.polygons), f"{time.time() - t0:.0f}s", flush=True)
    im = bpy.data.images.new("light_" + name, res, res, float_buffer=True, alpha=True); im.colorspace_settings.name = "Linear Rec.709"
    im.pixels.foreach_set(np.zeros(res * res * 4, np.float32))
    for slot in o.material_slots:
        nt = slot.material.node_tree
        for nn in [n for n in nt.nodes if n.name.startswith("bake_")]:
            nt.nodes.remove(nn)
        n = nt.nodes.new("ShaderNodeTexImage"); n.name = "bake_" + name; n.image = im; nt.nodes.active = n
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=0, use_clear=False)
    px = np.empty(res * res * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(res, res, 4)[::-1]
    mask = px[..., 3] > 0.5; rgb = px[..., :3].copy()
    rgb = spread(rgb, mask, 4); rgb = denoise(np.clip(rgb, 0, 80)); rgb[~mask] = 0; rgb = spread(rgb, mask, 16)
    S = float(np.percentile(rgb[mask].max(1), 99.6)) * 1.15
    scales[name] = S
    save("tw_light_" + name, lin2srgb(np.clip(rgb / S, 0, 1)))
    o.data.uv_layers.active = o.data.uv_layers["UVMap"]
    print(f"BAKE {name} {res} spp {SPP} scale {S:.3f} {time.time() - t0:.0f}s", flush=True)

json.dump(scales, open(os.path.join(WEB, "light.json"), "w"), indent=1)

# ---------- the model file ----------
bpy.data.objects.remove(bpy.data.objects["blocker"], do_unlink=True)
for o in list(bpy.data.objects):
    if o.type != "MESH":
        bpy.data.objects.remove(o, do_unlink=True)
for n in ("capsule_a", "capsule_b"):
    bpy.data.objects[n].hide_render = False
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(WEB, "tower.glb"), export_format="GLB", export_apply=True, export_yup=True,
                          export_materials="EXPORT", export_image_format="NONE", export_vertex_color="ACTIVE",
                          export_cameras=False, export_lights=False, export_draco_mesh_compression_enable=True,
                          export_draco_mesh_compression_level=7, export_draco_texcoord_quantization=14,
                          export_draco_color_quantization=10)
print("GLB", os.path.getsize(os.path.join(WEB, "tower.glb")) // 1024, "KB", flush=True)
