"""
Works out how light falls on every surface: lamps, sky, and what bounces between them.

  blender -b model/out/lit.blend --python model/bake.py -- <size> <samples> in|out|goods|ground [...]
Saves model/out/light_<part>.npy, linear light, cleaned of grain.
"""
import bpy, math, os, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import world
from oidn import denoise
a = sys.argv[sys.argv.index("--") + 1:]; size, spp, parts = int(a[0]), int(a[1]), a[2:]
GX, GZ = (-32, 28), (-18, 44)                       # the garden's light picture covers this, in metres
sc = bpy.context.scene
world.sky(); g = world.ground(size=600); g.location.z = -0.02
me = bpy.data.meshes.new("garden"); me.from_pydata([(GX[0], -GZ[1], 0), (GX[1], -GZ[1], 0), (GX[1], -GZ[0], 0), (GX[0], -GZ[0], 0)], [], [(0, 1, 2, 3)])
u = me.uv_layers.new(name="Light"); u.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(g.data.materials[0])
garden = bpy.data.objects.new("ground", me); sc.collection.objects.link(garden); g.name = "far"
sc.render.engine = "CYCLES"; c = sc.cycles
c.samples = spp; c.use_denoising = False; c.use_adaptive_sampling = False; c.max_bounces = 7; c.diffuse_bounces = 6; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0; c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = 1
sc.render.bake.use_pass_direct = True; sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False; sc.render.bake.margin = 0
# curtains and metal are read as plain matt cloth or paint while their own light is worked out
for m in bpy.data.materials:
    b = m.node_tree.nodes.get("Principled BSDF") if m.node_tree else None
    if b: b.inputs["Metallic"].default_value = 0; b.inputs["Specular IOR Level"].default_value = min(0.2, b.inputs["Specular IOR Level"].default_value)


def spread(img, mask, n):
    """Carries each patch's edge colour outwards, so neighbouring patches do not bleed into it."""
    for _ in range(n):
        if mask.all(): break
        s = np.zeros_like(img); w = np.zeros(mask.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            m = np.roll(mask, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1)) * m[..., None]; w += m
        new = ~mask & (w > 0); img[new] = s[new] / w[new][:, None]; mask = mask | new
    img[~mask] = np.median(img[mask], 0) if mask.any() else 0
    return img


for part in parts:
    t = time.time(); o = garden if part == "ground" else bpy.data.objects[part]
    w = size // 2 if part == "ground" else size
    img = bpy.data.images.new("light", w, w, float_buffer=True, alpha=True); img.colorspace_settings.name = "Linear Rec.709"
    img.pixels.foreach_set(np.zeros(w * w * 4, np.float32))
    for m in {s.material for s in o.material_slots}:
        n = m.node_tree.nodes.new("ShaderNodeTexImage"); n.image = img; m.node_tree.nodes.active = n
    o.data.uv_layers.active = o.data.uv_layers["Light"]
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=0, use_clear=False)
    px = np.empty(w * w * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(w, w, 4)[::-1]
    mask = px[..., 3] > 0.5; rgb = px[..., :3].copy()
    dark = 100 * np.mean(rgb[mask].max(1) < 1e-4)
    rgb = spread(rgb, mask, 6); rgb = denoise(np.clip(rgb, 0, 60)); rgb[~mask] = 0; rgb = spread(rgb, mask, 24)
    np.save(os.path.join(world.OUT, f"light_{part}.npy"), rgb.astype(np.float16))
    print(f"BAKE {part} {w} mean {rgb[mask].mean():.3f} high {np.percentile(rgb[mask], 99.5):.2f} black {dark:.1f}% {time.time() - t:.0f}s", flush=True)
