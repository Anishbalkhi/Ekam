"""
The soft things in the house (cushions, pillows, bedding, throws), simulated as cloth.
Each piece is worked out once and kept in model/out/soft/<name>.npz, so house.py stays quick.

  blender --background --factory-startup --python model/soft.py -- [names]

Saved in the web page's axes: x right, y up, z towards the viewer, metres.
"""
import bpy, bmesh, os, sys, math, time
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "soft")
os.makedirs(OUT, exist_ok=True)
pick = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)


def obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def grid_box(w, d, h, step, crown=0.0):
    """A closed box of small squares; z up, standing on z = 0."""
    bm = bmesh.new()
    nx, ny, nz = max(2, round(w / step)), max(2, round(d / step)), max(1, round(h / step))
    seen = {}

    def v(i, j, k):
        if (i, j, k) not in seen:
            seen[i, j, k] = bm.verts.new(((i / nx - 0.5) * w, (j / ny - 0.5) * d, k / nz * h))
        return seen[i, j, k]
    q = lambda *a: bm.faces.new(a)
    for i in range(nx):
        for j in range(ny):
            q(v(i, j, 0), v(i, j + 1, 0), v(i + 1, j + 1, 0), v(i + 1, j, 0))
            q(v(i, j, nz), v(i + 1, j, nz), v(i + 1, j + 1, nz), v(i, j + 1, nz))
    for k in range(nz):
        for i in range(nx):
            q(v(i, 0, k), v(i + 1, 0, k), v(i + 1, 0, k + 1), v(i, 0, k + 1))
            q(v(i, ny, k), v(i, ny, k + 1), v(i + 1, ny, k + 1), v(i + 1, ny, k))
        for j in range(ny):
            q(v(0, j, k), v(0, j, k + 1), v(0, j + 1, k + 1), v(0, j + 1, k))
            q(v(nx, j, k), v(nx, j + 1, k), v(nx, j + 1, k + 1), v(nx, j, k + 1))
    return bm


def pillow_bm(w, d, step):
    """Two sheets sewn together round the edge."""
    bm = bmesh.new()
    nx, ny = round(w / step), round(d / step)
    r = np.random.default_rng(3)
    top, bot = {}, {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            x, y = (i / nx - 0.5) * w, (j / ny - 0.5) * d
            rim = i in (0, nx) or j in (0, ny)
            top[i, j] = bm.verts.new((x, y, 0 if rim else 0.012 + r.random() * 0.002))
            bot[i, j] = top[i, j] if rim else bm.verts.new((x, y, -0.012 - r.random() * 0.002))
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((top[i, j], top[i + 1, j], top[i + 1, j + 1], top[i, j + 1]))
            bm.faces.new((bot[i, j], bot[i, j + 1], bot[i + 1, j + 1], bot[i + 1, j]))
    return bm


def sheet_bm(w, d, step, z, x=0.0, y=0.0, jitter=0.004):
    bm = bmesh.new()
    nx, ny = round(w / step), round(d / step)
    r = np.random.default_rng(9)
    vs = [[bm.verts.new(((i / nx - 0.5) * w + x, (j / ny - 0.5) * d + y, z + r.random() * jitter)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
    return bm


def solid_box(x0, x1, y0, y1, z0, z1, thick=0.006, friction=40, bevel=0.03):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = ((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0))
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3, affect="EDGES", profile=0.5)
    return collider(obj("solid", bm), thick, friction)


def collider(o, thick=0.006, friction=40):
    o.modifiers.new("hit", "COLLISION")
    o.collision.thickness_outer = thick
    o.collision.thickness_inner = 0.05
    o.collision.cloth_friction = friction
    return o


def cloth(o, frames, stiff=15, bend=0.5, mass=0.3, pressure=0.0, shrink=0.0, gravity=1.0, selfhit=False, dist=0.006, damp=5, quality=7):
    m = o.modifiers.new("cloth", "CLOTH")
    s = m.settings
    s.quality = quality
    s.mass = mass
    s.tension_stiffness = s.compression_stiffness = stiff
    s.shear_stiffness = stiff * 0.5
    s.bending_stiffness = bend
    s.tension_damping = s.compression_damping = damp
    s.air_damping = 2
    s.shrink_min = shrink
    if pressure:
        s.use_pressure = True
        s.uniform_pressure_force = pressure
    s.effector_weights.gravity = gravity
    c = m.collision_settings
    c.distance_min = dist
    c.collision_quality = 3
    c.use_self_collision = selfhit
    c.self_distance_min = dist * 0.8
    m.point_cache.frame_start = 1
    m.point_cache.frame_end = frames
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, frames
    for f in range(1, frames + 1):
        sc.frame_set(f)
    return bake(o)


def bake(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = me
    return o


def with_mods(o, *mods):
    for kind, args in mods:
        m = o.modifiers.new(kind, kind)
        for k, v in args.items():
            setattr(m, k, v)
    return bake(o)


def save(o, name, floor=False):
    me = o.data
    v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3)
    if floor:
        v[:, 2] -= v[:, 2].min()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); tri = np.array([[x.index for x in f.verts] for f in bm.faces], np.int32); bm.free()
    np.savez_compressed(os.path.join(OUT, name + ".npz"), v=np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1), f=tri)
    lo, hi = v.min(0), v.max(0)
    print(f"SOFT {name}: {len(v)} verts {len(tri)} tris size {np.round(hi - lo, 3)} zmin {lo[2]:.3f}", flush=True)


def relax(o, n=2, f=0.4):
    return with_mods(o, ("SMOOTH", dict(factor=f, iterations=n)))


# ---------- the pieces ----------
def seat():      # a firm seat cushion, a little fuller in the middle
    o = obj("seat", grid_box(0.80, 0.74, 0.13, 0.026))
    solid_box(-0.6, 0.6, -0.6, 0.6, -0.2, -0.004, bevel=0)
    save(relax(cloth(o, 36, stiff=40, bend=6, mass=0.25, pressure=2.2, shrink=-0.012, gravity=0.6), 2), "seat", True)

def back():      # a softer back cushion, standing
    o = obj("back", grid_box(0.80, 0.10, 0.46, 0.026))
    solid_box(-0.6, 0.6, -0.6, 0.6, -0.2, -0.004, bevel=0)
    solid_box(-0.6, 0.6, 0.11, 0.3, -0.1, 0.8, bevel=0)
    save(relax(cloth(o, 40, stiff=26, bend=3, mass=0.3, pressure=3.6, shrink=-0.02, gravity=0.8), 2), "back", True)

def pillow():    # a square feather cushion
    save(relax(cloth(obj("p", pillow_bm(0.52, 0.52, 0.0145)), 46, stiff=22, bend=0.35, mass=0.2, pressure=7.5, shrink=-0.02, gravity=0), 1), "pillow")

def lumbar():
    save(relax(cloth(obj("p", pillow_bm(0.62, 0.36, 0.0145)), 46, stiff=22, bend=0.35, mass=0.2, pressure=7.5, shrink=-0.02, gravity=0), 1), "lumbar")

def bedpillow():
    o = obj("p", pillow_bm(0.76, 0.52, 0.018))
    save(relax(cloth(o, 46, stiff=18, bend=0.4, mass=0.25, pressure=6.5, shrink=-0.03, gravity=0), 1), "bedpillow")

def duvet():     # over a mattress 1.8 x 2.05 x 0.26, feet towards -y; pushed back at the head end
    solid_box(-0.90, 0.90, -1.03, 1.03, 0.0, 0.26, thick=0.012, bevel=0.05)
    solid_box(-1.02, 1.02, -1.14, 1.10, -0.3, 0.0, thick=0.008, bevel=0.02)
    o = obj("d", sheet_bm(2.52, 1.78, 0.03, 0.34, 0, -0.26, 0.02))
    o = cloth(o, 70, stiff=12, bend=2.2, mass=0.5, shrink=-0.035, dist=0.014, selfhit=False, quality=8)
    o = with_mods(o, ("SMOOTH", dict(factor=0.35, iterations=2)), ("SOLIDIFY", dict(thickness=0.035, offset=1.0)), ("SUBSURF", dict(levels=1)), ("DECIMATE", dict(ratio=0.32)))
    save(o, "duvet")

def bedthrow():  # a knitted throw across the foot of the bed
    solid_box(-0.95, 0.95, -1.08, 1.03, 0.0, 0.315, thick=0.012, bevel=0.07)
    solid_box(-1.02, 1.02, -1.14, 1.10, -0.3, 0.0, thick=0.008, bevel=0.02)
    o = obj("t", sheet_bm(2.44, 0.66, 0.022, 0.40, 0.04, -0.62, 0.03))
    o = cloth(o, 60, stiff=9, bend=2.4, mass=0.4, shrink=-0.012, dist=0.010)
    save(with_mods(o, ("SMOOTH", dict(factor=0.5, iterations=6)), ("SOLIDIFY", dict(thickness=0.014, offset=1.0))), "bedthrow")

def sofathrow():  # hangs over a sofa back 0.18 deep and 0.70 high, down on to the seat; the front of the sofa is -y
    solid_box(-0.8, 0.8, 0.0, 0.18, 0.0, 0.70, bevel=0.05, thick=0.008)
    solid_box(-0.8, 0.8, -0.24, 0.0, 0.0, 0.62, bevel=0.07, thick=0.008)
    solid_box(-0.8, 0.8, -0.9, -0.2, 0.0, 0.42, bevel=0.05, thick=0.008)
    o = obj("t", sheet_bm(0.62, 1.55, 0.02, 0.78, 0, -0.18, 0.03))
    o = cloth(o, 80, stiff=8, bend=1.8, mass=0.4, shrink=-0.012, dist=0.010)
    save(with_mods(o, ("SMOOTH", dict(factor=0.5, iterations=6)), ("SOLIDIFY", dict(thickness=0.012, offset=1.0))), "sofathrow")

def towel():     # over an edge 0.06 thick along x at z = 0
    solid_box(-0.6, 0.6, -0.03, 0.03, -0.6, 0.0, bevel=0.025, thick=0.006)
    o = obj("t", sheet_bm(0.46, 0.92, 0.018, 0.03, 0, -0.06, 0.01))
    o = cloth(o, 60, stiff=9, bend=0.8, mass=0.4, dist=0.008)
    save(with_mods(o, ("SMOOTH", dict(factor=0.3, iterations=1)), ("SOLIDIFY", dict(thickness=0.010, offset=1.0))), "towel")


for fn in (seat, back, pillow, lumbar, bedpillow, duvet, bedthrow, sofathrow, towel):
    if pick and fn.__name__ not in pick:
        continue
    clear(); t = time.time()
    try:
        fn()
    except Exception as e:
        import traceback; traceback.print_exc()
    print(f"   {time.time() - t:.1f} s", flush=True)
