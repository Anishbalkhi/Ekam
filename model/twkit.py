"""Building blocks for model/tower.py: one bmesh per object, faces tagged with materials, and world-scale texture UVs."""
import bpy, bmesh, math
from mathutils import Matrix, Vector

# material: (base colour, roughness, metallic, emission or None, metres one texture covers or None)
MAT = {
    "plaster": ((0.86, 0.83, 0.78), 0.85, 0, None, 4.0),
    "band": ((0.76, 0.73, 0.68), 0.8, 0, None, 4.0),
    "soffit": ((0.80, 0.77, 0.72), 0.9, 0, None, 4.0),
    "inner": ((0.70, 0.66, 0.60), 0.9, 0, None, 4.0),
    "stone": ((0.50, 0.45, 0.39), 0.55, 0, None, 2.4),
    "alu": ((0.13, 0.12, 0.11), 0.4, 1, None, None),
    "bronze": ((0.62, 0.50, 0.34), 0.35, 1, None, None),
    "steel": ((0.55, 0.56, 0.57), 0.4, 1, None, None),
    "door": ((0.42, 0.43, 0.44), 0.35, 1, None, None),
    "pvc": ((0.60, 0.60, 0.58), 0.6, 0, None, None),
    "ac": ((0.82, 0.82, 0.80), 0.5, 0, None, None),
    "grille": ((0.10, 0.10, 0.10), 0.6, 0, None, None),
    "tank": ((0.66, 0.64, 0.60), 0.9, 0, None, 4.0),
    "black": ((0.04, 0.04, 0.04), 0.5, 0, None, None),
    "solar": ((0.06, 0.08, 0.15), 0.2, 0, None, None),
    "roof": ((0.68, 0.62, 0.54), 0.85, 0, None, 3.0),
    "paver": ((0.54, 0.51, 0.46), 0.9, 0, None, 2.0),
    "asphalt": ((0.17, 0.17, 0.16), 0.9, 0, None, 4.0),
    "lawn": ((0.25, 0.33, 0.14), 1.0, 0, None, 6.0),
    "scrub": ((0.32, 0.30, 0.20), 1.0, 0, None, 12.0),
    "soil": ((0.20, 0.15, 0.11), 1.0, 0, None, None),
    "kerb": ((0.62, 0.61, 0.58), 0.9, 0, None, None),
    "paint": ((0.85, 0.85, 0.82), 0.7, 0, None, None),
    "paint_y": ((0.85, 0.68, 0.15), 0.7, 0, None, None),
    "red": ((0.55, 0.06, 0.05), 0.5, 0, None, None),
    "wood": ((0.32, 0.20, 0.12), 0.7, 0, None, None),
    "pot": ((0.45, 0.24, 0.15), 0.8, 0, None, None),
    "cloth_a": ((0.70, 0.18, 0.15), 0.9, 0, None, None),
    "cloth_b": ((0.15, 0.30, 0.55), 0.9, 0, None, None),
    "cloth_c": ((0.85, 0.80, 0.60), 0.9, 0, None, None),
    "cloth_d": ((0.20, 0.45, 0.30), 0.9, 0, None, None),
    "car_white": ((0.80, 0.80, 0.78), 0.3, 0, None, None),
    "car_silver": ((0.55, 0.56, 0.57), 0.3, 1, None, None),
    "car_grey": ((0.25, 0.26, 0.27), 0.3, 1, None, None),
    "car_black": ((0.03, 0.03, 0.03), 0.25, 0, None, None),
    "car_red": ((0.35, 0.04, 0.05), 0.3, 0, None, None),
    "car_blue": ((0.05, 0.10, 0.25), 0.3, 0, None, None),
    "car_glass": ((0.03, 0.035, 0.04), 0.05, 0, None, None),
    "tyre": ((0.03, 0.03, 0.03), 0.9, 0, None, None),
    "tail": ((0.30, 0.02, 0.02), 0.4, 0, None, None),
    "head": ((0.75, 0.75, 0.72), 0.2, 0, None, None),
    "bark": ((0.22, 0.17, 0.13), 0.9, 0, None, None),
    "palmbark": ((0.40, 0.34, 0.26), 0.9, 0, None, None),
    "leaf": ((0.18, 0.26, 0.10), 0.8, 0, None, None),
    "frond": ((0.20, 0.30, 0.11), 0.8, 0, None, None),
    "flower": ((0.80, 0.25, 0.10), 0.8, 0, None, None),
    "city": ((0.62, 0.60, 0.56), 0.9, 0, None, 12.0),
    "cityroof": ((0.45, 0.43, 0.40), 0.9, 0, None, 6.0),
    "hill": ((0.10, 0.11, 0.10), 1.0, 0, None, None),
    "farland": ((0.12, 0.12, 0.09), 1.0, 0, None, 40.0),
    "rail_glass": ((0.55, 0.65, 0.66), 0.05, 0, None, None),
    "cap_glass": ((0.70, 0.75, 0.75), 0.05, 0, None, None),
    "pane": ((0.03, 0.035, 0.04), 0.08, 0, None, None),       # window glass: the page draws rooms behind it
    "glow": ((1.0, 0.70, 0.42), 0.5, 0, (1.0, 0.70, 0.42), None),
    "strip": ((1.0, 0.82, 0.58), 0.5, 0, (1.0, 0.82, 0.58), None),
    "lamp": ((1.0, 0.80, 0.55), 0.5, 0, (1.0, 0.80, 0.55), None),
    "cool": ((0.85, 0.92, 1.0), 0.5, 0, (0.85, 0.92, 1.0), None),
}
_mats = {}


def material(name):
    if name in _mats:
        return _mats[name]
    c, r, m, e, _ = MAT[name]
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    p = mat.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*c, 1); p.inputs["Roughness"].default_value = r; p.inputs["Metallic"].default_value = m
    if e:
        p.inputs["Emission Color"].default_value = (*e, 1); p.inputs["Emission Strength"].default_value = 4.0
    _mats[name] = mat
    return mat


class Obj:
    def __init__(self, name):
        self.name, self.bm, self.mats = name, bmesh.new(), []
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.col = self.bm.loops.layers.float_color.new("Col")  # linear floats: the page reads them as numbers
        self.ex = self.bm.faces.layers.int.new("ex")
        self.M = Matrix.Identity(4)

    def mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _tag(self, verts, mat, col=(1, 1, 1, 1)):
        i = self.mi(mat)
        fs = {f for v in verts for f in v.link_faces}
        for f in fs:
            f.material_index = i
            for l in f.loops:
                l[self.col] = col
        return fs

    def box(self, x0, x1, y0, y1, z0, z1, mat, col=(1, 1, 1, 1)):
        if abs(x1 - x0) < 1e-4 or abs(y1 - y0) < 1e-4 or abs(z1 - z0) < 1e-4:
            return
        m = self.M @ Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @ Matrix.Diagonal((abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), 1))
        r = bmesh.ops.create_cube(self.bm, size=1, matrix=m)
        return self._tag(r["verts"], mat, col)

    def cyl(self, x, y, z0, z1, rad, mat, seg=12, cap=True, rad2=None, col=(1, 1, 1, 1)):
        m = self.M @ Matrix.Translation((x, y, (z0 + z1) / 2))
        r = bmesh.ops.create_cone(self.bm, cap_ends=cap, segments=seg, radius1=rad, radius2=rad if rad2 is None else rad2, depth=z1 - z0, matrix=m)
        return self._tag(r["verts"], mat, col)

    def hcyl(self, x, y, z, length, rad, mat, axis="x", seg=12):
        """a lying cylinder: wheels, pipes, rails"""
        rot = Matrix.Rotation(math.pi / 2, 4, "Y" if axis == "x" else "X")
        m = self.M @ Matrix.Translation((x, y, z)) @ rot
        r = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=seg, radius1=rad, radius2=rad, depth=length, matrix=m)
        return self._tag(r["verts"], mat)

    def ball(self, x, y, z, rad, mat, sz=1.0, sub=2):
        m = self.M @ Matrix.Translation((x, y, z)) @ Matrix.Diagonal((rad, rad, rad * sz, 1))
        r = bmesh.ops.create_icosphere(self.bm, subdivisions=sub, radius=1, matrix=m)
        fs = self._tag(r["verts"], mat)
        for f in fs:
            f.smooth = True
        return fs

    def poly(self, pts, mat, uvs=None, col=(1, 1, 1, 1)):
        vs = [self.bm.verts.new(self.M @ Vector(p)) for p in pts]
        f = self.bm.faces.new(vs)
        f.material_index = self.mi(mat)
        for k, l in enumerate(f.loops):
            l[self.col] = col
            if uvs:
                l[self.uv].uv = uvs[k]
        if uvs:
            f[self.ex] = 1
        return f

    def prism(self, bottom, top, mat, mats=None):
        """a solid from a bottom and a top outline with the same number of corners (car cabins, wedges)"""
        n = len(bottom)
        b = [self.bm.verts.new(self.M @ Vector(p)) for p in bottom]
        t = [self.bm.verts.new(self.M @ Vector(p)) for p in top]
        faces = [self.bm.faces.new(list(reversed(b))), self.bm.faces.new(t)]
        for i in range(n):
            j = (i + 1) % n
            faces.append(self.bm.faces.new((b[i], b[j], t[j], t[i])))
        for k, f in enumerate(faces):
            f.material_index = self.mi((mats or {}).get(k, mat))
            for l in f.loops:
                l[self.col] = (1, 1, 1, 1)
        return faces

    def mesh(self, verts, faces, mat, uvs=None, cols=None, smooth=False):
        """drops in a ready mesh (trees): verts already in world space"""
        vs = [self.bm.verts.new(self.M @ Vector(v)) for v in verts]
        i = self.mi(mat)
        for fi, fc in enumerate(faces):
            try:
                f = self.bm.faces.new([vs[k] for k in fc])
            except ValueError:
                continue
            f.material_index = i; f.smooth = smooth
            for l, k in zip(f.loops, fc):
                l[self.col] = cols[k] if cols is not None else (1, 1, 1, 1)
                if uvs is not None:
                    l[self.uv].uv = uvs[k]
            if uvs is not None:
                f[self.ex] = 1

    def make(self, bevel=0.0):
        """world-scale texture coordinates for every face not given its own, then the object"""
        self.bm.normal_update()
        for f in self.bm.faces:
            if f[self.ex]:
                continue
            tile = MAT[self.mats[f.material_index]][4] or 1.0
            n = f.normal; ax = max(range(3), key=lambda k: abs(n[k]))
            for l in f.loops:
                p = l.vert.co
                if ax == 2:
                    l[self.uv].uv = (p.x / tile, p.y / tile)
                elif ax == 0:
                    l[self.uv].uv = ((p.y if n.x > 0 else -p.y) / tile, p.z / tile)
                else:
                    l[self.uv].uv = ((-p.x if n.y > 0 else p.x) / tile, p.z / tile)
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me); self.bm.free()
        for m in self.mats:
            me.materials.append(material(m))
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        if bevel:
            mod = ob.modifiers.new("bevel", "BEVEL"); mod.width, mod.segments, mod.limit_method = bevel, 1, "ANGLE"
            mod.harden_normals = False
        return ob


class Face:
    """one side of the tower: u runs left to right as you face it, d is out from the wall, z is up"""

    def __init__(self, U, N, o):
        self.U, self.N, self.o = Vector(U), Vector(N), Vector(o)

    def at(self, u, z, d):
        return self.o + self.U * u + self.N * d + Vector((0, 0, z))

    def box(self, ob, u0, u1, z0, z1, d0, d1, mat, col=(1, 1, 1, 1)):
        a, b = self.at(u0, z0, d0), self.at(u1, z1, d1)
        return ob.box(min(a.x, b.x), max(a.x, b.x), min(a.y, b.y), max(a.y, b.y), z0, z1, mat, col)

    def pane(self, ob, u0, u1, z0, z1, d, col):
        """a window pane: picture corners 0..1 across it, its size in the second UV set (filled in by tower.py)"""
        p = [self.at(u0, z0, d), self.at(u1, z0, d), self.at(u1, z1, d), self.at(u0, z1, d)]
        f = ob.poly(p, "pane", uvs=[(0, 0), (1, 0), (1, 1), (0, 1)], col=col)
        return f, (u1 - u0, z1 - z0)

    def wall(self, ob, u0, u1, z0, z1, holes, d0, d1, mat):
        """a wall with rectangular holes (u0, u1, z0, z1) that do not overlap along u"""
        cuts = sorted({u0, u1, *[h[0] for h in holes], *[h[1] for h in holes]})
        cuts = [c for c in cuts if u0 <= c <= u1]
        for a, b in zip(cuts, cuts[1:]):
            m = (a + b) / 2
            hs = [h for h in holes if h[0] <= m <= h[1]]
            zs = [z0]
            for h in sorted(hs, key=lambda h: h[2]):
                zs += [h[2], h[3]]
            zs.append(z1)
            for k in range(0, len(zs), 2):
                if zs[k + 1] - zs[k] > 1e-3:
                    self.box(ob, a, b, zs[k], zs[k + 1], d0, d1, mat)
