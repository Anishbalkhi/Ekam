"""
The Vihighar tower for the first screen (31 Dec 2026): an illustration of a G+14 residential tower in Panvel
(the deck gives G+14, 1.5 acres, a distinctive elevation and capsule lifts; nothing else about its look is known,
so this is invented until Ekam sends drawings). Everything is made here from boxes, cylinders and spheres:
nothing downloaded. No arch or arch-like shape anywhere: every opening and frame is straight.

  blender -b --factory-startup --python model/tower.py      writes public/tower/tower.glb

Objects: "tower" (still), "capsule_a" / "capsule_b" (the glass lift cars, moved up and down by the page),
"site" (lawn, drive, wall, trees, lights). The page sets the look of each material by its name.
"""
import bpy, bmesh, math, random, os
from mathutils import Matrix, Vector

random.seed(14)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "tower", "tower.glb")

bpy.ops.wm.read_factory_settings(use_empty=True)

COL = {  # name: (base colour, roughness, metallic, emission colour or None)
    "stone": ((0.84, 0.80, 0.74), 0.7, 0.0, None),
    "stone_warm": ((0.42, 0.36, 0.31), 0.65, 0.0, None),
    "glass": ((0.05, 0.06, 0.07), 0.08, 0.0, None),
    "lit": ((1.0, 0.80, 0.55), 0.6, 0.0, (1.0, 0.72, 0.42)),
    "bronze": ((0.66, 0.53, 0.36), 0.35, 1.0, None),
    "rail_glass": ((0.6, 0.7, 0.72), 0.05, 0.0, None),
    "strip": ((1.0, 0.86, 0.62), 0.5, 0.0, (1.0, 0.82, 0.55)),
    "lawn": ((0.17, 0.22, 0.11), 0.95, 0.0, None),
    "paving": ((0.62, 0.58, 0.52), 0.85, 0.0, None),
    "leaf": ((0.13, 0.19, 0.09), 0.9, 0.0, None),
    "leaf_b": ((0.20, 0.25, 0.10), 0.9, 0.0, None),
    "trunk": ((0.20, 0.15, 0.11), 0.9, 0.0, None),
    "hedge": ((0.12, 0.17, 0.08), 0.9, 0.0, None),
    "lamp": ((1.0, 0.85, 0.6), 0.5, 0.0, (1.0, 0.8, 0.5)),
    "underside": ((0.30, 0.27, 0.24), 0.8, 0.0, None),
}
MATS = {}
for name, (c, r, m, e) in COL.items():
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    p = mat.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*c, 1)
    p.inputs["Roughness"].default_value = r
    p.inputs["Metallic"].default_value = m
    if e:
        p.inputs["Emission Color"].default_value = (*e, 1)
        p.inputs["Emission Strength"].default_value = 1.0
    MATS[name] = mat


class Obj:
    def __init__(self, name):
        self.name, self.bm, self.mats = name, bmesh.new(), []

    def _mi(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def _tag(self, geom, mat):
        i = self._mi(mat)
        for f in {f for v in geom for f in v.link_faces}:
            f.material_index = i

    def box(self, x0, x1, y0, y1, z0, z1, mat):
        """an axis-aligned box from its two corners"""
        m = Matrix.Translation(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) @ Matrix.Diagonal(
            (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), 1))
        r = bmesh.ops.create_cube(self.bm, size=1, matrix=m)
        self._tag(r["verts"], mat)

    def cyl(self, x, y, z0, z1, rad, mat, seg=24, cap=True):
        m = Matrix.Translation((x, y, (z0 + z1) / 2))
        r = bmesh.ops.create_cone(self.bm, cap_ends=cap, segments=seg, radius1=rad, radius2=rad,
                                  depth=z1 - z0, matrix=m)
        self._tag(r["verts"], mat)

    def ball(self, x, y, z, rad, sz, mat):
        m = Matrix.Translation((x, y, z)) @ Matrix.Diagonal((rad, rad, rad * sz, 1))
        r = bmesh.ops.create_icosphere(self.bm, subdivisions=2, radius=1, matrix=m)
        for v in r["verts"]:  # a little unevenness so no two crowns match
            v.co += Vector((random.uniform(-.08, .08), random.uniform(-.08, .08), random.uniform(-.08, .08))) * rad
        self._tag(r["verts"], mat)

    def make(self, bevel=0.0):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(MATS[m])
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        if bevel:
            mod = ob.modifiers.new("bevel", "BEVEL")
            mod.width, mod.segments, mod.limit_method = bevel, 1, "ANGLE"
        return ob


# ---------------- the tower ----------------
W, D = 30.0, 16.0           # footprint: across the front, front to back
X0, X1, Y0, Y1 = -W / 2, W / 2, -D / 2, D / 2
GF = 4.9                    # top of the ground (stilt and lobby) floor
FH = 3.15                   # floor to floor
FLOORS = 14
TOP = GF + FLOORS * FH      # 49.0
BAY = 3.0                   # lift bay half width

t = Obj("tower")

# plinth and the ground floor: columns, the lit lobby, the underside of the first floor
t.box(X0 - 4, X1 + 4, Y0 - 4, Y1 + 4, 0, 0.45, "stone_warm")
for x in [X0 + 0.35 + i * (W - 0.7) / 5 for i in range(6)]:
    for y in (Y0 + 0.35, 0, Y1 - 0.35):
        t.box(x - .35, x + .35, y - .35, y + .35, 0.45, GF, "stone")
t.box(-9, 9, -5, 5, 0.45, GF - 0.1, "glass")
for x in range(-8, 9, 2):  # the lobby's lit glass, bay by bay
    t.box(x - .9, x + .9, -5.02, -5.0, 0.6, GF - 0.4, "lit")
t.box(X0, X1, Y0, Y1, GF - 0.12, GF, "underside")
t.box(-6.5, 6.5, -12.5, Y0, 4.15, 4.45, "stone")          # entrance canopy, flat
t.box(-6.5, 6.5, -12.55, -12.45, 4.0, 4.45, "bronze")

# the body: dark glass, with white slab bands, piers and staggered balconies
t.box(X0, X1, Y0, Y1, GF, TOP, "glass")
front_piers = [x for x in [X0 + i * 3 for i in range(11)] if abs(x) > BAY + 0.1]
side_piers = [Y0 + i * 4 for i in range(5)]
for f in range(FLOORS + 1):
    z = GF + f * FH
    t.box(X0 - .25, X1 + .25, Y0 - .25, Y1 + .25, z, z + 0.32, "stone")  # the slab band (the last is the roof)
    if f == FLOORS:
        break
    zt = z + FH
    for y, s in ((Y0, -1), (Y1, 1)):
        for x in front_piers:
            t.box(x - .25, x + .25, y + s * .2, y - s * .2, z + .32, zt, "stone")
        # lit rooms, bay by bay
        for x in front_piers[:-1]:
            nx = x + 3
            if abs(nx) <= BAY + 0.1 or abs(x) <= BAY and x != front_piers[0]:
                continue
            if random.random() < 0.3:
                t.box(x + .3, nx - .3, y + s * .01, y + s * .02, z + .5, zt - .25, "lit")
    for x, s in ((X0, -1), (X1, 1)):
        for y in side_piers:
            t.box(x + s * .2, x - s * .2, y - .25, y + .25, z + .32, zt, "stone")
    # balconies: in each wing a 6 m balcony that swaps between the outer and inner half every floor
    for y, s in ((Y0, -1), (Y1, 1)):
        for wing in (-1, 1):
            cx = wing * (12 if f % 2 == 0 else 6.25)
            bx0, bx1 = cx - 2.85, cx + 2.85
            by0, by1 = y, y + s * 1.9
            t.box(bx0, bx1, by0, by1, z, z + 0.24, "stone")
            t.box(bx0, bx1, by1 - s * .02, by1, z + .24, z + 1.25, "rail_glass")
            for ex in (bx0, bx1):
                t.box(ex - .01, ex + .01, by0, by1, z + .24, z + 1.25, "rail_glass")
            t.box(bx0, bx1, by1 - s * .04, by1 + s * .02, z + 1.22, z + 1.28, "bronze")

# the sides: a band of bronze fins running the full height
for x, s in ((X0, -1), (X1, 1)):
    for i in range(9):
        y = -3.2 + i * 0.8
        t.box(x + s * .25, x + s * .75, y - .04, y + .04, GF, TOP + 1.2, "bronze")

# the lift bay: a tall white frame that stands out from the front and rises over the roof
FY = Y0 - 2.8
for sx in (-1, 1):
    t.box(sx * BAY, sx * (BAY + .6), FY, Y0, GF, TOP + 6, "stone")
    t.box(sx * (BAY - .02), sx * (BAY - .06), FY + .1, FY + .2, GF, TOP + 5, "strip")  # a champagne light line
t.box(-BAY - .6, BAY + .6, FY, Y0, TOP + 4.6, TOP + 6, "stone")
t.box(-BAY, BAY, FY + .1, FY + .2, TOP + 4.52, TOP + 4.58, "strip")
for x in (-1.5, 1.5):  # the lift rails
    for dx in (-1.15, 1.15):
        t.box(x + dx - .05, x + dx + .05, Y0 - 1.4, Y0 - 1.3, 0.45, TOP + 4.6, "bronze")

# the roof: parapet with a light line, plant rooms, a flat pergola
for (a, b, c, d) in ((X0, X1, Y0, Y0 + .25), (X0, X1, Y1 - .25, Y1), (X0, X0 + .25, Y0, Y1), (X1 - .25, X1, Y0, Y1)):
    t.box(a, b, c, d, TOP + .32, TOP + 1.4, "stone")
t.box(X0, X1, Y0 - .02, Y0 + .02, TOP + 1.4, TOP + 1.46, "strip")
t.box(-6, 6, 1, 7, TOP + .32, TOP + 4.2, "stone")
t.box(-11, -7, -2, 4, TOP + .32, TOP + 3.0, "stone")
for x in (7, 14):
    for y in (-6, 6):
        t.box(x - .12, x + .12, y - .12, y + .12, TOP + .32, TOP + 3.2, "bronze")
for i in range(13):
    x = 7 + i * (7 / 12)
    t.box(x - .05, x + .05, -6.2, 6.2, TOP + 3.2, TOP + 3.45, "bronze")
tower = t.make(bevel=0.03)

# ---------------- the capsule lifts ----------------
def capsule(name, x):
    c = Obj(name)
    y = Y0 - 1.35
    c.cyl(x, y, 0, 2.8, 1.05, "rail_glass", seg=32)
    c.cyl(x, y, 0.15, 2.65, 0.95, "lit", seg=24)
    c.cyl(x, y, -0.18, 0.05, 1.12, "bronze", seg=32)
    c.cyl(x, y, 2.75, 2.98, 1.12, "bronze", seg=32)
    return c.make()

capsule("capsule_a", -1.5)
capsule("capsule_b", 1.5)

# ---------------- the site: 1.5 acres, about 78 m square ----------------
s = Obj("site")
H = 39.0
s.box(-H, H, -H, H, -0.05, 0, "lawn")
s.box(-3.5, 3.5, -H, Y0 - 4, 0, 0.03, "paving")            # the drive
s.box(-14, 14, -24, Y0 - 4, 0, 0.03, "paving")              # the drop-off court
s.box(X0 - 7, X1 + 7, Y0 - 7, Y1 + 7, 0, 0.02, "paving")     # the walk round the tower
for (a, b, c, d) in ((-H, -4.5, -H, -H + .3), (4.5, H, -H, -H + .3), (-H, H, H - .3, H), (-H, -H + .3, -H, H), (H - .3, H, -H, H)):
    s.box(a, b, c, d, 0, 1.5, "stone_warm")
for gx in (-4.9, 4.9):
    s.box(gx - .4, gx + .4, -H - .1, -H + .7, 0, 2.6, "stone")
    s.box(gx - .3, gx + .3, -H, -H + .6, 2.6, 2.7, "lamp")
for y in [-H + 4 + i * 5 for i in range(4)]:                 # hedges and low lights along the drive
    for sx in (-1, 1):
        s.box(sx * 4.2, sx * 5.2, y - 2, y + 2, 0, 0.9, "hedge")
        s.cyl(sx * 3.9, y + 2.5, 0, 0.8, 0.09, "bronze", seg=8)
        s.cyl(sx * 3.9, y + 2.5, 0.8, 0.9, 0.11, "lamp", seg=8)

def clear(x, y):
    if abs(x) < X1 + 8.5 and abs(y) < Y1 + 8.5: return False   # the tower and its walk
    if abs(x) < 15.5 and -26 < y < Y0: return False           # the court
    if abs(x) < 6.5 and y < -20: return False                 # the drive and its hedges
    return abs(x) < H - 2.5 and abs(y) < H - 2.5

trees = 0
while trees < 56:
    x, y = random.uniform(-H, H), random.uniform(-H, H)
    if not clear(x, y): continue
    r = random.uniform(1.6, 2.8)
    h = random.uniform(2.0, 3.4)
    s.cyl(x, y, 0, h + r * .4, 0.16 + r * .03, "trunk", seg=6)
    s.ball(x, y, h + r * .9, r, random.uniform(1.0, 1.35), random.choice(("leaf", "leaf_b")))
    trees += 1
s.make()

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_apply=True, export_yup=True,
                          export_materials="EXPORT", export_cameras=False, export_lights=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7)
print("GLB", os.path.getsize(OUT) // 1024, "KB", sum(len(o.data.polygons) for o in bpy.data.objects), "faces")
