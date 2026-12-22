"""
Builds the house in section 1, inside and out, with its lamps.

  blender --background --factory-startup --python model/house.py      -> model/out/house.blend

Plan, seen from above (z = 3 is the front, where the first camera stands):

        x = -9 ............... -2 ........ 3 ............ 9
   z=-3 +----------------------+-----------+
        |  lounge              | kitchen   |   suite    (z = -4 to 3.5), a room above
   z= 3 +--glass---[door]------+---glass---+
          deck                   steps at x = -2.4

It is a made-up home, there until the real one can be shown.
"""
import bpy, bmesh, json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

F = 1.0                       # the floor, above the ground
WARM = (1.0, 0.825, 0.645)      # lamp light
AMBER = (1.0, 0.60, 0.30)
A = dict(x0=-9.0, x1=3.0, z0=-3.0, z1=3.0, top=4.0)
B = dict(x0=3.0, x1=9.0, z0=-4.0, z1=3.5, top=4.6, roof=7.0)
T = 0.11                      # half a wall


# =====================================================================  the glass wing
sheet(-9, 3, -3, 3, F, "oak_floor")
box(-9.12, 3, F - 0.28, F - 0.002, -3.1, 3.12, "concrete", "shell", 0.012, 2)
box(-8.3, 3, -0.3, F - 0.28, -2.4, 2.2, "black", "shell", 0)

slot = (-1.7, 2.1, F + 1.06, F + 1.98)              # the kitchen's long window
wall("x", -3.0, -9, 3, F, 4.0, -1, "clad", "plaster", [slot], lining="oak")
pane("x", -3.03, slot[0], slot[1], slot[2], slot[3])
for x in (slot[0], (slot[0] + slot[1]) / 2, slot[1]):
    box(x - 0.02, x + 0.02, slot[2], slot[3], -3.06, -3.0, "steel", "shell", 0.003)
for y in (slot[2], slot[3]):
    box(slot[0], slot[1], y - 0.02, y + 0.02, -3.06, -3.0, "steel", "shell", 0.003)

# floor-to-ceiling glass: slim posts, a sill and a head. The bay from x = -3 to -1.5 stands open.
HEAD = 3.90
bays = [-9, -7.5, -6, -4.5, -3, -1.5, 0, 1.5, 3]
def post(x, z, w=0.05, d=0.11, ax="x"):
    a, b = (w, d) if ax == "x" else (d, w)
    box(x - a / 2, x + a / 2, F, HEAD, z - b / 2, z + b / 2, "steel", "shell", 0.004)
    # the thin outer cap that holds the glass
    if ax == "x": box(x - w * 0.34, x + w * 0.34, F, HEAD, z + d / 2, z + d / 2 + 0.018, "steel", "shell", 0.003)
    else: box(x - d / 2 - 0.018, x - d / 2, F, HEAD, z - w * 0.34, z + w * 0.34, "steel", "shell", 0.003)
for i in range(8):
    if bays[i] != -3:
        pane("x", 3.0, bays[i] + 0.025, bays[i + 1] - 0.025, F + 0.045, HEAD)
        box(bays[i], bays[i + 1], F, F + 0.045, 2.95, 3.05, "steel", "shell", 0.004)
    if i: post(bays[i], 3.0)
post(-9.0, 3.0, 0.11, 0.11)
box(-9.05, 3, HEAD, 4.0, 2.93, 3.07, "steel", "shell", 0.004)
# the sliding door, pushed back behind its neighbour
pane("x", 2.90, -4.44, -3.06, F + 0.07, HEAD - 0.03)
for x in (-4.47, -3.03): box(x - 0.03, x + 0.03, F + 0.01, HEAD, 2.88, 2.925, "steel", "shell", 0.004)
for y in (F + 0.04, HEAD - 0.03): box(-4.47, -3.03, y - 0.03, y + 0.03, 2.88, 2.925, "steel", "shell", 0.004)
tube([(-3.03, F + 0.95, 2.86), (-3.03, F + 1.35, 2.86)], 0.010, "brass", group="goods")
box(-4.5, -1.5, F, F + 0.006, 2.86, 3.05, "steel", "shell", 0)

for i, (a, b) in enumerate(((-3, -1), (-1, 1), (1, 3))):
    pane("z", -9.0, a + 0.03, b - 0.03, F + 0.045, HEAD)
    if i: post(-9.0, a, ax="z")
box(-9.05, -8.95, F, F + 0.045, -3, 3, "steel", "shell", 0.004)
box(-9.07, -8.93, HEAD, 4.0, -3, 3, "steel", "shell", 0.004)

# ceiling and eaves are one run of boards, indoors and out
EZ, EX = 4.35, -10.2
sheet(-8.93, 3 - T, -3 + T, 2.93, 3.998, "ceiling_oak", up=False)
sheet(EX + 0.05, 3 - T, 3.07, EZ - 0.05, 3.998, "ceiling_oak", up=False)
sheet(EX + 0.05, -9.07, -3.7, 3.07, 3.998, "ceiling_oak", up=False)
sheet(-9.07, 3 - T, -3.7, -3.11, 3.998, "ceiling_oak", up=False)
box(EX + 0.04, 3 - T, 4.0, 4.24, -3.72, EZ - 0.04, "steel", "shell", 0)
# the roof's thin metal edge: a drip lip under a taller face
def edge(x0, x1, z0, z1, y, h, open_x1=False):
    for (a, b, c, d) in ((x0, x1, z1 - 0.045, z1), (x0, x1, z0, z0 + 0.045), (x0, x0 + 0.045, z0, z1), *([] if open_x1 else [(x1 - 0.045, x1, z0, z1)])):
        box(a, b, y - 0.025, y + h, c, d, "steel", "shell", 0.006, 2)
        box(a - 0.012, b + 0.012, y + h, y + h + 0.018, c - 0.012, d + 0.012, "steel", "shell", 0.004)
edge(EX, 3 - T, -3.75, EZ, 4.0, 0.26, True)

# skirting, sockets
box(-8.93, -1.95, F, F + 0.07, -2.89, -2.877, "plaster", "shell", 0.003)
for x, y in ((-7.35, 0.3), (-2.45, 0.3), (-2.45, 1.15)):
    box(x - 0.043, x + 0.043, F + y - 0.043, F + y + 0.043, -2.89, -2.880, "ceramic", "goods", 0.003, 2)

# ---- deck, steps, planting beds ----
DZ = 5.9
box(-10.2, 3 - T, F - 0.055, F - 0.012, 3.13, DZ, "deck", "shell", 0.004)
box(-10.16, 2.86, F - 0.26, F - 0.055, DZ - 0.1, DZ - 0.05, "steel", "shell", 0.003)
box(-10.16, -10.11, F - 0.26, F - 0.055, 3.13, DZ - 0.05, "steel", "shell", 0.003)
box(-9.6, 2.6, -0.3, F - 0.26, 3.13, DZ - 0.5, "black", "shell", 0)
for i in range(3):                                   # wide stone treads that seem to float
    y = F - 0.25 * (i + 1); z = DZ - 0.02 + 0.42 * i
    box(-4.2, -0.6, y - 0.09, y, z, z + 0.46, "slate", "shell", 0.010, 2, grain="x")
    box(-3.9, -0.9, -0.2, y - 0.09, z + 0.10, z + 0.36, "black", "shell", 0)
for x0, x1 in ((-10.2, -4.45), (-0.35, 2.86)):
    box(x0, x1, -0.2, 0.42, DZ + 0.02, DZ + 0.05, "steel", "shell", 0.003); box(x0, x1, -0.2, 0.42, DZ + 0.90, DZ + 0.97, "concrete", "shell", 0.004)
    box(x0, x0 + 0.03, -0.2, 0.42, DZ + 0.05, DZ + 0.92, "concrete", "shell", 0.003); box(x1 - 0.03, x1, -0.2, 0.42, DZ + 0.05, DZ + 0.92, "concrete", "shell", 0.003)
    box(x0 + 0.03, x1 - 0.03, 0.2, 0.36, DZ + 0.05, DZ + 0.92, "soil", "shell", 0)

# =====================================================================  the tall block
DOOR = (0.95, 2.2, F, F + 2.45)
FRONT = (4.7, 7.5, F + 0.55, F + 2.95)
VIEW = (-2.6, 1.2, F + 0.45, F + 2.95)
box(B["x0"] - 0.06, B["x1"] + 0.06, -0.3, F - 0.02, B["z0"] - 0.06, B["z1"] + 0.06, "concrete", "shell", 0.012, 2)
sheet(3, 9, -4, 3.5, F, "oak_floor")
wall("z", 3.0, -3, 3, F, 4.0, -1, "plaster", "plaster", [DOOR], lining="oak")
wall("z", 3.0, 3, 3.5 - T, F - 0.02, 4.62, -1, "clad", "plaster")
wall("z", 3.0, -4 + T, -3, F - 0.02, 4.62, -1, "clad", "plaster")
wall("z", 3.0, -3, 3, 4.0, 4.62, -1, "clad", "plaster")
wall("x", 3.5, 3 - T, 9 + T, F - 0.02, 4.62, 1, "clad", "plaster", [FRONT], lining="oak")
wall("x", -4.0, 3 - T, 9 + T, F - 0.02, 4.62, -1, "clad", "limewash")
wall("z", 9.0, -4 + T, 3.5 - T, F - 0.02, 4.62, 1, "clad", "plaster", [VIEW], lining="oak")
sheet(3 + T, 9 - T, -4 + T, 3.5 - T, 4.6, "plaster", up=False)
# oak lining that stands proud round the door, both sides
for x in (2.875, 3.105):
    for z in (DOOR[0] - 0.03, DOOR[1] + 0.0): box(x, x + 0.02, F, DOOR[3] + 0.03, z, z + 0.03, "oak", "shell", 0.003, grain="y")
    box(x, x + 0.02, DOOR[3], DOOR[3] + 0.03, DOOR[0] - 0.03, DOOR[1] + 0.03, "oak", "shell", 0.003, grain="z")

def window_x(z, a0, a1, y0, y1, out, bars=(), deep=0.10):
    """A window in a wall along x: a steel box that stands out from the boards, a slim frame, the glass."""
    zo = z + out * (T + deep)
    zi = z + out * (T - 0.02)
    lo, hi = min(zo, zi), max(zo, zi)
    for (p, q, r, s) in ((a0 - 0.05, a1 + 0.05, y1, y1 + 0.05), (a0 - 0.05, a1 + 0.05, y0 - 0.05, y0), (a0 - 0.05, a0, y0, y1), (a1, a1 + 0.05, y0, y1)):
        box(p, q, r, s, lo, hi, "steel", "shell", 0.004)
    gz = z + out * 0.03
    pane("x", gz, a0, a1, y0, y1)
    for x in (a0 + 0.02, *bars, a1 - 0.02): box(x - 0.02, x + 0.02, y0, y1, gz - 0.03, gz + 0.03, "steel", "shell", 0.003)
    for y in (y0 + 0.02, y1 - 0.02): box(a0, a1, y - 0.02, y + 0.02, gz - 0.03, gz + 0.03, "steel", "shell", 0.003)
def window_z(x, a0, a1, y0, y1, out, bars=(), deep=0.10):
    xo = x + out * (T + deep); xi = x + out * (T - 0.02)
    lo, hi = min(xo, xi), max(xo, xi)
    for (p, q, r, s) in ((a0 - 0.05, a1 + 0.05, y1, y1 + 0.05), (a0 - 0.05, a1 + 0.05, y0 - 0.05, y0), (a0 - 0.05, a0, y0, y1), (a1, a1 + 0.05, y0, y1)):
        box(lo, hi, r, s, p, q, "steel", "shell", 0.004)
    gx = x + out * 0.03
    pane("z", gx, a0, a1, y0, y1)
    for z in (a0 + 0.02, *bars, a1 - 0.02): box(gx - 0.03, gx + 0.03, y0, y1, z - 0.02, z + 0.02, "steel", "shell", 0.003)
    for y in (y0 + 0.02, y1 - 0.02): box(gx - 0.03, gx + 0.03, y - 0.02, y + 0.02, a0, a1, "steel", "shell", 0.003)
window_x(3.5, *FRONT, 1, bars=(6.6,))
window_z(9.0, *VIEW, 1)
# skirting in the suite
for args in ((3 + T, 9 - T, 3.5 - T - 0.013, 3.5 - T), (3 + T, 9 - T, -4 + T, -4 + T + 0.013)):
    box(args[0], args[1], F, F + 0.07, args[2], args[3], "plaster", "shell", 0.003)
box(9 - T - 0.013, 9 - T, F, F + 0.07, -3.89, 3.39, "plaster", "shell", 0.003)
for z0, z1 in ((-3.89, DOOR[0] - 0.03), (DOOR[1] + 0.03, 3.39)): box(3 + T, 3 + T + 0.013, F, F + 0.07, z0, z1, "plaster", "shell", 0.003)

# ---- the room above. The walk does not go up there, so it only has what its windows show ----
U = 4.78
BAND = (3.75, 8.25, U + 0.42, U + 1.78)
SIDE = (-2.4, 2.4, U + 0.42, U + 1.78)
box(3 - T - 0.03, 9 + T + 0.03, 4.62, 4.70, -4 - T - 0.03, 3.5 + T + 0.03, "steel", "shell", 0.006)
wall("z", 3.0, -4 + T, 3.5 - T, 4.70, 6.98, -1, "clad", "plaster", [SIDE], lining="plaster")
wall("z", 9.0, -4 + T, 3.5 - T, 4.70, 6.98, 1, "clad", "plaster", [SIDE], lining="plaster")
wall("x", 3.5, 3 - T, 9 + T, 4.70, 6.98, 1, "clad", "plaster", [BAND], lining="plaster")
wall("x", -4.0, 3 - T, 9 + T, 4.70, 6.98, -1, "clad", "plaster")
sheet(3, 9, -4, 3.5, U, "oak_floor"); sheet(3, 9, -4, 3.5, 6.9, "plaster", up=False)
window_x(3.5, *BAND, 1, bars=(5.25, 6.75))
window_z(3.0, *SIDE, -1, bars=(0.0,)); window_z(9.0, *SIDE, 1, bars=(0.0,))
box(2.42, 9.62, 6.98, 7.16, -4.55, 4.42, "steel", "shell", 0)
sheet(2.45, 9.6, 3.62, 4.4, 6.975, "ceiling_oak", up=False); sheet(2.45, 2.88, -4.5, 3.62, 6.975, "ceiling_oak", up=False)
edge(2.38, 9.66, -4.6, 4.46, 6.98, 0.24)
curtain("x", 3.22, 3.4, 4.35, U + 0.02, 6.86, 7, seed=1); curtain("x", 3.22, 7.7, 8.75, U + 0.02, 6.86, 7, seed=2)
box(3.4, 8.6, U + 0.1, U + 1.9, -1.32, -1.0, "walnut", "goods", 0.004)        # a wall of shelves, glimpsed
for i in range(5):
    for j in range(3):
        x = 3.5 + i * 1.0; y = U + 0.22 + j * 0.56
        box(x, x + 0.92, y, y + 0.46, -1.0, -0.985, "ink", "goods", 0)
        n = int(rng.integers(4, 9)); bx = x + 0.05
        for _ in range(n):
            w = rng.uniform(0.025, 0.055); h = rng.uniform(0.24, 0.36); bx += w
            box(bx - w, bx - 0.003, y, y + h, -0.985, -0.88, "paper", "goods", 0, colour=[(0.55, 0.42, 0.28), (0.62, 0.57, 0.48), (0.16, 0.2, 0.22), (0.42, 0.16, 0.1), (0.7, 0.66, 0.58)][int(rng.integers(5))])
lathe([(0.0, 0.17), (0.10, 0.155), (0.165, 0.08), (0.18, 0.0), (0.165, -0.08), (0.10, -0.155), (0, -0.17)], "bulb", place(6.0, 6.2, 1.2), 24, "goods")
tube([(6.0, 6.37, 1.2), (6.0, 6.9, 1.2)], 0.005, "black")
light("point", 6.0, 6.2, 1.2, 170, WARM, 0.18)
light("area", 6.0, 6.86, 0.0, 70, WARM, 4.0, size_y=2.4)


# =====================================================================  furniture, as reusable pieces
def sofa(x, z, turn, L, seats, throw=None, cushions=()):
    M = place(x, F, z, turn)
    b = dict(bevel=0.045, seg=4)
    box(-L / 2 + 0.05, L / 2 - 0.05, 0.11, 0.29, -0.46, 0.44, "sofa", at=M, bevel=0.03, seg=3)
    box(-L / 2, L / 2, 0.11, 0.69, -0.49, -0.31, "sofa", at=M, **b)
    for s in (-1, 1):
        box(min(s * L / 2, s * (L / 2 - 0.17)), max(s * L / 2, s * (L / 2 - 0.17)), 0.11, 0.57, -0.49, 0.47, "sofa", at=M, **b)
        for zz in (-0.38, 0.36):
            tube([(s * (L / 2 - 0.12), 0.0, zz), (s * (L / 2 - 0.12), 0.12, zz)], [0.012, 0.019], "walnut", M, 10)
    w = (L - 0.36) / seats
    for i in range(seats):
        cx = -L / 2 + 0.18 + w * (i + 0.5)
        soft("seat", "sofa", M @ place(cx, 0.285, 0.085, 180 * (i % 2), s=(w / 0.838 * 1.0, 1.12, 0.79 / 0.779)))
        soft("back", "sofa", M @ place(cx, 0.40, -0.205, 0, -9 - 2 * (i % 2), s=(w / 0.792 * 0.985 * (1 if i % 2 else -1), 0.98, 0.95)))
    if throw is not None:
        soft("sofathrow", "wool", M @ place(throw, -0.012, -0.300, 0), ratio=0.6)
    for kind, mat, cx, cy, cz, t, tl, rl in cushions:
        soft(kind, mat, M @ place(cx, cy, cz, t, tl, rl), ratio=0.6)

def chair(x, z, turn):                        # a turned-leg dining chair with a bent back rail
    M = place(x, F, z, turn)
    legs = bmesh.new()
    for s in (-1, 1):
        tube_bm(legs, [(s * 0.215, 0, 0.205), (s * 0.198, 0.25, 0.188), (s * 0.188, 0.445, 0.178)], [0.0105, 0.0155, 0.017], 10)
        tube_bm(legs, curve([(s * 0.222, 0, -0.245), (s * 0.205, 0.26, -0.200), (s * 0.200, 0.46, -0.195), (s * 0.212, 0.66, -0.228), (s * 0.222, 0.775, -0.262)], 3), [0.0105 + 0.0065 * min(1, i / 4) for i in range(13)], 10)
        tube_bm(legs, [(s * 0.190, 0.40, 0.170), (s * 0.200, 0.40, -0.19)], 0.011, 8)
    tube_bm(legs, [(-0.19, 0.40, 0.176), (0.19, 0.40, 0.176)], 0.011, 8); tube_bm(legs, [(-0.2, 0.40, -0.195), (0.2, 0.40, -0.195)], 0.011, 8)
    tube_bm(legs, curve([(-0.262, 0.752, -0.200), (-0.222, 0.765, -0.258), (-0.12, 0.772, -0.298), (0, 0.774, -0.310), (0.12, 0.772, -0.298), (0.222, 0.765, -0.258), (0.262, 0.752, -0.200)], 4), 0.036, 12, 0.36)
    bmesh.ops.recalc_face_normals(legs, faces=legs.faces[:])
    finish(legs, "walnut", at=M, grain="y", smooth=50)
    bm = box_bm(-0.222, 0.222, 0.435, 0.482, -0.212, 0.218, 0.021, 4)
    for v in bm.verts:                        # narrower at the back, dished in the middle
        v.co.x *= 1 - 0.10 * (0.2 - v.co.z) / 0.4
        if v.co.y > 0.47: v.co.y -= 0.010 * max(0, 1 - (v.co.x / 0.2) ** 2) * max(0, 1 - (v.co.z / 0.2) ** 2)
    finish(bm, "charcoal", at=M, smooth=60)

def easy_chair(x, z, turn):                   # an open timber frame with two loose cushions
    M = place(x, F, z, turn)
    w = bmesh.new()
    for s in (-1, 1):
        tube_bm(w, [(s * 0.345, 0, 0.36), (s * 0.335, 0.545, 0.33)], [0.013, 0.019], 10)
        tube_bm(w, [(s * 0.345, 0, -0.38), (s * 0.335, 0.50, -0.32)], [0.013, 0.019], 10)
        tube_bm(w, curve([(s * 0.345, 0.540, 0.42), (s * 0.350, 0.558, 0.25), (s * 0.345, 0.545, 0.0), (s * 0.335, 0.505, -0.36)], 5), 0.034, 12, 0.36, up=(1, 0, 0))
        tube_bm(w, [(s * 0.32, 0.285, 0.33), (s * 0.32, 0.205, -0.33)], 0.016, 10)
        tube_bm(w, curve([(s * 0.30, 0.20, -0.25), (s * 0.30, 0.50, -0.36), (s * 0.30, 0.80, -0.50)], 5), 0.015, 10)
    for zz, y in ((0.32, 0.285), (-0.32, 0.206)): tube_bm(w, [(-0.33, y, zz), (0.33, y, zz)], 0.016, 10)
    for k in range(5): tube_bm(w, [(-0.30, 0.36 + k * 0.105, -0.31 - k * 0.043), (0.30, 0.36 + k * 0.105, -0.31 - k * 0.043)], 0.010, 8)
    bmesh.ops.recalc_face_normals(w, faces=w.faces[:])
    finish(w, "walnut", at=M, grain="y", smooth=50)
    soft("seat", "leather", M @ place(0, 0.245, 0.03, 0, 7, s=(0.72, 0.95, 0.86)))
    soft("back", "leather", M @ place(0, 0.355, -0.235, 0, -21, s=(0.74, 1.0, 0.72)))

def books_flat(x, y, z, turn, n, seed):
    r = np.random.default_rng(seed); h = y
    cols = [(0.62, 0.56, 0.47), (0.20, 0.23, 0.24), (0.50, 0.30, 0.18), (0.70, 0.66, 0.58), (0.30, 0.31, 0.24)]
    for i in range(n):
        w, d, t = r.uniform(0.20, 0.26) - i * 0.012, r.uniform(0.27, 0.32) - i * 0.015, r.uniform(0.018, 0.034)
        M = place(x, h, z, turn + r.uniform(-14, 14))
        box(-w / 2, w / 2, 0, t, -d / 2, d / 2, "paper", at=M, bevel=0.002, colour=cols[int(r.integers(5))])
        box(-w / 2 + 0.006, w / 2 + 0.0008, 0.003, t - 0.003, -d / 2 - 0.0006, d / 2 + 0.0006, "paper", at=M, bevel=0, colour=(0.78, 0.74, 0.66))
        h += t

def leaf_into(bm, base, along, size, droop, r):
    """One leaf: a bent, pointed blade of six triangles' worth of faces."""
    a = Vector(along).normalized(); side = a.cross(Vector((r.normal() * 0.3, 1, r.normal() * 0.3))).normalized(); up = side.cross(a)
    L, W = size
    pts = []
    for t, w in ((0, 0.04), (0.28, 0.85), (0.6, 0.95), (0.86, 0.5), (1, 0)):
        c = Vector(base) + a * (L * t) + up * (0.10 * L * math.sin(t * 3)) - Vector((0, 1, 0)) * droop * L * t * t
        pts.append((c - side * W / 2 * w + up * 0.05 * L * w, c, c + side * W / 2 * w + up * 0.05 * L * w))
    vs = [[bm.verts.new(p) for p in q] for q in pts[:-1]]; tip = bm.verts.new(pts[-1][1])
    for p, q in zip(vs, vs[1:]):
        bm.faces.new((p[0], p[1], q[1], q[0])); bm.faces.new((p[1], p[2], q[2], q[1]))
    bm.faces.new((vs[-1][0], vs[-1][1], tip)); bm.faces.new((vs[-1][1], vs[-1][2], tip))

def pot_plant(x, z, h, seed, y=F, leaves=190, leaf=(0.13, 0.05), pot=(0.21, 0.38), spread=0.45, mat="ceramic"):
    r = np.random.default_rng(seed)
    pr, ph = pot
    lathe([(0, 0), (pr * 0.78, 0), (pr * 0.84, 0.02), (pr, ph * 0.72), (pr, ph), (pr - 0.018, ph), (pr - 0.02, ph - 0.05), (0, ph - 0.05)], mat, place(x, y, z), 36)
    lathe([(pr - 0.02, 0), (pr * 0.5, 0.012), (0, 0.016)][::-1], "soil", place(x, y + ph - 0.05, z), 20)
    wood, green = bmesh.new(), bmesh.new()
    def grow(p, d, length, rad, depth):
        pts = [Vector(p)]; v = Vector(d).normalized(); n = 5
        for _ in range(n):
            v = (v + Vector((r.normal() * 0.16, 0.05, r.normal() * 0.16))).normalized(); pts.append(pts[-1] + v * length / n)
        tube_bm(wood, pts, [rad * (1 - 0.45 * i / n) for i in range(n + 1)], 6)
        if depth:
            for k in range(int(r.integers(2, 4)) + (depth > 1)):
                q = pts[int(r.integers(2, n + 1))]; a = r.random() * 6.28
                grow(q, v * 0.7 + Vector((math.cos(a) * 0.8, r.uniform(0.1, 0.7), math.sin(a) * 0.8)), length * r.uniform(0.5, 0.75), rad * 0.55, depth - 1)
        else:
            tips.append((pts, v))
    tips = []
    grow((x, y + ph - 0.06, z), (r.normal() * 0.08, 1, r.normal() * 0.08), h * 0.55, 0.016 * (h / 1.6), 2)
    each = max(3, int(leaves / max(1, len(tips))))
    for pts, v in tips:
        for k in range(each):
            t = r.uniform(0.15, 1) * (len(pts) - 1); i = min(int(t), len(pts) - 2); q = pts[i].lerp(pts[i + 1], t - i); a = r.random() * 6.28
            leaf_into(green, q, v * r.uniform(0.2, 0.8) + Vector((math.cos(a), r.uniform(-0.1, 0.6), math.sin(a))), (leaf[0] * r.uniform(0.7, 1.15), leaf[1] * r.uniform(0.8, 1.1)), r.uniform(0.1, 0.5), r)
    bmesh.ops.recalc_face_normals(wood, faces=wood.faces[:])
    finish(wood, "bark", grain="y", smooth=60); finish(green, "leaf", grain="y", smooth=180)

def table_lamp(x, y, z, s=1.0, watts=16):
    M = place(x, y, z, s=s)
    lathe([(0, 0), (0.062, 0), (0.066, 0.008), (0.045, 0.02), (0.075, 0.075), (0.082, 0.12), (0.060, 0.18), (0.020, 0.215), (0.014, 0.25), (0, 0.25)], "ceramic", M, 32)
    lathe([(0.115, 0.23), (0.085, 0.42)], "shade", M, 36); lathe([(0.112, 0.232), (0.083, 0.418)][::-1], "shade", M, 36)
    light("point", x, y + 0.32 * s, z, watts, WARM, 0.035)

def downlight(x, z, y, watts, angle=74, aim=(0, -1, 0)):
    lathe([(0.047, 0), (0.047, -0.004), (0.037, -0.004), (0.034, 0.02)][::-1], "black", place(x, y, z), 20)
    lathe([(0, 0), (0.034, 0)], "bulb", place(x, y - 0.0015, z), 16, smooth=0)
    light("spot", x, y - 0.02, z, watts, WARM, 0.03, aim, angle, 0.9)


# =====================================================================  the lounge
bm = box_bm(-8.05, -3.85, F + 0.002, F + 0.018, -2.0, 1.15, 0.006, 2)
finish(bm, "rug", fit=("xz", -8.05, -3.85, 1.15, -2.0))
sofa(-5.75, -2.28, 0, 2.86, 3, throw=0.98, cushions=(
    ("pillow", "rust", -1.05, 0.63, -0.03, 14, 66, 4), ("lumbar", "charcoal", -0.62, 0.56, 0.06, -6, 64, 0), ("pillow", "sage", 0.55, 0.63, -0.03, -10, 66, -5)))
sofa(-8.12, -0.30, 90, 2.02, 2, cushions=(("pillow", "charcoal", 0.62, 0.63, -0.03, -12, 66, 5), ("lumbar", "rust", 0.10, 0.56, 0.05, 8, 63, 0)))
easy_chair(-4.45, 1.02, -142)

# two round tables, one tucked under the other
def round_table(x, z, r, h, top, leg="walnut"):
    M = place(x, F + 0.018, z)
    lathe([(0, h - 0.034), (r - 0.022, h - 0.034), (r, h - 0.016), (r, h - 0.004), (r - 0.005, h), (0, h)], top, M, 56)
    for k in range(3):
        a = 2 * math.pi * k / 3 + 0.4
        tube([(math.cos(a) * r * 0.66, h - 0.03, math.sin(a) * r * 0.66), (math.cos(a) * r * 0.82, 0, math.sin(a) * r * 0.82)], [0.024, 0.013], leg, M, 12)
round_table(-6.05, -0.52, 0.50, 0.37, "walnut"); round_table(-5.28, -0.15, 0.33, 0.45, "stone", "steel")
books_flat(-6.22, F + 0.388, -0.62, 12, 3, 4)
lathe([(0, 0), (0.055, 0), (0.115, 0.045), (0.135, 0.085), (0.130, 0.085), (0.108, 0.05), (0.05, 0.012), (0, 0.012)], "clay", place(-5.82, F + 0.388, -0.42), 40)
lathe([(0, 0), (0.030, 0), (0.037, 0.03), (0.037, 0.085), (0.034, 0.085), (0.033, 0.02), (0, 0.016)], "ceramic", place(-5.22, F + 0.468, -0.06), 28)
lathe([(0, 0), (0.033, 0), (0.033, 0.07), (0.030, 0.07), (0.030, 0.045), (0, 0.045)], "ink", place(-5.38, F + 0.468, -0.24), 24)

# the wood stove, on a stone hearth, its pipe going up through the roof
SX, SZ = -8.12, 1.92
box(SX - 0.60, SX + 0.68, F, F + 0.035, SZ - 0.60, SZ + 0.60, "slate", "goods", 0.006, 2)
M = place(SX, F + 0.035, SZ)
box(-0.24, 0.24, 0, 0.34, -0.29, 0.29, "iron", at=M, bevel=0.012, seg=3)       # log store below
box(0.10, 0.2415, 0.05, 0.29, -0.24, 0.24, "black", at=M, bevel=0)
for k, (yy, zz) in enumerate(((0.10, -0.15), (0.10, 0.0), (0.10, 0.15), (0.20, -0.08), (0.20, 0.08))):
    tube([(-0.1, yy, zz), (0.236, yy, zz)], 0.050, "bark", M, 12)
    lathe([(0, 0.0), (0.046, 0.0)], "oak", M @ place(0.2385, yy, zz, 0, 0, -90), 12, smooth=0)
box(-0.27, 0.27, 0.36, 0.94, -0.32, 0.32, "iron", at=M, bevel=0.016, seg=3)     # firebox
box(-0.285, 0.285, 0.94, 0.965, -0.335, 0.335, "iron", at=M, bevel=0.006, seg=2)
for (y0, y1, z0, z1) in ((0.42, 0.455, -0.25, 0.25), (0.845, 0.88, -0.25, 0.25), (0.42, 0.88, -0.25, -0.215), (0.42, 0.88, 0.215, 0.25)):
    box(0.262, 0.292, y0, y1, z0, z1, "iron", at=M, bevel=0.005, seg=2)
bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((0.2745, 0.455, 0.215), (0.2745, 0.455, -0.215), (0.2745, 0.845, -0.215), (0.2745, 0.845, 0.215))]); finish(bm, "fire", at=M, smooth=0, fit=("zy", 0.215, -0.215, 0.455, 0.845), name="fire")
tube([(0.315, 0.56, 0.236), (0.315, 0.74, 0.236)], 0.009, "brass", M)
lathe([(0.105, 0.965), (0.105, 0.985), (0.08, 0.985), (0.08, 2.962)], "iron", M, 28); lathe([(0.15, 2.935), (0.15, 2.962)], "iron", M, 28); lathe([(0.0815, 2.935), (0.15, 2.935)], "iron", M, 28)
lathe([(0.12, 4.2), (0.12, 5.0), (0, 5.0)], "steel", place(SX, 0, SZ), 24, "shell"); lathe([(0.17, 5.06), (0.17, 5.08), (0, 5.15)], "steel", place(SX, 0, SZ), 24, "shell")
light("area", SX + 0.33, F + 0.68, SZ, 26, (1.0, 0.42, 0.14), 0.36, aim=(1, -0.12, 0), size_y=0.36)

# sideboard with a slatted front; a record player, a lamp and branches in a vase
SBX, SBZ = -3.15, -2.63
M = place(SBX, F, SBZ)
box(-1.0, 1.0, 0.16, 0.72, -0.235, 0.20, "walnut", at=M, bevel=0.004); box(-1.015, 1.015, 0.72, 0.742, -0.245, 0.235, "walnut", at=M, bevel=0.004)
for i in range(58): box(-0.985 + i * 0.0342, -0.985 + i * 0.0342 + 0.021, 0.175, 0.708, 0.20, 0.219, "walnut", at=M, bevel=0.003, grain="y")
for s in (-1, 1):
    for zz in (-0.17, 0.15): tube([(s * 0.86, 0, zz), (s * 0.86, 0.16, zz)], 0.011, "steel", M, 10)
P = M @ place(-0.52, 0.742, 0)
box(-0.225, 0.225, 0.012, 0.085, -0.175, 0.175, "oak", at=P, bevel=0.006, seg=2)
lathe([(0, 0.085), (0.150, 0.085), (0.150, 0.100), (0, 0.101)], "black", P @ place(-0.045, 0, 0.0), 48); lathe([(0.05, 0.1012), (0, 0.1012)], "rust", P @ place(-0.045, 0, 0.0), 28, smooth=0)
tube(curve([(0.165, 0.118, -0.12), (0.165, 0.122, 0.02), (0.115, 0.115, 0.085)], 5), 0.005, "chrome", P); lathe([(0, 0.085), (0.018, 0.085), (0.018, 0.125), (0, 0.125)], "chrome", P @ place(0.165, 0, -0.12), 20)
table_lamp(SBX + 0.62, F + 0.742, SBZ - 0.02, 1.15, 14)
V = M @ place(0.18, 0.742, -0.03)
lathe([(0, 0), (0.055, 0), (0.090, 0.06), (0.098, 0.12), (0.070, 0.20), (0.030, 0.25), (0.034, 0.275), (0.029, 0.275), (0.024, 0.25), (0, 0.2)], "ink", V, 36)
r = np.random.default_rng(12); twigs = bmesh.new(); buds = bmesh.new()
for k in range(7):
    a = k * 0.9 + r.random(); lean = r.uniform(0.15, 0.42); h = r.uniform(0.42, 0.66)
    pts = curve([(0, 0.2, 0), (math.cos(a) * lean * 0.3, 0.2 + h * 0.5, math.sin(a) * lean * 0.18), (math.cos(a) * lean, 0.2 + h, math.sin(a) * lean * 0.45)], 6)
    tube_bm(twigs, pts, [0.0032 - 0.0018 * i / 12 for i in range(13)], 5)
    for i in range(5, 13):
        b = r.random() * 6.28; leaf_into(buds, pts[i], (math.cos(b), 0.7, math.sin(b)), (0.045, 0.02), 0.1, r)
finish(twigs, "bark", at=V, grain="y"); finish(buds, "wool", at=V, smooth=180)
bx = -0.02
for k in range(9):
    w = [0.006, 0.010, 0.007][k % 3]
    box(bx - 0.9, bx - 0.9 + w, 0.742, 1.052, -0.16, 0.15, "paper", at=M @ place(0, 0, 0, 0, 0, -1.2 * (k > 6)), bevel=0.001, colour=[(0.55, 0.2, 0.1), (0.7, 0.62, 0.45), (0.12, 0.15, 0.18), (0.35, 0.38, 0.28), (0.8, 0.74, 0.62)][k % 5]); bx += w + 0.002

# the picture, in a deep oak tray frame
AX, AY = -5.75, F + 2.02
for (x0, x1, y0, y1) in ((-0.90, 0.90, 0.63, 0.66), (-0.90, 0.90, -0.66, -0.63), (-0.90, -0.87, -0.63, 0.63), (0.87, 0.90, -0.63, 0.63)):
    box(x0, x1, y0, y1, 0, 0.045, "oak", at=place(AX, AY, -2.888), bevel=0.002)
box(-0.87, 0.87, -0.63, 0.63, 0.0, 0.012, "ink", at=place(AX, AY, -2.888), bevel=0)
bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((-0.83, -0.61, 0.030), (0.83, -0.61, 0.030), (0.83, 0.61, 0.030), (-0.83, 0.61, 0.030))]); finish(bm, "art", at=place(AX, AY, -2.888), smooth=0, fit=("xy", -0.83, 0.83, -0.61, 0.61))

# a tripod floor lamp behind the corner of the sofas, and a tree in a pot
LX, LZ = -7.62, -2.42
M = place(LX, F, LZ)
for k in range(3):
    a = 2 * math.pi * k / 3 + 0.5; tube([(math.cos(a) * 0.235, 0, math.sin(a) * 0.235), (math.cos(a) * 0.012, 1.33, math.sin(a) * 0.012)], [0.010, 0.013], "walnut", M, 10)
lathe([(0, 1.30), (0.03, 1.30), (0.03, 1.35), (0.008, 1.36), (0.008, 1.52), (0, 1.52)], "brass", M, 20)
lathe([(0.235, 1.38), (0.185, 1.70)], "shade", M, 48); lathe([(0.232, 1.382), (0.183, 1.698)][::-1], "shade", M, 48)
light("point", LX, F + 1.54, LZ, 70, WARM, 0.05)
pot_plant(-8.45, -2.45, 2.15, 5, leaves=300, leaf=(0.15, 0.062), pot=(0.22, 0.40), mat="ink")

# sheers drawn back into the corners of the glass
curtain("x", 2.70, -8.86, -8.10, F + 0.01, 3.985, 8, 0.05, 3); curtain("z", -8.74, 2.62, 1.98 + 0.55, F + 0.01, 3.985, 2, 0.05, 4)
curtain("z", -8.74, -2.86, -2.35, F + 0.01, 3.985, 6, 0.05, 5)
curtain("x", 2.70, 2.0, 2.84, F + 0.01, 3.985, 8, 0.05, 6)

for x in (-8.0, -6.6, -5.2, -3.8): downlight(x, 0.35, 3.998, 190, 82)
for x in (-6.4, -5.1): downlight(x, -2.15, 3.998, 230, 62, (0, -1, -0.32))       # these wash the picture wall
light("area", -5.8, 3.96, 0.2, 40, WARM, 5.0, size_y=3.6)

# an oak screen of upright slats between the lounge and the kitchen
for i in range(15): box(-2.03, -1.94, F, 3.996, -2.86 + i * 0.083, -2.86 + i * 0.083 + 0.036, "oak", "goods", 0.003, grain="y")

# =====================================================================  the kitchen
KB = -3 + T; KF = KB + 0.62
box(-1.84, 2.28, F + 0.10, F + 0.86, KB, KF - 0.022, "oak", "goods", 0); box(-1.84, 2.28, F, F + 0.10, KB, KF - 0.08, "black", "goods", 0)
edges = [-1.84, -1.24, -0.34, 0.56, 1.42, 2.28]
for a, b in zip(edges, edges[1:]):
    if b - a > 0.8:      # drawers
        for y0, y1 in ((0.105, 0.45), (0.456, 0.83)): box(a + 0.002, b - 0.002, F + y0, F + y1, KF - 0.022, KF, "oak", "goods", 0.002)
    else: box(a + 0.002, b - 0.002, F + 0.105, F + 0.83, KF - 0.022, KF, "oak", "goods", 0.002, grain="y")
box(-1.86, 2.28, F + 0.865, F + 0.90, KB, KF + 0.018, "stone", "goods", 0.004, 2)
box(-1.86, 2.28, F + 0.90, F + 1.04, KB, KB + 0.018, "stone", "goods", 0.002)
box(-1.74, 2.14, F + 1.04, F + 1.06, KB - 0.05, KB + 0.03, "stone", "goods", 0.003)
box(0.30, 0.90, F + 0.9002, F + 0.902, KB + 0.13, KB + 0.50, "black", "goods", 0)                # sink
tube(curve([(0.60, F + 0.90, KB + 0.075), (0.60, F + 1.16, KB + 0.075), (0.60, F + 1.235, KB + 0.13), (0.60, F + 1.21, KB + 0.235), (0.60, F + 1.15, KB + 0.25)], 7), 0.0125, "brass", seg=12)
lathe([(0, 0), (0.026, 0), (0.026, 0.012), (0.014, 0.02)], "brass", place(0.60, F + 0.90, KB + 0.075), 24); tube([(0.62, F + 0.97, KB + 0.075), (0.68, F + 0.985, KB + 0.075)], 0.006, "brass")
box(-1.12, -0.44, F + 0.9005, F + 0.907, KB + 0.09, KB + 0.55, "black", "goods", 0.002)          # hob
# the tall units, with an oven
box(2.28, 2.875, F, F + 2.62, KB, KF - 0.022, "oak", "goods", 0); box(2.282, 2.873, F + 0.105, F + 0.72, KF - 0.022, KF, "oak", "goods", 0.002, grain="y")
box(2.282, 2.873, F + 1.33, F + 2.615, KF - 0.022, KF, "oak", "goods", 0.002, grain="y"); box(2.282, 2.873, F + 0.726, F + 1.324, KF - 0.022, KF + 0.004, "black", "goods", 0.003); box(2.34, 2.81, F + 0.80, F + 1.17, KF + 0.004, KF + 0.007, "ink", "goods", 0.001)
tube([(2.36, F + 1.215, KF + 0.032), (2.79, F + 1.215, KF + 0.032)], 0.008, "brass")
# a long shelf over the window, with a strip of light under it
box(-1.72, 2.16, F + 2.10, F + 2.135, KB, KB + 0.24, "oak", "goods", 0.003)
light("area", 0.22, F + 2.092, KB + 0.13, 42, WARM, 3.7, aim=(0, -1, 0), size_y=0.03)
r = np.random.default_rng(31)
bowl = [(0, 0), (0.035, 0), (0.075, 0.035), (0.088, 0.07), (0.084, 0.07), (0.07, 0.037), (0.03, 0.008), (0, 0.008)]
for x, prof, mat, s in ((-1.45, bowl, "ceramic", 1.2), (-1.45, [(q[0], q[1] + 0.045) for q in bowl], "ceramic", 1.2), (-1.12, [(0, 0), (0.05, 0), (0.065, 0.05), (0.05, 0.15), (0.02, 0.19), (0.024, 0.21), (0.018, 0.21), (0, 0.18)], "clay", 1.1),
                       (0.05, [(0, 0), (0.045, 0), (0.05, 0.02), (0.05, 0.14), (0.045, 0.14), (0.045, 0.02), (0, 0.015)], "ink", 1.0), (0.22, [(0, 0), (0.04, 0), (0.044, 0.02), (0.044, 0.11), (0.04, 0.11), (0.04, 0.02), (0, 0.015)], "ceramic", 1.0),
                       (1.05, [(0, 0), (0.06, 0), (0.095, 0.07), (0.07, 0.17), (0.035, 0.20), (0.04, 0.225), (0.03, 0.225), (0, 0.19)], "ceramic", 1.1), (1.72, bowl, "ink", 1.35)):
    lathe(prof, mat, place(x, F + 2.135, KB + 0.12, s=s), 32)
books_flat(-0.45, F + 2.135, KB + 0.13, 90, 3, 8)
# on the worktop
box(1.30, 1.66, F + 0.90, F + 1.36, KB + 0.035, KB + 0.055, "walnut", "goods", 0.012, 3, at=place(0, 0, 0)); lathe([(0, 0), (0.05, 0), (0.055, 0.10), (0.05, 0.13), (0.046, 0.13), (0.05, 0.1), (0, 0.01)], "clay", place(1.86, F + 0.90, KB + 0.2), 28)
for k in range(4): a = k * 1.7; tube([(1.86 + math.cos(a) * 0.01, F + 0.92, KB + 0.2 + math.sin(a) * 0.01), (1.86 + math.cos(a) * 0.05, F + 1.17 + 0.02 * k, KB + 0.2 + math.sin(a) * 0.04)], [0.004, 0.009], "oak", seg=8)
lathe([(0, 0), (0.036, 0), (0.038, 0.17), (0.014, 0.23), (0.014, 0.28), (0, 0.28)], "ink", place(-1.42, F + 0.90, KB + 0.15), 24); lathe([(0, 0), (0.030, 0), (0.031, 0.13), (0.011, 0.18), (0.011, 0.22), (0, 0.22)], "leaf", place(-1.31, F + 0.90, KB + 0.13), 24)
pot_plant(2.02, KB + 0.18, 0.42, 9, y=F + 0.90, leaves=110, leaf=(0.055, 0.024), pot=(0.065, 0.11), mat="ceramic")

# the long table, its six chairs and one lamp
TX, TZ = 0.40, -0.22
M = place(TX, F, TZ)
bm = box_bm(-1.32, 1.32, 0.705, 0.742, -0.49, 0.49, 0.016, 3); finish(bm, "oak", at=M)
for s in (-1, 1):
    for q in (-1, 1): tube([(s * 1.02, 0.705, q * 0.32), (s * 1.10, 0, q * 0.40)], [0.034, 0.021], "oak", M, 14)
    box(s * 1.02 - 0.03, s * 1.02 + 0.03, 0.66, 0.705, -0.38, 0.38, "oak", at=M, bevel=0.004, grain="z")
for cx in (-0.42, 0.40, 1.22):
    chair(cx + rng.uniform(-0.02, 0.02), TZ + 0.66, 180 + rng.uniform(-5, 5)); chair(cx + rng.uniform(-0.02, 0.02), TZ - 0.66, rng.uniform(-5, 5))
box(-0.62, 0.62, 0.742, 0.7445, -0.17, 0.17, "wool", at=M, bevel=0)
lathe([(0, 0), (0.07, 0), (0.15, 0.04), (0.19, 0.085), (0.184, 0.087), (0.145, 0.047), (0.06, 0.012), (0, 0.012)], "ceramic", M @ place(0.10, 0.7445, 0.0), 44)
for k in range(5):
    a = k * 1.26; lathe([(0, 0), (0.022, 0.006), (0.036, 0.034), (0.030, 0.058), (0.010, 0.066), (0, 0.062)], ["leaf", "sage"][k % 2], M @ place(0.10 + math.cos(a) * 0.075 * (k < 4), 0.765 + 0.045 * (k == 4), math.sin(a) * 0.07 * (k < 4), k * 40, 20), 20)
for cx, h in ((-0.40, 0.17), (-0.33, 0.12)): lathe([(0, 0), (0.030, 0), (0.030, 0.012), (0.012, 0.02), (0.012, 0.03), (0.0115, 0.03 + h), (0, 0.03 + h)], "bedlinen" if h > 0.15 else "ceramic", M @ place(cx, 0.7445, 0.02), 20)
PY = F + 1.60
tube([(TX, PY + 0.30, TZ), (TX, 3.99, TZ)], 0.0045, "black"); lathe([(0, 3.965), (0.055, 3.965), (0.055, 3.998)], "black", place(TX, 0, TZ), 24)
lathe([(0.030, 0.34), (0.034, 0.30), (0.10, 0.275), (0.21, 0.20), (0.285, 0.09), (0.31, 0.0), (0.306, 0.0)][::-1], "ink", place(TX, PY, TZ), 56); lathe([(0.306, 0.0), (0.281, 0.088), (0.206, 0.196), (0.098, 0.270), (0, 0.29)][::-1], "brass", place(TX, PY, TZ), 56)
lathe([(0, 0.02), (0.042, 0.04), (0.058, 0.085), (0.042, 0.13), (0.02, 0.17), (0, 0.17)], "bulb", place(TX, PY, TZ), 24)
light("point", TX, PY + 0.07, TZ, 105, WARM, 0.055)
for x in (-0.9, 0.4, 1.7): downlight(x, 1.35, 3.998, 170, 80)
for x in (0.0, 1.5): downlight(2.45, x - 1.9, 3.998, 200, 58, (0.30, -1, 0))        # wash the end wall
light("area", 0.5, 3.96, -0.2, 30, WARM, 3.6, size_y=3.6)

# two framed ink drawings on the end wall
for z, s in ((-1.62, 1.0), (-0.72, 1.0)):
    M = place(2.886, F + 1.72, z, -90)
    for (x0, x1, y0, y1) in ((-0.36, 0.36, 0.475, 0.50), (-0.36, 0.36, -0.50, -0.475), (-0.36, -0.335, -0.475, 0.475), (0.335, 0.36, -0.475, 0.475)): box(x0, x1, y0, y1, 0, 0.032, "ink", at=M, bevel=0.002)
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((-0.335, -0.475, 0.012), (0.335, -0.475, 0.012), (0.335, 0.475, 0.012), (-0.335, 0.475, 0.012))])
    finish(bm, "drawing", at=M, smooth=0, fit=("xy", *((-0.335, 1.005) if z < -1 else (-1.005, 0.335)), -0.475, 0.475))

# =====================================================================  the suite
WB = -4 + T; BX = 6.05; BZ = WB + 0.10 + 1.03
box(4.15, 7.95, F + 0.001, F + 0.020, -2.95, 0.55, "wool", "goods", 0.008, 2)
# headboard: a low wall of oak slats with light washing up behind it
box(4.05, 8.05, F, F + 1.18, WB, WB + 0.05, "walnut", "goods", 0)
for i in range(74): box(4.06 + i * 0.054, 4.06 + i * 0.054 + 0.036, F + 0.02, F + 1.18, WB + 0.05, WB + 0.075, "oak", "goods", 0.003, grain="y")
box(4.03, 8.07, F + 1.18, F + 1.205, WB, WB + 0.095, "oak", "goods", 0.003)
light("area", BX, F + 1.215, WB + 0.045, 26, WARM, 3.9, aim=(0, 1, 0.05), size_y=0.03)
box(BX - 1.06, BX + 1.06, F + 0.14, F + 0.31, BZ - 1.02, BZ + 1.12, "oak", "goods", 0.012, 2, grain="z"); box(BX - 0.86, BX + 0.86, F, F + 0.14, BZ - 0.9, BZ + 0.86, "black", "goods", 0)
finish(box_bm(BX - 0.90, BX + 0.90, F + 0.31, F + 0.565, BZ - 1.02, BZ + 1.03, 0.06, 5), "bedlinen", smooth=60)
soft("duvet", "bedlinen", place(BX, F + 0.312, BZ)); soft("bedthrow", "rust", place(BX, F + 0.312, BZ), ratio=0.5)
for s in (-1, 1):
    soft("bedpillow", "bedlinen", place(BX + s * 0.43, F + 0.70, BZ - 0.80, 180 * (s > 0), 22 * (1 if s < 0 else -1), 0), ratio=0.7)
    soft("bedpillow", "sage", place(BX + s * 0.42, F + 0.86, BZ - 0.80, 2 * s, 60, 2 * s), ratio=0.7)
soft("lumbar", "charcoal", place(BX + 0.04, F + 0.76, BZ - 0.50, 3, 56, 0), ratio=0.6)
for s in (-1, 1):
    x = BX + s * 1.42
    box(x - 0.27, x + 0.27, F + 0.30, F + 0.50, WB + 0.075, WB + 0.48, "walnut", "goods", 0.006, 2); box(x - 0.255, x + 0.255, F + 0.315, F + 0.485, WB + 0.48, WB + 0.486, "oak", "goods", 0.002)
    table_lamp(x + s * 0.04, F + 0.50, WB + 0.26, 1.25, 20)
books_flat(BX - 1.36, F + 0.50, WB + 0.40, 80, 2, 15); lathe([(0, 0), (0.030, 0), (0.033, 0.09), (0.030, 0.09), (0.028, 0.012), (0, 0.012)], "ceramic", place(BX + 1.29, F + 0.50, WB + 0.40), 24)

# a stone bath by the window: one egg-shaped loop, drawn at rising heights, outside then in
def tub(x, z, L, W, H):
    seg = 64; bm = bmesh.new(); rows = []
    for k, y in ((0.80, 0.0), (0.83, 0.02), (0.90, 0.22), (0.975, 0.44), (1.0, H - 0.012), (0.992, H), (0.945, H), (0.93, H - 0.012), (0.88, 0.36), (0.80, 0.18), (0.66, 0.115), (0.0, 0.10)):
        row = []
        for i in range(seg):
            a = 2 * math.pi * i / seg; c, s = math.cos(a), math.sin(a); n = 2.7
            row.append(bm.verts.new((np.sign(c) * abs(c) ** (2 / n) * W / 2 * k, y, np.sign(s) * abs(s) ** (2 / n) * L / 2 * k)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(seg):
            j = (i + 1) % seg; bm.faces.new((a[i], b[i], b[j], a[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    finish(bm, "bath", at=place(x, F, z), smooth=40)
tub(7.90, 2.05, 1.72, 0.84, 0.57)
soft("towel", "sofa", place(7.90 - 0.395, F + 0.572, 1.62, 90), ratio=0.6)
tube(curve([(7.22, F, 2.55), (7.22, F + 0.82, 2.55), (7.27, F + 0.98, 2.53), (7.42, F + 1.0, 2.47), (7.50, F + 0.93, 2.44)], 8), 0.014, "brass", seg=12)
lathe([(0, 0), (0.05, 0), (0.05, 0.01), (0.02, 0.018)], "brass", place(7.22, F, 2.55), 28); tube([(7.22, F + 0.70, 2.55), (7.20, F + 0.70, 2.48)], 0.008, "brass"); tube([(7.18, F + 0.66, 2.62), (7.18, F + 0.86, 2.62)], 0.011, "brass"); tube([(7.18, F + 0.76, 2.62), (7.22, F + 0.76, 2.55)], 0.007, "brass")
# a timber stool beside it
M = place(6.92, F, 1.30)
lathe([(0, 0.40), (0.155, 0.40), (0.165, 0.412), (0.165, 0.43), (0.158, 0.438), (0, 0.436)], "walnut", M, 40)
for k in range(3): a = 2.1 * k + 0.3; tube([(math.cos(a) * 0.09, 0.405, math.sin(a) * 0.09), (math.cos(a) * 0.15, 0, math.sin(a) * 0.15)], [0.017, 0.011], "walnut", M, 10)
lathe([(0, 0), (0.035, 0), (0.035, 0.09), (0.030, 0.09), (0.030, 0.06), (0, 0.06)], "ink", M @ place(0.05, 0.437, 0.03), 24); lathe([(0, 0), (0.028, 0), (0.028, 0.03), (0, 0.032)], "ceramic", M @ place(-0.06, 0.437, -0.03), 24)
pot_plant(8.42, -3.38, 1.75, 17, leaves=240, leaf=(0.15, 0.06), pot=(0.20, 0.36), mat="clay")
curtain("z", 8.72, 1.32, 1.80, F + 0.01, 4.56, 6, 0.05, 8); curtain("z", 8.72, -3.05, -2.62, F + 0.01, 4.56, 5, 0.05, 9)
for x, z in ((4.4, 0.9), (6.0, 0.9), (7.9, 2.05), (4.4, -1.6), (7.9, -1.4)): downlight(x, z, 4.6, 260, 74)
light("area", 6.0, 4.55, -0.2, 62, WARM, 3.6, size_y=4.6)

# =====================================================================  lights outside
for x in (-8.25, -6.75, -5.25, -3.75, -2.25, -0.75, 0.75, 2.2): downlight(x, 3.72, 3.998, 330, 84)
for x in (3.9, 8.3):                                   # up-and-down lights on the boards
    lathe([(0, -0.09), (0.034, -0.09), (0.034, 0.09), (0, 0.09)], "steel", place(x, F + 1.85, 3.5 + T + 0.055), 20)
    for s in (-1, 1): light("spot", x, F + 1.85 + s * 0.10, 3.5 + T + 0.055, 150, WARM, 0.025, (0, s, -0.12), 66, 0.85)
r = np.random.default_rng(77)
for i in range(9):                                     # low posts along the path
    z = 8.6 + i * 3.6; x = -2.4 + (1.5 if i % 2 else -1.5)
    lathe([(0, 0), (0.035, 0), (0.035, 0.52), (0, 0.52)], "steel", place(x, 0, z), 18, "goods"); lathe([(0, 0.56), (0.075, 0.56), (0.075, 0.585), (0, 0.59)], "steel", place(x, 0, z), 24, "goods"); lathe([(0.030, 0.52), (0.030, 0.56)], "bulb", place(x, 0, z), 18, "goods")
    light("spot", x, 0.55, z, 26, WARM, 0.03, (0, -1, 0), 152, 0.6)

json.dump(LAMPS, open(os.path.join(OUT, "lamps.json"), "w"))
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
print("BUILT", len(bpy.data.objects), "objects", tris, "tris", flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "house.blend"), compress=False)
