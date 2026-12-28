"""
Building tools for house.py. Everything is given in the web page's axes: metres,
x right, y up, z towards the first camera. It is turned to Blender's axes at the end.
"""
import bpy, bmesh, json, math, os
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
MATS = json.load(open(os.path.join(HERE, "materials.json")))
TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
rng = np.random.default_rng(21)


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


# ---------- materials, for the light simulation ----------
def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    d = MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    link = nt.links.new
    b.inputs["Roughness"].default_value = d.get("rough", 0.6)
    b.inputs["Metallic"].default_value = d.get("metal", 0)
    if "tex" in d:
        img = nt.nodes.new("ShaderNodeTexImage")
        img.image = bpy.data.images.load(os.path.join(OUT, "tex", d["tex"] + "_c.png"), check_existing=True)
        uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
        link(uv.outputs[0], img.inputs[0])
        mul = nt.nodes.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.clamp_result = False
        mul.inputs[0].default_value = 1
        t = srgb(d.get("tint", "#ffffff")); g = d.get("gain", 1)
        mul.inputs[7].default_value = (t[0] * g, t[1] * g, t[2] * g, 1)
        link(img.outputs[0], mul.inputs[6]); link(mul.outputs[2], b.inputs["Base Color"])
    elif d.get("vertex"):
        a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Color"
        link(a.outputs[0], b.inputs["Base Color"])
    elif "color" in d:
        b.inputs["Base Color"].default_value = (*srgb(d["color"]), 1)
    out = nt.nodes["Material Output"]
    if d.get("glass"):       # light goes straight through; a little is mirrored
        tr = nt.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (0.93, 0.955, 0.95, 1)
        gl = nt.nodes.new("ShaderNodeBsdfGlossy"); gl.inputs["Roughness"].default_value = 0
        fr = nt.nodes.new("ShaderNodeFresnel"); fr.inputs[0].default_value = 1.45
        lp = nt.nodes.new("ShaderNodeLightPath"); mth = nt.nodes.new("ShaderNodeMath"); mth.operation = "MULTIPLY"
        mix = nt.nodes.new("ShaderNodeMixShader")
        link(fr.outputs[0], mth.inputs[0]); link(lp.outputs["Is Camera Ray"], mth.inputs[1])
        link(mth.outputs[0], mix.inputs[0]); link(tr.outputs[0], mix.inputs[1]); link(gl.outputs[0], mix.inputs[2]); link(mix.outputs[0], out.inputs[0])
    if d.get("sheer"):
        tr = nt.nodes.new("ShaderNodeBsdfTransparent"); tl = nt.nodes.new("ShaderNodeBsdfTranslucent"); df = nt.nodes.new("ShaderNodeBsdfDiffuse")
        for n in (tl, df): n.inputs[0].default_value = (*srgb(d["color"]), 1)
        a = nt.nodes.new("ShaderNodeMixShader"); a.inputs[0].default_value = 0.45
        c = nt.nodes.new("ShaderNodeMixShader"); c.inputs[0].default_value = 0.62
        link(tl.outputs[0], a.inputs[1]); link(df.outputs[0], a.inputs[2]); link(tr.outputs[0], c.inputs[1]); link(a.outputs[0], c.inputs[2]); link(c.outputs[0], out.inputs[0])
    if "glow" in d:          # the camera sees it lit; the lamps themselves are separate, so it lets their light out
        em = nt.nodes.new("ShaderNodeEmission"); em.inputs[0].default_value = (*srgb(d["glow"]), 1); em.inputs[1].default_value = d["power"]
        tr = nt.nodes.new("ShaderNodeBsdfTransparent"); tr.inputs[0].default_value = (0.55, 0.42, 0.28, 1) if name == "shade" else (1, 1, 1, 1)
        lp = nt.nodes.new("ShaderNodeLightPath"); mix = nt.nodes.new("ShaderNodeMixShader")
        link(lp.outputs["Is Camera Ray"], mix.inputs[0]); link(tr.outputs[0], mix.inputs[1]); link(em.outputs[0], mix.inputs[2]); link(mix.outputs[0], out.inputs[0])
        m.cycles.emission_sampling = "NONE"
    m["key"] = name
    return m


# ---------- meshes ----------
def place(x=0, y=0, z=0, turn=0, tilt=0, roll=0, s=1):
    """Where a piece stands: position, turn about the upright, tilt forward, roll sideways (degrees)."""
    k = Matrix.Diagonal((s, s, s, 1)) if np.isscalar(s) else Matrix.Diagonal((*s, 1))
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Y") @ Matrix.Rotation(math.radians(tilt), 4, "X") @ Matrix.Rotation(math.radians(roll), 4, "Z") @ k


I = Matrix.Identity(4)


def finish(bm, mat, group="goods", at=I, grain="x", smooth=35, name=None, fit=None, colour=None, double=False):
    """Lays the pattern out in metres, puts the piece in its place and hands it to Blender."""
    d = MATS[mat]
    uv = bm.loops.layers.uv.new("UVMap")
    tile = d.get("tile", 1.0)
    off = rng.random(2) * (1 if group == "goods" else 0)
    g = "xyz".index(grain)
    bm.normal_update()
    if fit:                 # one picture laid over the whole face: fit = (x0, x1, z0, z1) or with "y" for upright pictures
        axes, a0, a1, b0, b1 = fit
        i, j = "xyz".index(axes[0]), "xyz".index(axes[1])
        for f in bm.faces:
            for l in f.loops:
                l[uv].uv = ((l.vert.co[i] - a0) / (a1 - a0), (l.vert.co[j] - b0) / (b1 - b0))
    else:
        for f in bm.faces:
            n = [abs(c) for c in f.normal]; k = n.index(max(n))
            u = g if g != k else (g + 1) % 3
            v = 3 - k - u
            for l in f.loops:
                l[uv].uv = (l.vert.co[u] / tile + off[0], l.vert.co[v] / tile + off[1])
    if colour is not None:
        cl = bm.loops.layers.color.new("Color")
        for f in bm.faces:
            for l in f.loops:
                l[cl] = (*colour, 1)
    bm.transform(TO_BLENDER @ at)
    if at.determinant() < 0:                # a mirrored piece comes out inside out
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name or mat)
    bm.to_mesh(me); bm.free()
    me.materials.append(material(mat))
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(smooth))
    o = bpy.data.objects.new(name or mat, me)
    o["group"] = group
    bpy.context.scene.collection.objects.link(o)
    return o


def box_bm(x0, x1, y0, y1, z0, z1, bevel=0.0, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = ((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0))
    if bevel:
        b = min(bevel, 0.49 * min(x1 - x0, y1 - y0, z1 - z0))
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, affect="EDGES", profile=0.5)
    return bm


def box(x0, x1, y0, y1, z0, z1, mat, group="goods", bevel=0.004, seg=1, at=I, grain="x", **k):
    return finish(box_bm(x0, x1, y0, y1, z0, z1, bevel, seg), mat, group, at, grain, **k)


def lathe(profile, mat, at=I, seg=32, group="goods", smooth=40, close=False, **k):
    """Turns a line of (radius, height) points round the upright."""
    bm = bmesh.new()
    rings = []
    for r, y in profile:
        if r < 1e-5:
            rings.append([bm.verts.new((0, y, 0))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg), y, -r * math.sin(2 * math.pi * i / seg))) for i in range(seg)])
    pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if close else [])
    for a, b in pairs:
        for i in range(seg):
            j = (i + 1) % seg
            q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            q = list(dict.fromkeys(q))
            if len(q) > 2:
                bm.faces.new(q)
    return finish(bm, mat, group, at, "y", smooth, **k)


def curve(points, n=8):
    """A smooth line through the points."""
    p = [Vector(q) for q in points]
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for s in range(n):
            t = s / n
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-1]]


def tube_bm(bm, path, radius, seg=8, flat=1.0, up=(0, 1, 0), caps=True):
    """A rod along a line. radius: a number or one per point. flat < 1 squashes it across "up"."""
    p = [Vector(q) for q in path]
    rad = [radius] * len(p) if np.isscalar(radius) else list(radius)
    side = None
    rings = []
    for i, q in enumerate(p):
        t = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized()
        if side is None:
            side = t.cross(Vector(up))
            if side.length < 1e-3:
                side = t.cross(Vector((1, 0, 0)))
        side = (side - t * side.dot(t)).normalized()
        top = side.cross(t).normalized()
        rings.append([bm.verts.new(q + side * math.cos(2 * math.pi * k / seg) * rad[i] * flat + top * math.sin(2 * math.pi * k / seg) * rad[i]) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            j = (k + 1) % seg
            bm.faces.new((a[k], b[k], b[j], a[j]))
    if caps:
        bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    return bm


def tube(path, radius, mat, at=I, seg=8, flat=1.0, group="goods", up=(0, 1, 0), smooth=50, grain="y", **k):
    bm = tube_bm(bmesh.new(), path, radius, seg, flat, up)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return finish(bm, mat, group, at, grain, smooth, **k)


def soft(name, mat, at=I, grain="x", ratio=None, **k):
    d = np.load(os.path.join(OUT, "soft", name + ".npz"))
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in d["v"].tolist()]
    for f in d["f"].tolist():
        try:
            bm.faces.new([vs[i] for i in f])
        except ValueError:
            pass
    o = finish(bm, mat, "goods", at, grain, 180, **k)
    if ratio:
        m = o.modifiers.new("less", "DECIMATE"); m.ratio = ratio
        dg = bpy.context.evaluated_depsgraph_get()
        o.data = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear()
    return o


def wall(axis, pos, a0, a1, y0, y1, out, mat_out, mat_in, holes=(), lining=None, thick=0.22, group="shell"):
    """An upright wall. axis "x": runs along x and stands at z = pos; axis "z": the other way.
    out: +1 or -1, which side faces outdoors. holes: (a0, a1, y0, y1)."""
    A = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]})
    Y = sorted({y0, y1, *[h[2] for h in holes], *[h[3] for h in holes]})
    hole = lambda a, y: any(h[0] < a < h[1] and h[2] < y < h[3] for h in holes)
    P = (lambda a, y, d: (a, y, pos + d)) if axis == "x" else (lambda a, y, d: (pos + d, y, a))
    t = thick / 2
    parts = {mat_out: bmesh.new()}
    parts.setdefault(mat_in, bmesh.new())
    parts.setdefault(lining or mat_in, bmesh.new())

    def quad(mat, pts, want):
        bm = parts[mat]
        f = bm.faces.new([bm.verts.new(p) for p in pts])
        f.normal_update()
        if f.normal.dot(Vector(want)) < 0:
            f.normal_flip()
    face = (lambda s: (0, 0, s)) if axis == "x" else (lambda s: (s, 0, 0))
    along = (lambda s: (s, 0, 0)) if axis == "x" else (lambda s: (0, 0, s))
    for i in range(len(A) - 1):
        for j in range(len(Y) - 1):
            a, b, c, e = A[i], A[i + 1], Y[j], Y[j + 1]
            if hole((a + b) / 2, (c + e) / 2):
                continue
            for s, mat in ((out, mat_out), (-out, mat_in)):
                quad(mat, [P(a, c, s * t), P(b, c, s * t), P(b, e, s * t), P(a, e, s * t)], face(s))
            lin = lining or mat_in
            mid_a, mid_y = (a + b) / 2, (c + e) / 2
            if i > 0 and hole((A[i - 1] + a) / 2, mid_y) or i == 0:
                quad(lin if i else mat_out, [P(a, c, -t), P(a, c, t), P(a, e, t), P(a, e, -t)], along(-1))
            if i < len(A) - 2 and hole((b + A[i + 2]) / 2, mid_y) or i == len(A) - 2:
                quad(lin if i < len(A) - 2 else mat_out, [P(b, c, -t), P(b, c, t), P(b, e, t), P(b, e, -t)], along(1))
            if j > 0 and hole(mid_a, (Y[j - 1] + c) / 2) or j == 0:
                quad(lin if j else mat_out, [P(a, c, -t), P(b, c, -t), P(b, c, t), P(a, c, t)], (0, -1, 0))
            if j < len(Y) - 2 and hole(mid_a, (e + Y[j + 2]) / 2) or j == len(Y) - 2:
                quad(lin if j < len(Y) - 2 else mat_out, [P(a, e, -t), P(b, e, -t), P(b, e, t), P(a, e, t)], (0, 1, 0))
    for mat, bm in parts.items():
        if not bm.faces:
            bm.free(); continue
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
        finish(bm, mat, group, I, "y" if mat == "clad" else "x", 0)


def sheet(x0, x1, z0, z1, y, mat, up=True, group="shell", grain="x"):
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in ((x0, y, z0), (x0, y, z1), (x1, y, z1), (x1, y, z0))]
    f = bm.faces.new(v); f.normal_update()
    if (f.normal.y > 0) != up:
        f.normal_flip()
    return finish(bm, mat, group, I, grain, 0)


def pane(axis, pos, a0, a1, y0, y1):
    bm = bmesh.new()
    P = (lambda a, y: (a, y, pos)) if axis == "x" else (lambda a, y: (pos, y, a))
    bm.faces.new([bm.verts.new(P(*q)) for q in ((a0, y0), (a1, y0), (a1, y1), (a0, y1))])
    return finish(bm, "glass", "clear", I, "x", 0)


def curtain(axis, pos, a0, a1, y0, y1, folds, deep=0.055, seed=0):
    """A sheer curtain hanging in soft folds, fuller at the foot."""
    r = np.random.default_rng(100 + seed)
    n, m = folds * 10, 10
    ph = np.cumsum(r.uniform(0.7, 1.3, folds + 1)); ph = np.interp(np.linspace(0, folds, n + 1), np.arange(folds + 1), ph - ph[0]) / ph[-1] * folds * 1.0
    amp = np.interp(np.linspace(0, folds, n + 1), np.arange(folds + 1), r.uniform(0.7, 1.25, folds + 1))
    sway = [r.normal(0, 0.4, 3) for _ in range(2)]
    bm = bmesh.new(); rows = []
    for j in range(m + 1):
        t = j / m
        row = []
        for i in range(n + 1):
            s = i / n
            w = math.sin(2 * math.pi * ph[i] + sway[0][0] * t * 1.4) + 0.25 * math.sin(4 * math.pi * ph[i] + t * 2)
            d = pos + deep * amp[i] * w * (0.62 + 0.38 * (1 - t)) + 0.012 * math.sin(s * 9 + t * 4)
            a = a0 + (a1 - a0) * s + 0.010 * math.sin(2 * math.pi * ph[i] * 2 + t * 3) * (1 - t)
            y = y0 + (y1 - y0) * t
            row.append(bm.verts.new((a, y, d) if axis == "x" else (d, y, a)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    return finish(bm, "sheer", "goods", I, "y", 180)


# ---------- lamps ----------
LAMPS = []


LAMP_SCALE = 0.06  # morning: the lamps are as good as off, the light comes in through the glass (1.0 for the old dusk)


def light(kind, x, y, z, watts, colour=(1, 0.70, 0.42), size=0.05, aim=(0, -1, 0), angle=100, blend=0.7, size_y=None):
    d = bpy.data.lights.new("lamp", {"spot": "SPOT", "point": "POINT", "area": "AREA"}[kind])
    watts = watts * LAMP_SCALE
    d.energy = watts; d.color = colour
    if kind == "area":
        d.shape = "RECTANGLE"; d.size = size; d.size_y = size_y or size
    else:
        d.shadow_soft_size = size
    if kind == "spot":
        d.spot_size = math.radians(angle); d.spot_blend = blend
    o = bpy.data.objects.new("lamp", d)
    v = Vector((aim[0], -aim[2], aim[1]))
    o.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    o.location = (x, -z, y)
    bpy.context.scene.collection.objects.link(o)
    LAMPS.append(dict(kind=kind, x=x, y=y, z=z, watts=watts, colour=list(colour)))
    return o
