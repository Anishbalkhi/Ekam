"""
The tower on the first screen (31 Dec 2026, rebuilt the same day to look real): a G+14 residential tower in the
way Indian towers are built: plastered walls with framed windows and sunshades, AC units, drain pipes, a stair
core and service shafts at the back, a refuge floor, balconies in an uneven rhythm, a lift frame with two glass
capsule lifts, a working roof (tanks, solar panels, machine room), stilt parking and a lobby; round it a 1.5-acre
plot with real-looking trees and palms, cars, the road, neighbouring buildings and the hills. Its look is invented.
No arch or arch-like shape anywhere.

  blender -b --factory-startup --python model/tower.py        -> model/out/tower.blend (then model/towerbake.py)

Objects: tower, site, cars (light worked out in Blender and stored), windows (the page draws rooms behind each
pane), clear (glass railings), glow (lamps), trees, capsule_a, capsule_b, context (far, lit on the page), blocker
(fills the inside while light is worked out, never shipped).
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Matrix, Vector
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from twkit import Obj, Face, material
from plants import Tree

R = random.Random(14)
bpy.ops.wm.read_factory_settings(use_empty=True)

W, D = 30.0, 16.0
X0, X1, Y0, Y1 = -W / 2, W / 2, -D / 2, D / 2
PL = 0.45                     # plinth
GF = 5.0                      # first floor level
FH = 3.15
FLOORS = 14
TOP = GF + FLOORS * FH        # roof level, 49.1
REFUGE = 6                    # the 7th floor is the refuge floor
BAY = 3.0                     # lift bay half width
WALL = 0.25

tower, win, clear, glow, site, cars, trees, ctx, blocker = (Obj(n) for n in ("tower", "windows", "clear", "glow", "site", "cars", "trees", "context", "blocker"))
size_uv = win.bm.loops.layers.uv.new("Size")
LAMPS = []                    # (kind, location, extra) for the light bake

FRONT = Face((1, 0, 0), (0, -1, 0), (0, Y0, 0))
BACK = Face((-1, 0, 0), (0, 1, 0), (0, Y1, 0))
LEFT = Face((0, -1, 0), (-1, 0, 0), (X0, 0, 0))
RIGHT = Face((0, 1, 0), (1, 0, 0), (X1, 0, 0))

# ---------- who lives where: each flat is lit or dark, with its own lamp colour ----------
FLATS = {}


def flat(f, key):
    if (f, key) not in FLATS:
        on = R.random() < 0.55
        tone = R.choices([0.15, 0.45, 0.8, 0.97], [0.55, 0.25, 0.14, 0.06])[0]  # warm, neutral, cool, a TV's flicker
        FLATS[(f, key)] = (on, tone)
    return FLATS[(f, key)]


def window(face, u0, u1, z0, z1, f, key, kind="window", chajja=True, panels=2, sill=True):
    """a framed opening in a wall: frame, dividers, pane (with a room behind), sill, sunshade"""
    on, tone = flat(f, key)
    lit = 1.0 if (on and R.random() < 0.8) else 0.0
    curtain = R.choice([0.0, 0.15, 0.3, 0.5, 0.8, 1.0])
    seed = R.random()
    d = -0.16
    fr = 0.05
    face.box(tower, u0, u1, z0, z0 + fr, d - 0.03, d + 0.03, "alu")
    face.box(tower, u0, u1, z1 - fr, z1, d - 0.03, d + 0.03, "alu")
    face.box(tower, u0, u0 + fr, z0, z1, d - 0.03, d + 0.03, "alu")
    face.box(tower, u1 - fr, u1, z0, z1, d - 0.03, d + 0.03, "alu")
    for k in range(1, panels):
        u = u0 + (u1 - u0) * k / panels
        face.box(tower, u - 0.025, u + 0.025, z0, z1, d - 0.05, d + 0.02, "alu")
    if kind == "window" and z1 - z0 > 1.2:
        face.box(tower, u0, u1, z1 - 0.45, z1 - 0.41, d - 0.03, d + 0.03, "alu")   # the fixed top light
    room = {"window": 0.25, "door": 0.5, "lobby": 0.75, "small": 0.0}[kind]
    pf, sz = face.pane(win, u0 + fr, u1 - fr, z0 + fr, z1 - fr, d, (seed, lit * (0.25 + tone * 0.75), curtain, room))
    for l in pf.loops:
        l[size_uv].uv = sz
    if sill:
        face.box(tower, u0 - 0.05, u1 + 0.05, z0 - 0.06, z0, -0.02, 0.06, "band")
    if chajja:
        face.box(tower, u0 - 0.2, u1 + 0.2, z1 + 0.12, z1 + 0.2, 0.0, 0.5, "band")
    return lit


def railing(face, u0, u1, z, d0, d1, kind="glass"):
    """a balcony edge: a low kerb, then glass between bronze posts, or a grille of bars; returns on three sides"""
    face.box(tower, u0, u1, z, z + 0.14, d1 - 0.14, d1, "band")
    for (a, b, c, e) in ((u0, u1, d1 - 0.03, d1), (u0, u0 + 0.03, d0, d1), (u1 - 0.03, u1, d0, d1)):
        if kind == "glass":
            face.box(clear, a, b, z + 0.14, z + 1.05, c, e, "rail_glass")
        else:
            span = (b - a) if (b - a) > 0.1 else (e - c)
            n = max(2, int(span / 0.12))
            for k in range(n + 1):
                t = k / n
                if (b - a) > 0.1:
                    u = a + (b - a) * t; face.box(tower, u - 0.012, u + 0.012, z + 0.14, z + 1.05, c, e, "steel")
                else:
                    dd = c + (e - c) * t; face.box(tower, a, b, z + 0.14, z + 1.05, dd - 0.012, dd + 0.012, "steel")
    face.box(tower, u0, u1, z + 1.03, z + 1.09, d1 - 0.05, d1 + 0.01, "bronze" if kind == "glass" else "steel")
    face.box(tower, u0, u0 + 0.05, z + 1.03, z + 1.09, d0, d1, "bronze" if kind == "glass" else "steel")
    face.box(tower, u1 - 0.05, u1, z + 1.03, z + 1.09, d0, d1, "bronze" if kind == "glass" else "steel")
    if kind == "glass":
        n = max(1, round((u1 - u0) / 1.2))
        for k in range(n + 1):
            u = u0 + (u1 - u0) * k / n
            face.box(tower, u - 0.025, u + 0.025, z + 0.14, z + 1.05, d1 - 0.05, d1 + 0.01, "bronze")


def balcony_things(face, u0, u1, z, d1):
    """what people keep on a balcony: pots, chairs, a table; sometimes nothing"""
    pick = R.random()
    if pick < 0.35:
        for k in range(R.randint(2, 4)):
            u = R.uniform(u0 + 0.3, u1 - 0.3); dd = d1 - R.uniform(0.25, 0.45)
            p = face.at(u, z, dd); r = R.uniform(0.15, 0.24)
            tower.cyl(p.x, p.y, z + 0.0, z + r * 1.6, r, "pot", seg=10, rad2=r * 1.15)
            shrub(p.x, p.y, z + r * 1.4, R.uniform(0.5, 0.9))
    elif pick < 0.6:
        u = R.uniform(u0 + 0.8, u1 - 1.4)
        for du in (0, 0.9):
            p = face.at(u + du, z, d1 * 0.5)
            tower.box(p.x - 0.25, p.x + 0.25, p.y - 0.25, p.y + 0.25, z + 0.42, z + 0.47, "wood")
            tower.box(p.x - 0.25, p.x + 0.25, p.y - 0.27, p.y - 0.22, z + 0.42, z + 0.9, "wood") if face is FRONT else None
            for sx in (-0.22, 0.22):
                for sy in (-0.22, 0.22):
                    tower.box(p.x + sx - 0.02, p.x + sx + 0.02, p.y + sy - 0.02, p.y + sy + 0.02, z, z + 0.42, "steel")
        p = face.at(u + 0.45, z, d1 * 0.5)
        tower.cyl(p.x, p.y, z + 0.5, z + 0.53, 0.28, "wood", seg=14)
        tower.cyl(p.x, p.y, z, z + 0.5, 0.03, "steel", seg=6)


# ---------- leaves for pots, shrubs and hedges: small trees out of the same generator ----------
TEMPL = {}


def template(kind, seed):
    key = (kind, seed)
    if key in TEMPL:
        return TEMPL[key]
    if kind == "shrub":
        t = Tree(seed, height=1.2, stems=3, first=0.1, spread=1.2, levels=1, spray=0.5, thick=2.5, girth=0.02, sides=4, twigs=5)
    elif kind == "ashoka":
        t = Tree(seed, height=10.5, stems=1, first=0.06, spread=0.3, droop=0.3, levels=1, spray=1.15, thick=1.9, girth=0.011, sides=5, twigs=10)
    elif kind == "gulmohar":
        t = Tree(seed, height=7.5, stems=1, first=0.4, spread=1.35, droop=0.04, levels=2, spray=1.0, thick=0.8, girth=0.017, sides=5, twigs=5)
    else:  # neem-like round tree
        t = Tree(seed, height=8.0, stems=1, first=0.3, spread=1.0, levels=2, spray=1.0, thick=1.0, girth=0.015, sides=5, twigs=5)
    P, T, N, C, Fc = t.cards()
    TEMPL[key] = (np.array(t.v), [tuple(f) for f in t.f], np.array(t.uv), P, T, C, [tuple(f) for f in Fc], t.h)
    return TEMPL[key]


def yup(a):
    """the tree generator works with y up; Blender has z up"""
    a = np.asarray(a, float)
    return np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1)


def plant(kind, x, y, z=0.0, scale=1.0, seed=None, flowers=False):
    seed = seed if seed is not None else R.randint(0, 5)
    v, f, uv, P, T, C, Fc, h = template(kind, seed)
    rot = R.uniform(0, 6.283); c, s = math.cos(rot), math.sin(rot)
    def place(a):
        a = yup(a) * scale
        return np.stack([a[:, 0] * c - a[:, 1] * s + x, a[:, 0] * s + a[:, 1] * c + y, a[:, 2] + z], 1)
    if len(v) and kind != "shrub":
        keep = f[:110] if kind == "ashoka" else f        # an ashoka's crown hides its branches: only the trunk is kept
        trees.mesh(place(v), keep, "bark", uvs=[(a, b * 0.3) for a, b in uv])
    tint = [(cc, 1.0 if (flowers and R.random() < 0.45) else 0.0, min(1.0, max(0.0, (p[1] / h))), 1) for cc, p in zip(C, P)]
    trees.mesh(place(P), Fc, "leaf", uvs=[tuple(t) for t in T], cols=tint)


def shrub(x, y, z, size):
    plant("shrub", x, y, z, scale=size)


def palm(x, y, height=None):
    """a coconut palm: a leaning, ringed trunk and a crown of drooping fronds"""
    h = height or R.uniform(8, 12); lean = R.uniform(0.04, 0.12); a = R.uniform(0, 6.283)
    pts = []
    for k in range(13):
        t = k / 12
        pts.append(Vector((x + math.cos(a) * lean * h * t * t, y + math.sin(a) * lean * h * t * t, h * t)))
    for k in range(12):
        r = 0.2 - 0.06 * k / 12
        trees.cyl(pts[k].x, pts[k].y, pts[k].z, pts[k + 1].z + 0.02, r, "palmbark", seg=8, rad2=r * 0.97)
    top = pts[-1]
    trees.ball(top.x, top.y, top.z - 0.1, 0.32, "palmbark", sz=1.2, sub=1)
    for k in range(5):
        b = k * 1.26
        trees.ball(top.x + math.cos(b) * 0.3, top.y + math.sin(b) * 0.3, top.z - 0.35, 0.13, "wood", sub=1)
    n = R.randint(13, 17)
    for k in range(n):
        b = 6.283 * k / n + R.uniform(-0.15, 0.15); up = R.uniform(0.15, 0.9); L = R.uniform(3.4, 4.6); wdt = 1.3
        dx, dy = math.cos(b), math.sin(b); sx, sy = -dy, dx
        V, UV, F, COL = [], [], [], []
        seg = 6
        for i in range(seg + 1):
            t = i / seg
            reach = L * t; drop = (t * t) * L * (0.75 - up * 0.45) - t * L * up * 0.55
            cx, cy, cz = top.x + dx * reach * 0.95, top.y + dy * reach * 0.95, top.z - drop
            for side in (-1, 1):
                ww = wdt * 0.5 * (math.sin(math.pi * min(1, t * 1.1 + 0.05)) ** 0.6)
                V.append((cx + sx * ww * side, cy + sy * ww * side, cz - ww * 0.25))
                UV.append(((side + 1) / 2, 1 - t)); COL.append((0.9, 0, min(1, 0.6 + t * 0.4), 1))
        for i in range(seg):
            a0 = i * 2
            F.append((a0, a0 + 1, a0 + 3, a0 + 2))
        trees.mesh(V, F, "frond", uvs=UV, cols=COL)


# =====================================================================================================
# the body of the tower, floor by floor
# =====================================================================================================
blocker.box(X0 + 0.3, X1 - 0.3, Y0 + 0.3, Y1 - 0.3, GF, TOP, "inner")

# front balcony rhythm per floor and wing: L = living-room balcony, B = bedroom balcony, W = one long deck
PATTERN = {}
seq = ["L", "B", "L", "L", "B", "W", "B", "L", "B", "B", "L", "W", "L", "B"]
for f in range(FLOORS):
    PATTERN[(f, 1)] = seq[f]
    PATTERN[(f, -1)] = seq[(f + 3) % FLOORS]

for f in range(FLOORS + 1):
    z = GF + f * FH
    # slab bands round all four sides, proud of the wall, and the roof's own band
    for face, half in ((FRONT, W / 2), (BACK, W / 2), (LEFT, D / 2), (RIGHT, D / 2)):
        face.box(tower, -half - 0.06, half + 0.06, z - 0.02, z + 0.3, -0.05, 0.06, "band")
    if f == FLOORS:
        break
    zf = z + 0.3                # the floor of this storey
    zt = z + FH                 # the next band

    # ---------------- front: two wings either side of the lift bay ----------------
    for wing in (1, -1):
        U = lambda u: u * wing
        if f == REFUGE:
            # the refuge floor: open behind a railing, the flats' wall pulled back
            FRONT.box(tower, min(U(3.6), U(15)), max(U(3.6), U(15)), zf, zt - 0.02, -1.8, -1.6, "inner")
            for u in (3.6, 9.4, 14.75):
                FRONT.box(tower, min(U(u), U(u + 0.25)), max(U(u), U(u + 0.25)), zf, zt, -0.25, 0, "plaster")
            FRONT.box(tower, min(U(3.6), U(15)), max(U(3.6), U(15)), zt - 0.45, zt, -0.25, 0, "plaster")
            FRONT.box(tower, min(U(3.6), U(15)), max(U(3.6), U(15)), zt - 0.47, zt - 0.45, -1.8, 0, "soffit")
            for a, b in ((3.85, 9.4), (9.65, 14.75)):
                railing(FRONT, min(U(a), U(b)), max(U(a), U(b)), zf - 0.02, -0.4, -0.05, kind="bars")
            continue
        pat = PATTERN[(f, wing)]
        holes, balconies = [], []
        if pat in ("L", "W"):
            holes.append((4.4, 9.0, zf + 0.02, zf + 2.4, "door", "L"))
            balconies.append((3.85, 9.55 if pat == "L" else 14.85, 1.85))
        else:
            holes.append((5.0, 8.4, zf + 0.85, zf + 2.4, "window", "L"))
        if pat in ("B", "W"):
            holes.append((10.4, 14.2, zf + 0.02, zf + 2.4, "door", "B"))
            if pat == "B":
                balconies.append((9.75, 14.85, 1.6))
        else:
            holes.append((11.0, 13.6, zf + 0.75, zf + 2.2, "window", "B"))
        hs = [(min(U(a), U(b)), max(U(a), U(b)), c, e) for a, b, c, e, _, _ in holes]
        FRONT.wall(tower, min(U(3.6), U(15)), max(U(3.6), U(15)), zf - 0.02, zt - 0.02, hs, -WALL, 0, "plaster")
        for (a, b, c, e, kind, room), h in zip(holes, hs):
            covered = any(b0 <= a and b <= b1 for b0, b1, _ in balconies)
            window(FRONT, h[0], h[1], h[2], h[3], f, ("F", wing), kind=kind, chajja=not covered, panels=3 if kind == "door" else 2, sill=kind == "window")
        for b0, b1, depth in balconies:
            depth += (0.0, 0.3, -0.25, 0.15)[(f + (wing > 0)) % 4]          # not every slab sticks out the same
            u0, u1 = min(U(b0), U(b1)), max(U(b0), U(b1))
            FRONT.box(tower, u0, u1, z - 0.02, zf, 0, depth, "band")
            FRONT.box(tower, u0, u1, z - 0.06, z - 0.02, 0.0, depth - 0.02, "soffit")
            FRONT.box(tower, u0, u1, z - 0.12, z - 0.06, depth - 0.06, depth - 0.02, "band")   # the drip lip under the edge
            railing(FRONT, u0, u1, zf, 0, depth)
            balcony_things(FRONT, u0, u1, zf, depth)
            if R.random() < 0.22:                                              # a bamboo blind, rolled part way down
                drop = R.uniform(0.4, 1.9)
                FRONT.box(tower, u0 + 0.15, u1 - 0.15, zt - 0.08 - drop, zt - 0.08, depth - 0.12, depth - 0.09, R.choice(["wood", "cloth_c", "pot"]))
                FRONT.box(tower, u0 + 0.15, u1 - 0.15, zt - 0.22, zt - 0.08, depth - 0.16, depth - 0.05, "wood")
            if R.random() < 0.15:                                              # a cycle or boxes stood at the end
                p = FRONT.at(u1 - 0.5, zf, depth - 0.4)
                tower.box(p.x - 0.25, p.x + 0.25, p.y - 0.2, p.y + 0.2, zf, zf + R.uniform(0.3, 0.7), R.choice(["cloth_c", "pot", "ac"]))

    # the lift bay: plain wall with a landing door behind each capsule
    holes = [(-2.2, -0.8, zf, zf + 2.2), (0.8, 2.2, zf, zf + 2.2)]
    FRONT.wall(tower, -3.6, 3.6, zf - 0.02, zt - 0.02, holes, -WALL, 0, "plaster")
    for a, b, _, _ in holes:
        FRONT.box(tower, a - 0.08, b + 0.08, zf, zf + 2.3, 0, 0.05, "bronze")
        FRONT.box(tower, a, (a + b) / 2 - 0.005, zf, zf + 2.2, -0.1, -0.05, "door")
        FRONT.box(tower, (a + b) / 2 + 0.005, b, zf, zf + 2.2, -0.1, -0.05, "door")

    # ---------------- the sides: bedroom windows, a band of fins, AC ledges, drain pipes ----------------
    for face in (LEFT, RIGHT):
        key = ("S", face is LEFT)
        holes = [(-6.2, -4.4, zf + 0.75, zf + 2.2), (4.4, 6.2, zf + 0.75, zf + 2.2), (-1.9, -1.3, zf + 0.3, zf + 2.4), (1.3, 1.9, zf + 0.3, zf + 2.4)]
        face.wall(tower, -8, 8, zf - 0.02, zt - 0.02, holes, -WALL, 0, "plaster")
        for a, b, c, e in holes:
            narrow = b - a < 1
            window(face, a, b, c, e, f, key, kind="small" if narrow else "window", chajja=not narrow, panels=1 if narrow else 2, sill=not narrow)
        for side in (-1, 1):
            u0, u1 = sorted((side * 6.6, side * 7.85))
            face.box(tower, u0, u1, zf - 0.02, zf + 0.1, 0, 0.75, "band")
            if R.random() < 0.55:      # a screen of bronze louvres in front of the AC units
                for k in range(9):
                    zz = zf + 0.15 + k * 0.13
                    face.box(tower, u0, u1, zz, zz + 0.05, 0.66, 0.74, "bronze")
            else:                      # or the units themselves, as they are on most Indian towers
                p = face.at((u0 + u1) / 2, 0, 0.4)
                n = face.N
                if abs(n.x) > 0.5:
                    tower.box(p.x - 0.15, p.x + 0.15, p.y - 0.42, p.y + 0.42, zf + 0.1, zf + 0.7, "ac")
                    tower.hcyl(p.x + n.x * 0.16, p.y, zf + 0.4, 0.02, 0.22, "grille", axis="x", seg=14)
                else:
                    tower.box(p.x - 0.42, p.x + 0.42, p.y - 0.15, p.y + 0.15, zf + 0.1, zf + 0.7, "ac")
                    tower.hcyl(p.x, p.y + n.y * 0.16, zf + 0.4, 0.02, 0.22, "grille", axis="y", seg=14)

    # ---------------- the back: stair core, service shafts, kitchens, utility balconies ----------------
    BACK.box(tower, -1.8, 1.8, zf - 0.02, zt - 0.02, 0, 0.35, "plaster")
    for k in range(6):                          # louvres where the stair turns, half a floor up
        zz = zf + 1.35 + k * 0.17
        BACK.box(tower, -0.7, 0.7, zz, zz + 0.06, 0.3, 0.4, "grille")
    for wing in (1, -1):
        U = lambda u: u * wing
        # the shaft: a slot in the wall with the pipes in it
        a, b = sorted((U(3.0), U(4.2)))
        BACK.box(tower, a, b, zf - 0.02, zt - 0.02, -0.65, -0.6, "inner")
        for k, pu in enumerate((0.25, 0.55, 0.9)):
            p = BACK.at(a + pu, 0, -0.35)
            tower.cyl(p.x, p.y, zf - 0.32, zt, 0.05 + 0.02 * (k == 1), "pvc", seg=8)
        holes = [(5.0, 6.4, zf + 1.0, zf + 2.1, "window"), (10.5, 12.5, zf + 0.75, zf + 2.2, "window"), (13.3, 14.0, zf + 1.7, zf + 2.3, "small")]
        util = (6.8, 9.6)
        hs = [(min(U(h[0]), U(h[1])), max(U(h[0]), U(h[1])), h[2], h[3]) for h in holes]
        hs.append((min(U(util[0] + 0.3), U(util[1] - 0.3)), max(U(util[0] + 0.3), U(util[1] - 0.3)), zf + 0.02, zf + 2.3))
        pieces = [(min(U(1.8), U(3.0)), max(U(1.8), U(3.0))), (min(U(4.2), U(15)), max(U(4.2), U(15)))]
        for p0, p1 in pieces:
            BACK.wall(tower, p0, p1, zf - 0.02, zt - 0.02, [h for h in hs if p0 <= h[0] and h[1] <= p1], -WALL, 0, "plaster")
        for (a0, b0, c0, e0, kind), h in zip(holes, hs):
            window(BACK, h[0], h[1], h[2], h[3], f, ("B", wing), kind=kind, chajja=kind == "window", panels=1 if kind == "small" else 2)
        u0, u1 = hs[-1][0], hs[-1][1]
        window(BACK, u0, u1, zf + 0.02, zf + 2.3, f, ("B", wing), kind="door", chajja=False, panels=2, sill=False)
        uu0, uu1 = min(U(util[0]), U(util[1])), max(U(util[0]), U(util[1]))
        BACK.box(tower, uu0, uu1, z - 0.02, zf, 0, 1.1, "band")
        railing(BACK, uu0, uu1, zf, 0, 1.1, kind="bars")
        if R.random() < 0.6:                   # washing out to dry
            for k in range(R.randint(2, 5)):
                u = R.uniform(uu0 + 0.2, uu1 - 0.5); wdt = R.uniform(0.3, 0.8); hh = R.uniform(0.4, 0.9)
                BACK.box(tower, u, u + wdt, zf + 1.95 - hh, zf + 1.95, 0.55, 0.57, R.choice(["cloth_a", "cloth_b", "cloth_c", "cloth_d", "cloth_c"]))
            BACK.box(tower, uu0, uu1, zf + 1.95, zf + 1.97, 0.54, 0.58, "steel")

# the fins on both sides: thick bronze blades over the full height, with a cap and a foot
for face in (LEFT, RIGHT):
    for k in range(9):
        u = -3.2 + k * 0.8
        face.box(tower, u - 0.06, u + 0.06, GF, TOP + 1.3, 0.12, 0.72 - 0.06 * (k % 2), "bronze")
    face.box(tower, -3.4, 3.4, TOP + 1.3, TOP + 1.42, 0.05, 0.78, "bronze")
    face.box(tower, -3.4, 3.4, GF - 0.12, GF, 0.05, 0.78, "bronze")
    # drain pipes at the corners, held by a bracket at every floor
    for side in (-1, 1):
        p = face.at(side * 7.92, 0, 0.12)
        tower.cyl(p.x, p.y, PL, TOP + 0.6, 0.055, "pvc", seg=8)
        for f in range(FLOORS + 1):
            q = face.at(side * 7.92, 0, 0.05)
            tower.box(min(p.x, q.x) - 0.06, max(p.x, q.x) + 0.06, min(p.y, q.y) - 0.06, max(p.y, q.y) + 0.06, GF + f * FH - 0.4, GF + f * FH - 0.34, "steel")

# =====================================================================================================
# the lift frame and the capsules
# =====================================================================================================
FD = 2.8
for sx in (-1, 1):
    u0, u1 = sorted((sx * 3.0, sx * 3.6))
    FRONT.box(tower, u0, u1, PL, TOP + 6.0, 0, FD - 0.06, "plaster")
    # the outer face in three strips with dark grooves between them
    for a, b in ((0.0, 0.17), (0.215, 0.385), (0.43, 0.6)):
        ua, ub = sorted((sx * (3.0 + a), sx * (3.0 + b)))
        FRONT.box(tower, ua, ub, PL, TOP + 6.0, FD - 0.06, FD, "plaster")
    # a line of light down the inner face
    ui = sx * 3.0
    FRONT.box(glow, min(ui, ui - sx * 0.02), max(ui, ui - sx * 0.02), GF, TOP + 4.5, FD - 0.5, FD - 0.38, "strip")
FRONT.box(tower, -3.6, 3.6, TOP + 4.6, TOP + 6.0, 0, FD, "plaster")
FRONT.box(glow, -3.0, 3.0, TOP + 4.56, TOP + 4.6, FD - 0.5, FD - 0.38, "strip")
FRONT.box(tower, -3.0, 3.0, TOP + 0.3, TOP + 4.6, -4.0, 0, "plaster")          # the lift machine room
p = FRONT.at(0, 0, FD / 2)
tower.cyl(p.x, p.y, TOP + 6.0, TOP + 9.5, 0.035, "steel", seg=6)                  # lightning conductor
for k in range(4):
    a = k * 1.571
    tower.cyl(p.x + math.cos(a) * 0.12, p.y + math.sin(a) * 0.12, TOP + 9.3, TOP + 9.8, 0.012, "steel", seg=4)
for cx in (-1.5, 1.5):
    for du in (-1.42, 1.42):
        q = FRONT.at(cx + du, 0, 1.4)
        tower.cyl(q.x, q.y, PL, TOP + 4.6, 0.07, "steel", seg=8)
        for f in range(FLOORS + 1):
            zz = GF + f * FH + 0.1
            FRONT.box(tower, cx + du - 0.04, cx + du + 0.04, zz, zz + 0.08, 0, 1.4, "steel")


def capsule(name, x):
    c = Obj(name); y = Y0 - 1.4; R0 = 1.12
    c.cyl(x, y, 0, 0.18, R0 + 0.06, "bronze", seg=40)
    c.cyl(x, y, 2.82, 3.0, R0 + 0.06, "bronze", seg=40)
    c.cyl(x, y, 0.18, 2.82, R0, "cap_glass", seg=40, cap=False)
    c.cyl(x, y, 0.18, 0.2, R0 - 0.15, "glow", seg=24)                 # a lit floor
    c.cyl(x, y, 2.78, 2.82, R0 - 0.25, "glow", seg=24)                # and ceiling
    c.cyl(x, y, 0.2, 2.78, R0 - 0.2, "glow", seg=24, cap=False)       # the back half reads as the lit car
    for k in range(8):
        a = k * 0.785 + 0.39
        c.cyl(x + math.cos(a) * R0, y + math.sin(a) * R0, 0.18, 2.82, 0.025, "bronze", seg=6)
    c.box(x - 0.6, x + 0.6, y + 0.9, y + 1.15, 0.2, 2.6, "door")       # the car's own doors, at the back
    return c.make()


# =====================================================================================================
# the roof
# =====================================================================================================
for face, half in ((FRONT, W / 2), (BACK, W / 2), (LEFT, D / 2), (RIGHT, D / 2)):
    face.box(tower, -half, half, TOP + 0.3, TOP + 1.35, -0.25, 0, "plaster")
    face.box(tower, -half - 0.04, half + 0.04, TOP + 1.35, TOP + 1.42, -0.3, 0.05, "band")       # the coping
tower.box(X0 + 0.25, X1 - 0.25, Y0 + 0.25, Y1 - 0.25, TOP + 0.3, TOP + 0.34, "roof")
tower.box(-1.8, 1.8, Y1 - 4.5, Y1 + 0.35, TOP + 0.3, TOP + 3.3, "plaster")                     # stair head room
tower.box(-0.5, 0.5, Y1 - 4.53, Y1 - 4.5, TOP + 0.34, TOP + 2.4, "door")
# the overhead tank: concrete, on its own legs
TK = 3.4                                                  # the tank stands high, as Indian overhead tanks do
tower.box(-9.5, -4.5, 0.5, 5.5, TOP + TK, TOP + TK + 2.2, "tank")
tower.box(-9.6, -4.4, 0.4, 5.6, TOP + TK + 2.2, TOP + TK + 2.32, "band")
for lx in (-9.3, -4.7):
    for ly in (0.7, 5.3):
        tower.box(lx - 0.22, lx + 0.22, ly - 0.22, ly + 0.22, TOP + 0.34, TOP + TK, "tank")
for zz in (TOP + 1.4, TOP + 2.6):
    tower.box(-9.4, -4.6, 0.62, 0.78, zz, zz + 0.2, "tank"); tower.box(-9.4, -4.6, 5.22, 5.38, zz, zz + 0.2, "tank")
for k in range(12):                                      # the ladder up its side
    tower.box(-9.62, -9.58, 2.6, 3.2, TOP + 0.6 + k * 0.4, TOP + 0.64 + k * 0.4, "steel")
tower.box(-7.2, -6.6, 2.7, 3.3, TOP + TK + 2.32, TOP + TK + 2.6, "steel")
# dish antennas and aerials on the parapet
for x, y, a in ((12.5, -7.4, 0.4), (13.6, -7.4, 0.9), (-13.0, 7.4, 2.6), (2.5, 7.4, 3.0), (14.6, 2.0, 1.6)):
    tower.cyl(x, y, TOP + 1.42, TOP + 2.3, 0.025, "steel", seg=6)
    tower.M = Matrix.Translation((x, y, TOP + 2.3)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(1.2, 4, "Y")
    tower.cyl(0, 0, -0.06, 0.06, 0.32, "ac", seg=14, rad2=0.12)
    tower.M = Matrix.Identity(4)
for x, y in ((10.0, 6.8), (-2.5, -6.8), (6.0, 6.8)):
    tower.cyl(x, y, TOP + 1.42, TOP + 4.5, 0.02, "steel", seg=4)
    for k in range(4):
        tower.box(x - 0.5 + k * 0.08, x - 0.46 + k * 0.08, y - 0.01, y + 0.01, TOP + 3.6 + k * 0.2, TOP + 3.62 + k * 0.2, "steel")
for k in range(3):
    tower.cyl(10.8 + k * 1.3, 4.8, TOP + 0.34, TOP + 1.7, 0.55, "black", seg=16)                    # small black tanks
# solar panels, tilted to the south (the back of the tower here)
for row in range(3):
    for col in range(6):
        cx, cy = 5.2 + col * 1.15, -5.6 + row * 2.4
        tower.M = Matrix.Translation((cx, cy, TOP + 1.05)) @ Matrix.Rotation(math.radians(-18), 4, "X")
        tower.box(-0.52, 0.52, -1.0, 1.0, -0.03, 0.03, "solar")
        tower.M = Matrix.Identity(4)
        tower.box(cx - 0.03, cx + 0.03, cy - 0.7, cy - 0.64, TOP + 0.34, TOP + 0.8, "steel")
        tower.box(cx - 0.03, cx + 0.03, cy + 0.64, cy + 0.7, TOP + 0.34, TOP + 1.3, "steel")
# pergola over the terrace corner
for x in (-14, -9.5):
    for y in (-6.5, -1.5):
        tower.box(x - 0.1, x + 0.1, y - 0.1, y + 0.1, TOP + 0.34, TOP + 3.0, "bronze")
for k in range(16):
    x = -14.2 + k * 0.32
    tower.box(x - 0.04, x + 0.04, -6.8, -1.2, TOP + 3.0, TOP + 3.22, "bronze")
for y in (-6.5, -1.5):
    tower.box(-14.3, -9.3, y - 0.07, y + 0.07, TOP + 2.88, TOP + 3.0, "bronze")
# vents on the machine room
for k in range(3):
    FRONT.box(tower, -2.4 + k * 1.8, -1.6 + k * 1.8, TOP + 2.8, TOP + 3.6, -4.05, -4.0, "grille")

# =====================================================================================================
# the ground floor: plinth, steps, stilts, parking, lobby, canopy
# =====================================================================================================
PX0, PX1, PY0, PY1 = X0 - 6, X1 + 6, Y0 - 6, Y1 + 5
site.box(PX0, PX1, PY0, PY1, 0, PL - 0.03, "stone")
site.box(PX0 + 0.02, PX1 - 0.02, PY0 + 0.02, PY1 - 0.02, PL - 0.03, PL, "paver")
site.box(PX0 - 0.01, PX1 + 0.01, PY0 - 0.01, PY1 + 0.01, 0, 0.08, "grille")                    # a dark skirting
for k in range(3):                                                                              # front steps
    site.box(-5, 5, PY0 - 0.36 * (k + 1), PY0 - 0.36 * k, 0, PL - 0.15 * (k + 1) + 0.15, "stone")
site.prism([(6, PY0 - 4, 0), (8, PY0 - 4, 0), (8, PY0, 0), (6, PY0, 0)], [(6, PY0 - 4, 0.02), (8, PY0 - 4, 0.02), (8, PY0, PL), (6, PY0, PL)], "paver")
for x in (5.95, 8.05):
    for k in range(5):
        t = k / 4
        site.cyl(x, PY0 - 4 + 4 * t, 0, PL * t + 0.95, 0.025, "steel", seg=6)
    site.M = Matrix.Translation((x, PY0 - 2, PL / 2 + 0.95)) @ Matrix.Rotation(math.atan2(PL, 4), 4, "X")
    site.box(-0.03, 0.03, -2.02, 2.02, -0.03, 0.03, "steel")
    site.M = Matrix.Identity(4)
# stilts
for x in (-15, -9, -3, 3, 9, 15):
    for y in (-7.7, -2.6, 2.6, 7.7):
        if abs(x) == 3 and y < 0:
            continue
        tower.box(x - 0.45, x + 0.45, y - 0.3, y + 0.3, PL, GF - 0.45, "stone")
tower.box(X0, X1, Y0, Y1, GF - 0.3, GF - 0.02, "soffit")
for x in (-15, -9, -3, 3, 9, 15):
    tower.box(x - 0.3, x + 0.3, Y0, Y1, GF - 0.75, GF - 0.3, "soffit")                          # beams
for y in (-7.7, -2.6, 2.6, 7.7):
    tower.box(X0, X1, y - 0.25, y + 0.25, GF - 0.7, GF - 0.3, "soffit")
for x in (-12, -6, 6, 12):                                                                      # parking lights
    for y in (-5.2, 0, 5.2):
        glow.box(x - 0.6, x + 0.6, y - 0.07, y + 0.07, GF - 0.77, GF - 0.75, "cool")
        LAMPS.append(("area", (x, y, GF - 0.8), 60))
# lobby: a glass box in the middle of the stilts, behind the lift bay
lx0, lx1, ly0, ly1 = -6.0, 6.0, Y0 + 0.4, 2.0
tower.box(lx0, lx1, ly1, ly1 + 0.25, PL, GF - 0.3, "stone")
for x0, x1 in ((lx0 - 0.25, lx0), (lx1, lx1 + 0.25)):
    tower.box(x0, x1, ly0, ly1, PL, GF - 0.3, "stone")
LOBBY = Face((1, 0, 0), (0, -1, 0), (0, ly0, 0))
for k in range(8):
    u0, u1 = lx0 + k * 1.5, lx0 + (k + 1) * 1.5
    if k in (3, 4):
        continue
    LOBBY.box(tower, u0, u0 + 0.06, PL, GF - 0.3, -0.05, 0.05, "alu")
    pf, sz = LOBBY.pane(win, u0 + 0.06, u1, PL + 0.05, GF - 0.35, 0, (R.random(), 0.9, 0.0, 0.75))
    for l in pf.loops:
        l[size_uv].uv = sz
LOBBY.box(tower, lx1 - 0.06, lx1, PL, GF - 0.3, -0.05, 0.05, "alu")
LOBBY.box(tower, -1.5, 1.5, PL, GF - 0.3, -0.06, 0.06, "bronze")
for a, b in ((-1.44, -0.02), (0.02, 1.44)):                                                    # glass entrance doors
    pf, sz = LOBBY.pane(win, a, b, PL + 0.02, PL + 2.6, -0.02, (R.random(), 0.9, 0.0, 0.75))
    for l in pf.loops:
        l[size_uv].uv = sz
    LOBBY.box(tower, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, PL + 1.0, PL + 1.6, -0.12, -0.05, "bronze")
pf, sz = LOBBY.pane(win, -1.44, 1.44, PL + 2.7, GF - 0.35, -0.02, (R.random(), 0.9, 0.0, 0.75))
for l in pf.loops:
    l[size_uv].uv = sz
LAMPS.append(("area", (0, (ly0 + ly1) / 2, GF - 0.45), 500))
# the canopy over the drop-off, with the name on its edge
cy0 = Y0 - 6.0
site.box(-6.5, 6.5, cy0, Y0, 3.9, 4.25, "band")
site.box(-6.5, 6.5, cy0 - 0.04, cy0, 3.75, 4.3, "stone")
for x in (-6.1, 6.1):
    site.cyl(x, cy0 + 0.4, PL - 0.45, 3.9, 0.09, "steel", seg=10)
for x in (-4.5, -1.5, 1.5, 4.5):
    glow.box(x - 0.2, x + 0.2, cy0 + 1.5, cy0 + 1.9, 3.88, 3.9, "lamp")
    LAMPS.append(("spot_down", (x, cy0 + 1.7, 3.85), 120))


def letters(text, x, y, z, size, ob, mat):
    bpy.ops.object.text_add(location=(0, 0, 0))
    t = bpy.context.active_object; t.data.body = text; t.data.size = size; t.data.extrude = 0.02
    t.data.align_x = "CENTER"; t.data.space_character = 1.25
    bpy.ops.object.convert(target="MESH")
    m = t.data; m.transform(Matrix.Rotation(math.pi / 2, 4, "X"))
    for v in m.vertices:
        ob_v = Vector((x + v.co.x, y + v.co.y, z + v.co.z))
        v.co = ob_v
    bm = bmesh.new(); bm.from_mesh(m)
    vs = [ob.bm.verts.new(v.co) for v in bm.verts]
    for f in bm.faces:
        try:
            nf = ob.bm.faces.new([vs[v.index] for v in f.verts]); nf.material_index = ob.mi(mat)
        except ValueError:
            pass
    bm.free(); bpy.data.objects.remove(t, do_unlink=True)


letters("VIHIGHAR", 0, cy0 - 0.06, 3.86, 0.34, site, "bronze")

# =====================================================================================================
# the plot
# =====================================================================================================
H = 39.0
site.box(-H, H, -H, H, -0.06, 0, "lawn")
DRIVE = (-3.6, 3.6)
site.box(DRIVE[0], DRIVE[1], -H, cy0, 0, 0.03, "paver")
site.box(-13, 13, cy0 - 9, PY0 - 1.08, 0, 0.03, "paver")                                       # drop-off court
site.box(PX0 - 2.5, PX1 + 2.5, PY0 - 2.5, PY1 + 2.5, 0, 0.02, "paver")                         # the walk round
for x in (DRIVE[0] - 0.15, DRIVE[1]):                                                           # kerbs
    site.box(x, x + 0.15, -H, cy0 - 9, 0, 0.15, "kerb")
for y in (cy0 - 9.15, PY1 + 2.5):
    site.box(-13.15, 13.15, y, y + 0.15, 0, 0.12, "kerb")
# visitors' parking on the left, marked out
site.box(-36, -22, -24, 20, 0, 0.025, "asphalt")
site.box(-22, -13, -6, -3, 0, 0.025, "asphalt")
for k in range(17):
    y = -23 + k * 2.6
    site.box(-36, -31, y - 0.05, y + 0.05, 0.025, 0.03, "paint")
    site.box(-27, -22, y - 0.05, y + 0.05, 0.025, 0.03, "paint")
# beds of flowers along the court, and shrubs along the walk
for x in (-11, -7, 7, 11):
    site.box(x - 1.5, x + 1.5, cy0 - 8.4, cy0 - 7.4, 0, 0.12, "soil")
    for k in range(30):
        trees.ball(x + R.uniform(-1.4, 1.4), cy0 - 7.9 + R.uniform(-0.4, 0.4), 0.22, 0.09, "flower", sub=1)
    for k in range(4):
        shrub(x - 1.1 + k * 0.75, cy0 - 7.9, 0.1, 0.55)
for x in np.arange(PX0 - 1.6, PX1 + 1.6, 1.6):
    for y in (PY0 - 3.3, PY1 + 3.3):
        if abs(x) > 14 or y > 0:
            shrub(x, y, 0, R.uniform(0.6, 0.85))
# boundary wall with pillars, a cap and lamps
def wall_run(x0, y0, x1, y1):
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / 3)); dx, dy = (x1 - x0) / L, (y1 - y0) / L
    for k in range(n):
        a, b = k * L / n, (k + 1) * L / n
        ax, ay, bx, by = x0 + dx * a, y0 + dy * a, x0 + dx * b, y0 + dy * b
        site.box(min(ax, bx) - (dy != 0) * 0.12, max(ax, bx) + (dy != 0) * 0.12, min(ay, by) - (dx != 0) * 0.12, max(ay, by) + (dx != 0) * 0.12, 0, 1.8, "plaster")
        site.box(min(ax, bx) - (dy != 0) * 0.2, max(ax, bx) + (dy != 0) * 0.2, min(ay, by) - (dx != 0) * 0.2, max(ay, by) + (dx != 0) * 0.2, 1.8, 1.88, "stone")
        site.box(ax - 0.25, ax + 0.25, ay - 0.25, ay + 0.25, 0, 2.05, "stone")
        if k % 2 == 0:
            glow.box(ax - 0.08, ax + 0.08, ay - 0.08, ay + 0.08, 2.05, 2.2, "lamp")
            LAMPS.append(("point", (ax, ay, 2.3), 8))
wall_run(-H, -H, -5.2, -H); wall_run(5.2, -H, H, -H); wall_run(H, -H, H, H); wall_run(H, H, -H, H); wall_run(-H, H, -H, -H)
for x in (-5.2, 5.2):                                                                           # gate pillars
    site.box(x - 0.45, x + 0.45, -H - 0.45, -H + 0.45, 0, 3.0, "stone")
    site.box(x - 0.55, x + 0.55, -H - 0.55, -H + 0.55, 3.0, 3.12, "band")
    glow.box(x - 0.15, x + 0.15, -H - 0.15, -H + 0.15, 3.12, 3.45, "lamp")
    LAMPS.append(("point", (x, -H, 3.6), 25))
for side in (-1, 1):                                                                            # the gate, slid half open
    x0 = side * 4.75; x1 = side * 2.0 if side < 0 else 2.0
    a, b = sorted((side * 4.75, side * 2.6))
    site.box(a, b, -H - 0.03, -H + 0.03, 0.1, 0.18, "bronze"); site.box(a, b, -H - 0.03, -H + 0.03, 1.9, 2.0, "bronze")
    for k in range(int((b - a) / 0.13)):
        x = a + k * 0.13; site.box(x, x + 0.03, -H - 0.02, -H + 0.02, 0.1, 2.0, "bronze")
# the guard's cabin and the barrier
cbx, cby = 7.5, -H + 3
site.box(cbx - 1.2, cbx + 1.2, cby - 1.2, cby + 1.2, 0, 2.7, "plaster")
site.box(cbx - 1.5, cbx + 1.5, cby - 1.5, cby + 1.5, 2.7, 2.85, "band")
CAB = Face((1, 0, 0), (0, -1, 0), (cbx, cby - 1.2, 0))
for a, b in ((-0.9, 0.1),):
    CAB.box(site, a, b, 1.0, 2.1, -0.01, 0.02, "alu")
    pf, sz = CAB.pane(win, a + 0.04, b - 0.04, 1.04, 2.06, 0.025, (R.random(), 0.7, 0.2, 0.25))
    for l in pf.loops:
        l[size_uv].uv = sz
CAB.box(site, 0.35, 1.0, 0, 2.1, -0.01, 0.03, "door")
LAMPS.append(("point", (cbx, cby, 2.3), 30))
site.box(3.9, 4.15, -H + 1.4, -H + 1.65, 0, 1.0, "red")
site.box(-3.4, 4.0, -H + 1.48, -H + 1.57, 0.92, 1.0, "paint")
for k in range(5):
    x = -3.1 + k * 1.4; site.box(x, x + 0.6, -H + 1.47, -H + 1.58, 0.91, 1.01, "red")
# street lamps along the drive and round the court, benches, bins, manholes, the name board
for y in np.arange(-H + 6, cy0 - 9, 9):
    for sx in (-1, 1):
        x = sx * 4.6
        site.cyl(x, y, 0, 4.5, 0.06, "steel", seg=8, rad2=0.045)
        site.box(min(x, x - sx * 0.9), max(x, x - sx * 0.9), y - 0.04, y + 0.04, 4.42, 4.5, "steel")
        glow.box(x - sx * 0.9 - 0.2, x - sx * 0.9 + 0.2, y - 0.1, y + 0.1, 4.38, 4.42, "lamp")
        LAMPS.append(("spot_down", (x - sx * 0.9, y, 4.35), 90))
for x, y in ((-12, PY0 - 1.8), (12, PY0 - 1.8), (-21, 6), (21, 6), (-21, -6), (21, -6)):
    for dx in (-0.8, 0.8):
        site.box(x + dx - 0.04, x + dx + 0.04, y - 0.2, y + 0.2, 0, 0.42, "steel")
    site.box(x - 0.9, x + 0.9, y - 0.22, y + 0.22, 0.42, 0.47, "wood")
    site.box(x - 0.9, x + 0.9, y + 0.18, y + 0.22, 0.47, 0.85, "wood")
for x, y in ((-14, PY0 - 2.2), (14, PY0 - 2.2), (-21, 0), (21, 0)):
    site.cyl(x, y, 0, 0.8, 0.22, "door", seg=12)
for x, y in ((0, -26), (0, -14), (-18, -2), (18, -2), (-10, 18)):
    site.cyl(x, y, 0.0, 0.035, 0.35, "grille", seg=16)
for x, y in np.concatenate([np.stack([np.arange(PX0, PX1 + 0.1, 4.0), np.full(int((PX1 - PX0) / 4) + 1, PY0 - 2.6)], 1)]):
    site.cyl(x, y, 0, 0.75, 0.07, "bronze", seg=8)
    glow.cyl(x, y, 0.75, 0.82, 0.075, "lamp", seg=8)
    LAMPS.append(("point", (x, y, 0.85), 4))
site.box(-10.5, -6.5, -H + 2.0, -H + 2.25, 0.6, 2.2, "stone")                                  # the name board by the gate
for x in (-10.2, -6.8):
    site.box(x - 0.08, x + 0.08, -H + 2.05, -H + 2.2, 0, 0.6, "stone")
letters("VIHIGHAR", -8.5, -H + 1.98, 1.25, 0.42, site, "bronze")
LAMPS.append(("spot_up", (-8.5, -H + 1.2, 0.1), 40))

# uplights on the tower: on the lift frame blades and the corners
for x in (-3.3, 3.3):
    LAMPS.append(("up", (x, Y0 - FD - 0.6, PL + 0.1), 400))
for x, y in ((X0 - 0.8, Y0 - 0.8), (X1 + 0.8, Y0 - 0.8), (X0 - 0.8, Y1 + 0.8), (X1 + 0.8, Y1 + 0.8)):
    LAMPS.append(("up", (x, y, PL + 0.1), 250))

# =====================================================================================================
# trees and palms
# =====================================================================================================
for y in np.arange(-H + 4, cy0 - 10, 6.5):                     # an avenue of ashoka trees up the drive
    for x in (-6.2, 6.2):
        plant("ashoka", x + R.uniform(-0.2, 0.2), y, scale=R.uniform(0.85, 1.05))
for t in np.arange(-H + 2.5, H - 2.4, 6.4):                     # and a line of them inside the wall
    for x, y in ((t, H - 2.3), (H - 2.3, t), (-H + 2.3, t)):
        if x < -20 and -26 < y < 22:
            continue
        plant("ashoka", x, y, scale=R.uniform(0.8, 1.0))
    if abs(t) > 9:
        plant("ashoka", t, -H + 2.3, scale=R.uniform(0.8, 1.0))
for x, y in ((-6.0, PY0 - 1.5), (6.0, PY0 - 1.5), (-14.5, cy0 - 9.8), (14.5, cy0 - 9.8), (-15.5, PY0 - 3.5), (15.5, PY0 - 3.5)):
    palm(x, y)
for (cx, cy, n) in ((-28, -30, 3), (26, -28, 3), (28, 2, 2), (-14, 26, 3), (14, 28, 2), (28, 26, 2), (20, -16, 2), (-18, 14, 2)):
    for k in range(n):
        kind = R.choice(["gulmohar", "round", "round"])
        plant(kind, cx + R.uniform(-4, 4), cy + R.uniform(-4, 4), scale=R.uniform(0.8, 1.1), flowers=kind == "gulmohar")

# =====================================================================================================
# cars: in the stilts, in the visitors' bays, at the drop-off
# =====================================================================================================
PAINTS = ["car_white"] * 5 + ["car_silver"] * 3 + ["car_grey"] * 2 + ["car_black", "car_red", "car_blue"]


def car(x, y, heading, paint=None, z=0.0):
    paint = paint or R.choice(PAINTS); L, Wd = R.uniform(3.9, 4.6), R.uniform(1.7, 1.82)
    cars.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(heading, 4, "Z")
    cars.box(-L / 2, L / 2, -Wd / 2, Wd / 2, 0.32, 0.95, paint)
    cars.box(-L / 2 + 0.02, -L / 2 + 0.25, -Wd / 2 + 0.05, Wd / 2 - 0.05, 0.25, 0.5, "grille")      # bumpers
    cars.box(L / 2 - 0.25, L / 2 - 0.02, -Wd / 2 + 0.05, Wd / 2 - 0.05, 0.25, 0.5, "grille")
    cb = -L * 0.08
    bottom = [(cb - L * 0.3, -Wd / 2 + 0.06, 0.95), (cb + L * 0.22, -Wd / 2 + 0.06, 0.95), (cb + L * 0.22, Wd / 2 - 0.06, 0.95), (cb - L * 0.3, Wd / 2 - 0.06, 0.95)]
    top = [(cb - L * 0.22, -Wd / 2 + 0.16, 1.45), (cb + L * 0.06, -Wd / 2 + 0.16, 1.45), (cb + L * 0.06, Wd / 2 - 0.16, 1.45), (cb - L * 0.22, Wd / 2 - 0.16, 1.45)]
    cars.prism(bottom, top, "car_glass", mats={1: paint})
    for sx in (-1, 1):
        for sy in (-1, 1):
            cars.hcyl(sx * L * 0.33, sy * (Wd / 2 - 0.12), 0.33, 0.24, 0.33, "tyre", axis="y", seg=14)
        cars.box(L / 2 - 0.03, L / 2 + 0.01, sx * Wd * 0.33 - 0.17, sx * Wd * 0.33 + 0.17, 0.68, 0.8, "head")
        cars.box(-L / 2 - 0.01, -L / 2 + 0.03, sx * Wd * 0.36 - 0.15, sx * Wd * 0.36 + 0.15, 0.72, 0.84, "tail")
    cars.M = Matrix.Identity(4)


for x in (-13.5, -10.5, -7.5, 7.5, 10.5, 13.5):                 # under the tower, nose in
    for y in (-5.2, 5.2):
        if R.random() < 0.72:
            car(x, y, math.pi / 2 * (1 if y > 0 else -1), z=PL)
for k in range(17):
    y = -23 + k * 2.6 + 1.3
    if R.random() < 0.55:
        car(-33.5, y, 0)
    if R.random() < 0.4:
        car(-24.5, y, math.pi)
car(-2.0, cy0 - 3.5, math.pi / 2 + 0.05, paint="car_white")
car(9.5, cy0 - 6.0, 0.02, paint="car_black")

# two-wheelers: under the stilts, by the gate and along the road
def scooter(x, y, heading, z=0.0):
    cars.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(heading, 4, "Z")
    paint = R.choice(["car_black", "car_red", "car_white", "car_blue", "car_grey", "car_silver"])
    for sx in (-0.62, 0.62):
        cars.hcyl(sx, 0, 0.27, 0.1, 0.27, "tyre", axis="y", seg=12)
    cars.box(-0.55, 0.35, -0.2, 0.2, 0.3, 0.62, paint)
    cars.box(-0.6, 0.05, -0.17, 0.17, 0.62, 0.76, "car_black")              # the seat
    cars.box(0.45, 0.62, -0.18, 0.18, 0.3, 0.95, paint)                     # the front
    cars.box(0.55, 0.6, -0.36, 0.36, 0.98, 1.02, "steel")                   # handlebar
    cars.M = Matrix.Identity(4)
for k in range(14):
    scooter(-1.6 + (k % 7) * 0.75 - 1.2, (5.6 if k < 7 else -5.6) + R.uniform(-0.3, 0.3), math.pi / 2 + R.uniform(-0.2, 0.2), z=PL)
for k in range(5):
    scooter(9.5 + k * 0.8, -H + 4.5, math.pi / 2 + R.uniform(-0.15, 0.15))
for k in range(9):
    scooter(R.uniform(-80, 80), -55.3 + R.uniform(-0.4, 0.4), R.uniform(-0.2, 0.2) + (0 if R.random() < 0.5 else math.pi))

# people: walking the paths, at the gate, on the footpath
SKIN = ["wood", "pot", "palmbark"]
def person(x, y, heading):
    c1 = R.choice(["cloth_a", "cloth_b", "cloth_c", "cloth_d", "paint", "car_black", "car_grey"]); c2 = R.choice(["car_blue", "car_black", "cloth_c", "car_grey"])
    hgt = R.uniform(1.55, 1.8); s = hgt / 1.7; stride = R.uniform(-0.18, 0.18)
    cars.M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(heading, 4, "Z")
    for side, st in ((-1, stride), (1, -stride)):
        cars.box(-0.07 + st, 0.07 + st, side * 0.11 - 0.06, side * 0.11 + 0.06, 0, 0.82 * s, c2)
    cars.box(-0.12, 0.12, -0.2, 0.2, 0.8 * s, 1.42 * s, c1)
    for side in (-1, 1):
        cars.box(-0.05 - stride * 0.6 * side, 0.05 - stride * 0.6 * side, side * 0.24 - 0.04, side * 0.24 + 0.04, 0.85 * s, 1.4 * s, c1)
    cars.ball(0, 0, 1.55 * s, 0.11 * s, R.choice(SKIN), sz=1.15, sub=1)
    cars.ball(-0.02, 0, 1.62 * s, 0.105 * s, "car_black", sz=0.8, sub=1)
    cars.M = Matrix.Identity(4)
for k in range(10):
    person(R.uniform(-3, 3), R.uniform(-H + 6, cy0 - 10), R.choice([math.pi / 2, -math.pi / 2]))
for k in range(6):
    person(R.uniform(-12, 12), R.uniform(cy0 - 8.5, PY0 - 1.5), R.uniform(0, 6.28))
for k in range(8):
    person(R.uniform(-85, 85), -56.2 + R.uniform(-0.6, 0.6), R.choice([0, math.pi]))
person(cbx - 0.5, cby - 1.9, -math.pi / 2)
person(-28.5, 0.0, 0.2); person(-27.6, 0.5, 3.0)

# power poles and wires along the far side of the road
for x in np.arange(-88, 90, 32):
    ctx.cyl(x, -57.2, 0, 9.5, 0.14, "kerb", seg=8, rad2=0.09)
    ctx.box(x - 0.06, x + 0.06, -58.4, -56.0, 9.0, 9.12, "steel")
    for wy in (-58.2, -57.2, -56.2):
        ctx.cyl(x, wy, 9.12, 9.3, 0.04, "paint", seg=6)
for wy in (-58.2, -57.2, -56.2):
    for x in np.arange(-88, 58, 32):
        pts = [(x + 32 * t, wy, 9.28 - 0.7 * 4 * t * (1 - t)) for t in np.linspace(0, 1, 7)]
        for (ax, ay, az), (bx, by, bz) in zip(pts, pts[1:]):
            L = math.hypot(bx - ax, bz - az)
            ctx.M = Matrix.Translation(((ax + bx) / 2, ay, (az + bz) / 2)) @ Matrix.Rotation(-math.atan2(bz - az, bx - ax), 4, "Y")
            ctx.box(-L / 2, L / 2, -0.012, 0.012, -0.012, 0.012, "black")
            ctx.M = Matrix.Identity(4)

# =====================================================================================================
# outside the plot: the road, its lamps, the neighbours, the land and the hills
# =====================================================================================================
site.box(-90, 90, -54, -43, 0, 0.02, "asphalt")
for k in range(36):
    x = -88 + k * 5
    site.box(x, x + 2.5, -48.6, -48.4, 0.02, 0.025, "paint")
for y0, y1 in ((-43, -H - 0.3), (-58, -54)):
    site.box(-90, 90, y0, y1, 0, 0.15, "paver")
    site.box(-90, 90, y1 - 0.15 if y1 < -50 else y0, y1 if y1 < -50 else y0 + 0.15, 0, 0.18, "kerb")
site.box(-90, -H - 0.3, -43, 90, -0.05, 0.0, "scrub"); site.box(H + 0.3, 90, -43, 90, -0.05, 0.0, "scrub"); site.box(-H - 0.3, H + 0.3, H + 0.3, 90, -0.05, 0.0, "scrub")
site.box(-90, 90, -90, -58, -0.05, 0.0, "scrub")
for x in np.arange(-84, 90, 24):
    site.cyl(x, -43.6, 0, 8.5, 0.09, "steel", seg=8, rad2=0.06)
    site.box(x - 0.04, x + 0.04, -43.6, -45.2, 8.4, 8.5, "steel")
    glow.box(x - 0.3, x + 0.3, -45.4, -45.0, 8.35, 8.4, "lamp")
    LAMPS.append(("spot_down", (x, -45.2, 8.3), 300))
# neighbours: towers and low blocks, each with a roof tank
NB = [(-70, 30, 22, 16, 42), (-62, -20, 18, 14, 24), (65, 22, 24, 16, 46), (58, -18, 16, 12, 18), (10, 70, 30, 16, 38), (-30, 68, 16, 14, 12), (40, 64, 14, 12, 12),
      (-75, -75, 20, 14, 30), (0, -80, 34, 14, 15), (60, -78, 18, 16, 36), (-110, 10, 22, 16, 55), (115, -5, 20, 16, 50), (-20, 120, 30, 18, 60), (60, 120, 24, 16, 44)]
NB = []                       # only the one tower stands in the picture (asked for 31 Dec 2026); the page also hides any left in the file
for (cx, cy, w, d, h) in NB:
    r = math.hypot(cx, cy); k = max(1.0, 205.0 / r)          # none nearer than about 200 m, so none stands between the camera and the tower
    cx, cy = cx * k, cy * k
    h = round(h / 3.0) * 3.0
    ctx.box(cx - w / 2, cx + w / 2, cy - d / 2, cy + d / 2, 0, h, "city")
    ctx.box(cx - w / 2 - 0.2, cx + w / 2 + 0.2, cy - d / 2 - 0.2, cy + d / 2 + 0.2, h, h + 1.0, "cityroof")
    ctx.box(cx - 3, cx + 3, cy - 2, cy + 2, h + 1.0, h + 4.0, "cityroof")
for k in range(0):                                                                              # (no blob trees: they read as low-poly)
    a = R.uniform(0, 6.283); r = R.uniform(55, 160); x, y = math.cos(a) * r, math.sin(a) * r
    if abs(y + 48) < 12:
        continue
    s = R.uniform(3, 6)
    ctx.cyl(x, y, 0, s * 0.5, 0.2, "bark", seg=5)
    ctx.ball(x, y, s * 0.9, s * 0.55, "leaf", sz=0.9, sub=1)
ctx.cyl(0, 0, -0.3, -0.12, 2200, "farland", seg=48)
# the far town: rows of low blocks in every direction, then the hills
for k in range(0):            # no far town either
    a = R.uniform(0, 6.283); r = R.uniform(280, 900); x, y = math.cos(a) * r, math.sin(a) * r
    w, d, h = R.uniform(12, 40), R.uniform(10, 25), R.choice([6, 9, 12, 15, 21, 30, 45])
    ctx.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, 0, h, "city")
hv, hf = [], []
N = 160
for k in range(N + 1):
    a = 6.283 * k / N; r = 1150 + 180 * math.sin(a * 3.1)
    hh = 40 + 90 * max(0, math.sin(a * 2.0 + 0.7)) ** 1.5 + 30 * math.sin(a * 11) ** 2 + 18 * math.sin(a * 23 + 1)
    hh = max(18, hh + (140 if 0.4 < a < 1.6 else 0) * math.sin((a - 0.4) / 1.2 * math.pi))      # a higher range to one side
    hh *= 1.25
    hv += [(math.cos(a) * r, math.sin(a) * r, -1), (math.cos(a) * (r + 60), math.sin(a) * (r + 60), hh)]
for k in range(N):
    i = k * 2; hf.append((i, i + 2, i + 3, i + 1))
ctx.mesh(hv, hf, "hill")

# =====================================================================================================
# finish: objects, a bevel on the tower so edges catch light, and the lamps for the light bake
# =====================================================================================================
obs = {o.name: o.make() for o in (tower, win, clear, glow, site, cars, trees, ctx, blocker)}
capsule("capsule_a", -1.5); capsule("capsule_b", 1.5)
for o in bpy.data.objects:
    if o.type == "MESH" and "Col" in o.data.color_attributes:
        o.data.color_attributes.active_color = o.data.color_attributes["Col"]

import json
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
with open(os.path.join(HERE, "out", "tower_lamps.json"), "w") as fh:
    json.dump(LAMPS, fh, default=float)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "out", "tower.blend"))
print("BUILT", {o.name: len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH"})
