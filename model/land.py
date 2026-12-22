"""
The far landscape: hills, woods and haze, rendered as a strip of picture that wraps the house.

  blender -b --factory-startup --python model/land.py -- front|rest [scale] [samples]

front: headings -35 to 75, sharp, for the first view. rest: the other 250 degrees, seen through windows.
Saves model/out/land_<part>.npy: linear light with alpha, latitudes -8 to 10.
"""
import bpy, math, os, sys, time
import numpy as np
from mathutils import Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import world
from plants import Tree, conifer
from textures import field, step
from sky import lin, GLOW
a = sys.argv[sys.argv.index("--") + 1:]
part = a[0]; scale = float(a[1]) if len(a) > 1 else 1; spp = int(a[2]) if len(a) > 2 else 32
EYE = (-6.0, 4.0, 14.0)         # where the strip is seen from
LAT = (-8, 10)
LON = (-35, 75) if part == "front" else (75, 325)
W = int(4096 * scale); H = int(W * (LAT[1] - LAT[0]) / (LON[1] - LON[0]))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ---------- the shape of the land ----------
N = 1024
big, mid, fine, wood = field(N, N, 700, 3.0, 2), field(N, N, 701, 2.6, 5), field(N, N, 702, 2.2, 14), field(N, N, 703, 2.6, 5)
def at(img, x, z, size):
    u, v = (np.asarray(x) / size % 1) * N, (np.asarray(z) / size % 1) * N
    i, j = np.floor(u).astype(int) % N, np.floor(v).astype(int) % N; fu, fv = u - np.floor(u), v - np.floor(v)
    return (img[j, i] * (1 - fu) + img[j, (i + 1) % N] * fu) * (1 - fv) + (img[(j + 1) % N, i] * (1 - fu) + img[(j + 1) % N, (i + 1) % N] * fu) * fv
def height(x, z):
    dx, dz = x + 4, z - 8; r = np.hypot(dx, dz); head = np.degrees(np.arctan2(dx, -dz)); off = np.abs((head - GLOW + 180) % 360 - 180)
    open_ = np.exp(-(off / 30) ** 2)                                  # the land opens towards the last light
    near = (at(mid, x, z, 900) * 5 + at(fine, x, z, 420) * 1.6) * step(60, 320, r) - 9 * step(110, 420, r) * (0.4 + 0.6 * open_)
    hills = (at(big, x, z, 3400) * 26 + 42 + at(mid, x, z, 1500) * 15) * step(330, 1050, r) * (1 - 0.66 * open_)
    far = (at(big, x + 900, z, 7600) * 92 + 200 + at(mid, x, z, 4200) * 46 + at(fine, x, z, 3600) * 7) * step(1500, 3900, r) * (1 - 0.40 * open_)
    return near + hills + far
nr, na = 260, 1080
rr = 30 * (5200 / 30) ** (np.arange(nr) / (nr - 1)); aa = np.arange(na) / na * 2 * np.pi
R, An = np.meshgrid(rr, aa, indexing="ij"); X, Z = -4 + R * np.sin(An), 8 - R * np.cos(An); Y = height(X, Z)
v = np.stack([X, -Z, Y], -1).reshape(-1, 3)
i, j = np.meshgrid(np.arange(nr - 1), np.arange(na), indexing="ij"); jj = (j + 1) % na
q = np.stack([i * na + j, i * na + jj, (i + 1) * na + jj, (i + 1) * na + j], -1).reshape(-1, 4)
def mesh(name, V, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name); V = np.asarray(V, np.float32)
    me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel())
    k = np.asarray(faces, np.int32); n = k.shape[1]
    me.loops.add(k.size); me.loops.foreach_set("vertex_index", k.ravel())
    me.polygons.add(len(k)); me.polygons.foreach_set("loop_start", np.arange(0, k.size, n, dtype=np.int32))
    if smooth: me.polygons.foreach_set("use_smooth", np.ones(len(k), bool))
    me.update(calc_edges=True); me.validate(); me.materials.append(mat); return me

# ---------- surfaces, all fading into the evening haze ----------
def surface(name, build, see_through=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new; new = nt.nodes.new
    col = build(nt)
    df = new("ShaderNodeBsdfDiffuse"); L(col, df.inputs[0]); last = df.outputs[0]
    if see_through:
        tl = new("ShaderNodeBsdfTranslucent"); L(col, tl.inputs[0]); mx = new("ShaderNodeMixShader"); mx.inputs[0].default_value = see_through; L(last, mx.inputs[1]); L(tl.outputs[0], mx.inputs[2]); last = mx.outputs[0]
    cd = new("ShaderNodeCameraData"); e = new("ShaderNodeMath"); e.operation = "MULTIPLY"; e.inputs[1].default_value = -1; dk = new("ShaderNodeMath"); dk.operation = "DIVIDE"; dk.inputs[1].default_value = 1350; L(cd.outputs["View Distance"], dk.inputs[0]); dp = new("ShaderNodeMath"); dp.operation = "POWER"; dp.inputs[1].default_value = 1.35; L(dk.outputs[0], dp.inputs[0]); L(dp.outputs[0], e.inputs[0])
    ex = new("ShaderNodeMath"); ex.operation = "EXPONENT"; L(e.outputs[0], ex.inputs[0]); inv = new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; L(ex.outputs[0], inv.inputs[1])
    top = new("ShaderNodeMath"); top.operation = "MULTIPLY"; top.inputs[1].default_value = 0.95; L(inv.outputs[0], top.inputs[0])
    geo = new("ShaderNodeNewGeometry"); dot = new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"; nz = new("ShaderNodeVectorMath"); nz.operation = "NORMALIZE"
    L(geo.outputs["Position"], nz.inputs[0]); L(nz.outputs[0], dot.inputs[0]); g = math.radians(GLOW); dot.inputs[1].default_value = (math.sin(g), math.cos(g), 0)
    rm = new("ShaderNodeMapRange"); rm.inputs[1].default_value = 0.35; rm.inputs[2].default_value = 1.0; L(dot.outputs["Value"], rm.inputs[0]); pw = new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 1.8; L(rm.outputs[0], pw.inputs[0])
    hz = new("ShaderNodeMix"); hz.data_type = "RGBA"; hz.inputs[6].default_value = (*lin((122, 126, 146)), 1); hz.inputs[7].default_value = (*lin((206, 164, 138)), 1); L(pw.outputs[0], hz.inputs[0])
    em = new("ShaderNodeEmission"); L(hz.outputs[2], em.inputs[0]); mix = new("ShaderNodeMixShader"); L(top.outputs[0], mix.inputs[0]); L(last, mix.inputs[1]); L(em.outputs[0], mix.inputs[2])
    out = new("ShaderNodeOutputMaterial"); L(mix.outputs[0], out.inputs[0]); m.cycles.emission_sampling = "NONE"; return m
def grassland(nt):
    new, L = nt.nodes.new, nt.links.new; geo = new("ShaderNodeNewGeometry"); ramps = []
    out = None
    for sc, lo, hi, c0, c1 in ((0.006, 0.36, 0.64, (0.085, 0.10, 0.036), (0.185, 0.165, 0.075)), (0.05, 0.40, 0.72, None, (0.065, 0.075, 0.030)), (0.7, 0.35, 0.8, None, (0.15, 0.14, 0.065))):
        n = new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = sc; n.inputs["Detail"].default_value = 7; L(geo.outputs["Position"], n.inputs["Vector"])
        r = new("ShaderNodeMapRange"); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; r.interpolation_type = "SMOOTHSTEP"; L(n.outputs[0], r.inputs[0])
        m = new("ShaderNodeMix"); m.data_type = "RGBA"; m.inputs[7].default_value = (*c1, 1); L(r.outputs[0], m.inputs[0])
        if out is None: m.inputs[6].default_value = (*c0, 1)
        else: L(out, m.inputs[6])
        out = m.outputs[2]
    return out
def plain(c0, c1):
    def f(nt):
        new, L = nt.nodes.new, nt.links.new; o = new("ShaderNodeObjectInfo"); m = new("ShaderNodeMix"); m.data_type = "RGBA"; m.inputs[6].default_value = (*c0, 1); m.inputs[7].default_value = (*c1, 1); L(o.outputs["Random"], m.inputs[0]); return m.outputs[2]
    return f
grass = surface("grass", grassland); leaf = surface("leaf", plain((0.060, 0.080, 0.026), (0.125, 0.115, 0.036)), 0.35); needle = surface("needle", plain((0.020, 0.036, 0.020), (0.036, 0.052, 0.026))); bark = surface("bark", plain((0.10, 0.085, 0.07), (0.16, 0.145, 0.125)))
sc = bpy.context.scene; col = sc.collection
land = bpy.data.objects.new("land", mesh("land", v, q, grass)); col.objects.link(land)

# ---------- woods ----------
B3 = lambda V: np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)
kinds = []
for s, kw in ((1, dict(height=9, first=0.24, spread=1.0)), (2, dict(height=12, first=0.28, spread=0.85)), (3, dict(height=7.5, stems=3, first=0.22, spread=0.8))):
    t = Tree(s, levels=2, sides=5, spray=0.9, thick=1.1, **kw); V, Fc = t.loose_leaves(26, 0.34)
    kinds.append(((mesh(f"l{s}", B3(V), Fc, leaf, False), mesh(f"w{s}", B3(np.array(t.v)), t.f, bark)), kw["height"]))
for s in (4, 5):
    V, Fc = conifer(s, 12); kinds.append(((mesh(f"c{s}", B3(V), Fc, needle, False),), 12))
r = np.random.default_rng(44); placed = 0; lo, hi = LON; want = 5200 if part == "front" else 5200
tries = 90000; rad = 105 * (2600 / 105) ** r.random(tries); hd = np.radians(r.uniform(lo - 4, hi + 4, tries)); x, z = -4 + rad * np.sin(hd), 8 - rad * np.cos(hd)
w = at(wood, x, z, 1300) + 0.35 * at(fine, x, z, 300); edge = step(105, 260, rad); hedge = np.abs(at(mid, x, z, 760)) < 0.05
off = np.abs((np.degrees(hd) - GLOW + 180) % 360 - 180); view = np.exp(-(off / 13) ** 2) * (rad < 700)
keep = ((w > 1.02 - 0.35 * edge) | (hedge & (r.random(tries) < 0.5)) | (r.random(tries) < 0.012)) & (r.random(tries) > view * 0.85)
yy = height(x, z)
for k in np.nonzero(keep)[0][:want]:
    pine = at(wood, x[k] + 500, z[k], 900) > 0.45
    ms, h = kinds[int(r.integers(3, 5)) if pine else int(r.integers(0, 3))]; s = r.uniform(0.7, 1.25); t = r.random() * 6.28
    for me in ms:
        o = bpy.data.objects.new("t", me); o.location = (x[k], -z[k], yy[k] - 0.25); o.rotation_euler = (0, 0, t); o.scale = (s, s, s * r.uniform(0.9, 1.15)); col.objects.link(o)
    placed += 1
print("trees", placed, "eye ground", round(float(height(np.array([EYE[0]]), np.array([EYE[2]]))[0]), 2), flush=True)

# ---------- the picture ----------
world.sky()
c = bpy.data.cameras.new("pano"); c.type = "PANO"; tgt = c if hasattr(c, "panorama_type") else c.cycles
tgt.panorama_type = "EQUIRECTANGULAR"; tgt.latitude_min, tgt.latitude_max = map(math.radians, LAT); mid_ = (LON[0] + LON[1]) / 2; half = math.radians((LON[1] - LON[0]) / 2); tgt.longitude_min, tgt.longitude_max = -half, half; c.clip_end = 9000; c.clip_start = 0.1
o = bpy.data.objects.new("pano", c); o.location = (EYE[0], -EYE[2], EYE[1]); o.rotation_euler = (math.pi / 2, 0, -math.radians(mid_)); col.objects.link(o); sc.camera = o
sc.render.engine = "CYCLES"; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.cycles.diffuse_bounces = 2; sc.cycles.transmission_bounces = 2; sc.render.film_transparent = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.color_depth = "16"
f = os.path.join(world.OUT, f"land_{part}.exr"); sc.render.filepath = f; t = time.time(); bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(f); im.colorspace_settings.name = "Non-Color"; px = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(px); np.save(os.path.join(world.OUT, f"land_{part}.npy"), px.reshape(H, W, 4)[::-1]); os.remove(f)
print("LAND", part, W, H, f"{time.time() - t:.0f}s", flush=True)
