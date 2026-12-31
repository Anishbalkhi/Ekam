"""
Textures for the tower on the first screen (model/tower.py), made from scratch with numpy, all tiling.
  "C:/Program Files/Blender Foundation/Blender 5.3/5.3/python/bin/python.exe" model/towertex.py
Writes model/out/tex/tw_*.png. The size each covers, in metres, is TILE in tower.py.
"""
import os, struct, sys, zlib
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from textures import save, field, step, mix, normal, cells, OUT


def save_rgba(name, a):
    b = (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8); h, w, _ = b.shape
    raw = np.concatenate([np.zeros((h, 1), np.uint8), b.reshape(h, w * 4)], 1).tobytes()
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    with open(os.path.join(OUT, name + ".png"), "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b""))
    print("wrote", name, w, h, flush=True)


n = 1024
yy, xx = np.mgrid[0:n, 0:n] / n

# facade plaster, 4 m: a warm white paint over render, faint trowel clouds, and rain streaks running down
big, mid = field(n, n, 1, 2.4, 2), field(n, n, 2, 1.6, 6)
streak = np.clip(field(n, n, 3, 1.4, 3, sx=0.35, sy=9), 0, None)          # long, thin, vertical
grit = field(n, n, 4, 0.3, 90)
v = 0.5 + big * 0.10 + mid * 0.06 + grit * 0.02
c = mix((0.90, 0.875, 0.83), (0.83, 0.80, 0.75), np.clip(v, 0, 1)) * (1 - streak[..., None] * 0.07)
save("tw_plaster_c", c); save("tw_plaster_n", normal(mid * 0.8 + grit * 0.35, 0.6))

# stone cladding, 2.4 x 2.4 m: 1.2 x 0.6 m slabs, each its own shade, with dark joints
r = np.random.default_rng(5); X, Y = xx * 2, yy * 4
row = np.floor(Y).astype(int); off = (row % 2) * 0.5; col = np.floor(X + off).astype(int)
shade = r.uniform(-1, 1, (8, 8))[row % 8, col % 8]
fx, fy = (X + off) % 1, Y % 1
joint = np.minimum(np.minimum(fx, 1 - fx) * 1.2, np.minimum(fy, 1 - fy) * 0.6) < 0.004
vein = field(n, n, 6, 1.2, 4, sx=3)
c = mix((0.56, 0.50, 0.44), (0.44, 0.39, 0.34), np.clip(0.5 + shade * 0.25 + vein * 0.12, 0, 1)); c[joint] *= 0.55
save("tw_stone_c", c); save("tw_stone_n", normal(-joint.astype(float) * 3.0 + vein * 0.2, 0.8))

# pavers, 2 m: 0.2 x 0.1 m blocks in a herringbone-like basket weave, two tones of grey-beige
X, Y = xx * 10, yy * 10; cx, cy = np.floor(X).astype(int), np.floor(Y).astype(int); fx, fy = X % 1, Y % 1
turn = (cx + cy) % 2 == 0; a = np.where(turn, fx, fy); b = np.where(turn, fy, fx)
half = np.floor(b * 2).astype(int); g = np.minimum(np.minimum(a, 1 - a), np.minimum((b * 2) % 1, 1 - (b * 2) % 1) * 0.5)
tone = r.uniform(-1, 1, (20, 20, 2))[cy % 20, cx % 20, half % 2]
c = mix((0.60, 0.57, 0.52), (0.47, 0.44, 0.40), np.clip(0.5 + tone * 0.3 + field(n, n, 7, 1.5, 3) * 0.15, 0, 1))
gap = g < 0.03; c[gap] *= 0.6
save("tw_paver_c", c); save("tw_paver_n", normal(-gap.astype(float) * 2.0 + field(n, n, 8, 0.4, 60) * 0.2, 0.7))

# asphalt, 4 m: dark grain with tar patches and lighter worn tracks
c = np.repeat((0.17 + field(n, n, 9, 0.2, 120) * 0.025 + field(n, n, 10, 2, 3) * 0.02 - np.clip(field(n, n, 11, 1.8, 4), 0.8, None) * 0.03)[..., None], 3, 2) * np.array([1, 0.99, 0.97])
save("tw_asphalt_c", c)

# lawn ground, 6 m: grass seen from afar, with mowing stripes and drier patches
mow = 0.5 + 0.5 * np.sign(np.sin(xx * np.pi * 6)); dry = np.clip(field(n, n, 12, 2.2, 2) * 0.6, 0, 1)
c = mix((0.20, 0.30, 0.12), (0.30, 0.38, 0.16), np.clip(0.45 + mow * 0.12 + field(n, n, 13, 0.6, 40) * 0.12, 0, 1))
c = mix(c, (0.42, 0.40, 0.24), dry * 0.45)
save("tw_lawn_c", c)

# roof terrace, 3 m: 0.6 m square tiles, sun-faded, with grout
X, Y = xx * 5, yy * 5; fx, fy = X % 1, Y % 1; gr = np.minimum(np.minimum(fx, 1 - fx), np.minimum(fy, 1 - fy)) < 0.012
t = r.uniform(-1, 1, (5, 5))[np.floor(Y).astype(int) % 5, np.floor(X).astype(int) % 5]
c = mix((0.72, 0.66, 0.58), (0.62, 0.56, 0.49), np.clip(0.5 + t * 0.25 + field(n, n, 14, 1.4, 3) * 0.2, 0, 1)); c[gr] *= 0.7
save("tw_roof_c", c)

# solar panel, 1 x 2 m: 6 x 12 dark blue cells with silver lines and an aluminium edge
X, Y = xx * 6, yy * 12; fx, fy = X % 1, Y % 1
line = (np.minimum(fx, 1 - fx) < 0.03) | (np.minimum(fy, 1 - fy) < 0.03)
c = np.zeros((n, n, 3)) + np.array([0.05, 0.08, 0.16]); c += field(n, n, 15, 2, 2)[..., None] * 0.01
c[line] = (0.35, 0.37, 0.40); edge = (xx < 0.015) | (xx > 0.985) | (yy < 0.008) | (yy > 0.992); c[edge] = (0.62, 0.63, 0.64)
save("tw_solar_c", c)

# scrub and earth around the plot, 12 m
c = mix((0.36, 0.31, 0.23), (0.27, 0.30, 0.16), np.clip(0.5 + field(n, n, 16, 2.0, 2) * 0.35 + field(n, n, 17, 0.8, 20) * 0.15, 0, 1))
save("tw_scrub_c", c)

# neighbouring buildings, 12 x 12 m of facade: plaster, 4 floors, windows; a second picture says which windows glow
c = np.zeros((n, n, 3)) + np.array([0.70, 0.67, 0.62]); c *= (1 + field(n, n, 18, 2, 2) * 0.05)[..., None]
glow = np.zeros((n, n, 3))
Y, X = yy * 4, xx * 6; fy, fx = Y % 1, X % 1; cy, cx = np.floor(Y).astype(int), np.floor(X).astype(int)
win = (fx > 0.2) & (fx < 0.8) & (fy > 0.28) & (fy < 0.78)
c[win] = (0.10, 0.11, 0.13)
band = (fy < 0.06); c[band] *= 0.85
on = r.random((4, 6)) < 0.38; tint = r.choice([0, 1, 2], (4, 6), p=[0.6, 0.25, 0.15])
cols = np.array([(1.0, 0.66, 0.34), (1.0, 0.86, 0.66), (0.72, 0.84, 1.0)])
lit = win & on[cy, cx]
glow[lit] = cols[tint[cy, cx]][lit] * (0.7 + 0.3 * (1 - np.abs(fx[lit] - 0.5) * 2))[..., None]
save("tw_city_c", c); save("tw_city_e", glow)

# palm frond card, 1 x 4 m (RGBA): a midrib with drooping leaflets either side
w, h = 256, 1024; y, x = np.mgrid[0:h, 0:w]; u = (x / w - 0.5) * 2; t = y / h
a = np.zeros((h, w))
rib = np.abs(u) < 0.025 + 0.02 * (1 - t)
a[rib] = 1
for k in range(70):
    t0 = 0.06 + k * 0.0133; L = 0.95 * np.sin(np.pi * min(1, t0 * 1.05)) ** 0.6
    for s in (-1, 1):
        # each leaflet: a thin band leaving the rib, angled forward and drooping
        uu = s * u; along = uu / max(L, 0.05)
        yc = t0 + along * 0.08 + along ** 2 * 0.05
        m = (uu > 0) & (uu < L) & (np.abs(t - yc) < 0.0045 * (1 - along * 0.7))
        a[m] = 1
col = np.zeros((h, w, 4)); g = 0.75 + 0.25 * np.clip(field(h, w, 19, 1.5, 4) * 0.5 + 0.5, 0, 1)
col[..., 0], col[..., 1], col[..., 2] = 0.22 * g, 0.32 * g, 0.12 * g
col[rib, 0:3] = (0.45, 0.42, 0.25)
col[..., 3] = a
save_rgba("tw_frond", col)
