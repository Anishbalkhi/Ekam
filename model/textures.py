"""
Surface textures for the house in section 1, made from scratch with numpy.
Every one of them tiles. Run with Blender's own Python (it ships with numpy):

  "C:/Program Files/Blender Foundation/Blender 5.3/5.3/python/bin/python.exe" model/textures.py

Writes PNG files to model/out/tex. *_c is colour, *_n a normal map, *_r roughness.
"""
import os, struct, sys, zlib
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "tex")
os.makedirs(OUT, exist_ok=True)


# ---------- tools ----------
def save(name, a):
    a = np.clip(a, 0, 1)
    if a.ndim == 2:
        a = np.repeat(a[:, :, None], 3, 2)
    b = (a * 255 + 0.5).astype(np.uint8)
    h, w, _ = b.shape
    raw = np.concatenate([np.zeros((h, 1), np.uint8), b.reshape(h, w * 3)], 1).tobytes()
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    with open(os.path.join(OUT, name + ".png"), "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b""))
    print("wrote", name, w, h, flush=True)


def field(h, w, seed, beta=2.0, lo=1.0, sx=1.0, sy=1.0, hi=None):
    """Smooth random field that tiles, mean 0, spread 1. beta: how soft. lo: largest blotch (cycles per tile).
    sx, sy stretch it: a big sx makes streaks along x."""
    r = np.random.default_rng(seed)
    f = np.fft.rfft2(r.standard_normal((h, w)))
    fy = np.fft.fftfreq(h)[:, None] * h * sy
    fx = np.fft.rfftfreq(w)[None, :] * w * sx
    k = np.sqrt(fx * fx + fy * fy)
    amp = 1 / np.maximum(k, lo) ** (beta / 2 + 0.5)
    amp[k < lo * 0.5] = 0
    if hi:
        amp *= np.exp(-((k / hi) ** 2))
    a = np.fft.irfft2(f * amp, (h, w))
    return (a - a.mean()) / (a.std() + 1e-9)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    t = t[..., None] if np.ndim(t) == 2 else t
    return np.asarray(a) * (1 - t) + np.asarray(b) * t


def normal(height, strength):
    """height in pixels-of-depth; the lower the pixel row, the higher v (glTF and Blender agree on this)."""
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.5 * strength
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5 * strength
    n = np.stack([-dx, dy, np.ones_like(dx)], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True) * 0.5 + 0.5


def warp(a, dx, dy):
    """Reads a at positions shifted by dx, dy pixels, wrapping round the edges."""
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float64)
    x = (x + dx) % w
    y = (y + dy) % h
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    x0 %= w; y0 %= h
    x1, y1 = (x0 + 1) % w, (y0 + 1) % h
    if a.ndim == 3:
        fx, fy = fx[..., None], fy[..., None]
    return (a[y0, x0] * (1 - fx) + a[y0, x1] * fx) * (1 - fy) + (a[y1, x0] * (1 - fx) + a[y1, x1] * fx) * fy


def cells(h, w, n, seed, jitter=0.9):
    """Worley cells: distance to the nearest and second nearest point, and the nearest one's number."""
    r = np.random.default_rng(seed)
    pts = (np.stack(np.meshgrid(np.arange(n), np.arange(n), indexing="xy"), -1) + 0.5 + (r.random((n, n, 2)) - 0.5) * jitter)
    y, x = np.mgrid[0:h, 0:w]
    px, py = (x + 0.5) / w * n, (y + 0.5) / h * n
    cx, cy = np.floor(px).astype(int), np.floor(py).astype(int)
    d1 = np.full((h, w), 9.0); d2 = d1.copy(); who = np.zeros((h, w), int)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            gx, gy = cx + ox, cy + oy
            p = pts[gy % n, gx % n]
            d = np.hypot(p[..., 0] + (gx - gx % n) - px, p[..., 1] + (gy - gy % n) - py)
            near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d))
            who = np.where(near, (gy % n) * n + gx % n, who)
            d1 = np.where(near, d, d1)
    return d1, d2, who


# ---------- wood: each board is cut out of a pretend log, so the grain arches the way real boards do ----------
def boards(h, w, metres, strips, seed, gap, spread, lengths):
    """x runs along the grain. Returns ring darkness, fibre, pores, per-board tone, gap mask."""
    r = np.random.default_rng(seed)
    ring = np.zeros((h, w)); tone = np.zeros((h, w)); hue = np.zeros((h, w)); cut = np.zeros((h, w))
    y = np.arange(h) / h * metres
    x = np.arange(w) / w
    sw = metres / strips
    for s in range(strips):
        rows = slice(int(round(s * h / strips)), int(round((s + 1) * h / strips)))
        yy = y[rows][:, None] - s * sw
        ends = np.sort((r.random() + np.arange(lengths) / lengths + (r.random(lengths) - 0.5) * 0.35 / lengths) % 1)
        idx = np.searchsorted(ends, x) % lengths
        if gap:
            g = np.min(np.abs((x[None, :] - ends[:, None] + 0.5) % 1 - 0.5), 0) * metres
            cut[rows] = np.maximum(step(gap * 1.4, gap * 0.5, np.minimum(yy, sw - yy)), step(gap * 1.4, gap * 0.5, g)[None, :])
        for i in range(lengths):
            cols = idx == i
            flat = r.random() < 0.3                        # three boards in ten show arches, the rest run straight
            centre = r.uniform(0.2, 0.8) * sw if flat else r.choice([-1, 1]) * r.uniform(0.9, 2.4) * sw + sw / 2
            depth = r.uniform(0.05, 0.09) if flat else r.uniform(0.03, 0.12)
            wob = np.zeros(w); dep = np.zeros(w)
            for k in range(1, 5):
                wob += r.normal() * 0.005 / k * np.sin(2 * np.pi * (k * x + r.random()))
                dep += r.normal() * (0.030 if flat else 0.008) / k ** 2.2 * np.sin(2 * np.pi * (k * x + r.random()))
            rad = np.hypot(yy - centre + wob[None, :], depth + dep[None, :])
            grow = r.uniform(0.0045, 0.0085)
            t = rad / grow + r.random() * 9
            t += 0.35 * np.sin(t * 0.37 + r.random() * 6)  # good years and bad years
            f = t % 1
            line = step(0.25, 0.86, f) * step(1.0, 0.93, f)
            strength = 0.55 + 0.45 * np.sin(np.floor(t) * 2.4 + 1.0)
            block = np.broadcast_to(cols[None, :], line.shape)
            ring[rows] = np.where(block, line * strength, ring[rows])
            tone[rows] = np.where(block, r.normal() * spread, tone[rows])
            hue[rows] = np.where(block, r.normal(), hue[rows])
    return ring, tone, hue, cut


def wood(name, size, metres, strips, seed, gap, spread, lengths, light, dark, normal_strength):
    ring, tone, hue, cut = boards(size, size, metres, strips, seed, gap, spread, lengths)
    soft = field(size, size, seed + 1, 1.6, 2, sx=26)
    fibre = field(size, size, seed + 2, 0.6, 24, sx=46)
    pores = step(1.35, 2.5, field(size, size, seed + 3, 0.2, 90, sx=30)) * (0.35 + 0.65 * ring)
    ring = warp(ring, field(size, size, seed + 4, 2, 4) * 2.0, field(size, size, seed + 5, 2, 6, sx=6) * 1.5)
    t = np.clip(0.24 + ring * 0.34 + soft * 0.10 + fibre * 0.075 + tone * 0.5, 0, 1)
    c = mix(light, dark, t)
    c *= (1 + tone * 0.55)[..., None]
    c *= 1 + hue[..., None] * np.array([0.012, 0.0, -0.022])
    c *= (1 - pores * 0.34)[..., None]
    c *= (1 - cut * 0.82)[..., None]
    save(name + "_c", c)
    height = -ring * 0.35 - pores * 1.0 + fibre * 0.10 - cut * 5.0
    save(name + "_n", normal(height, normal_strength))
    if gap:
        save(name + "_r", np.clip(0.40 + ring * 0.08 + pores * 0.2 + field(size, size, seed + 6, 2.2, 2) * 0.035 + cut * 0.4, 0, 1))


def main():
    pick = sys.argv[1:]
    want = lambda n: not pick or n in pick

    if want("oak_floor"):   # 2.4 m tile, boards 0.2 m wide
        wood("oak_floor", 2048, 2.4, 12, 11, 0.0016, 0.13, 2, (0.735, 0.620, 0.490), (0.535, 0.420, 0.310), 0.55)
    if want("oak"):         # 1.2 m tile, glued strips 0.15 m wide: furniture and joinery
        wood("oak", 1024, 1.2, 8, 47, 0, 0.05, 1, (0.725, 0.605, 0.470), (0.525, 0.405, 0.290), 0.35)

    if want("clad"):        # 1.2 m tile, dark stained boards 0.15 m wide: the outside walls
        wood("clad", 1024, 1.2, 8, 83, 0.005, 0.10, 1, (0.265, 0.235, 0.21), (0.135, 0.12, 0.11), 1.1)
    if want("deck"):        # 2.4 m tile, weathered decking 0.15 m wide
        wood("deck", 1024, 2.4, 16, 29, 0.006, 0.09, 1, (0.56, 0.485, 0.41), (0.375, 0.315, 0.262), 0.9)

    if want("plaster"):     # 2 m tile, hand-trowelled lime plaster
        n = 1024
        big, mid = field(n, n, 60, 2.4, 1.5), field(n, n, 61, 1.8, 6)
        strokes = field(n, n, 62, 1.2, 8, sx=3) * 0.6 + field(n, n, 63, 1.2, 8, sy=3) * 0.6
        save("plaster_c", mix((0.86, 0.835, 0.79), (0.80, 0.77, 0.72), np.clip(0.5 + big * 0.2 + mid * 0.12, 0, 1)) + (strokes * 0.006)[..., None])
        save("plaster_n", normal(strokes * 1.0 + mid * 1.2 + field(n, n, 64, 0.4, 60) * 0.12, 0.5))

    if want("linen"):       # 0.25 m tile, a plain weave with uneven yarn
        n, yarns = 512, 64
        y, x = np.mgrid[0:n, 0:n] / n
        wx, wy = field(n, n, 70, 1.6, 3) * 0.0022, field(n, n, 71, 1.6, 3) * 0.0022
        u, v = (x + wx) * yarns, (y + wy) * yarns
        over = ((np.floor(u) + np.floor(v)) % 2) == 0
        pu, pv = np.abs(np.sin(np.pi * u)), np.abs(np.sin(np.pi * v))
        thick = field(n, n, 72, 0.8, 9, sx=14) * 0.045 * over + field(n, n, 73, 0.8, 9, sy=14) * 0.045 * ~over
        hgt = np.where(over, pv * (0.55 + 0.45 * pu), pu * (0.55 + 0.45 * pv)) + thick
        save("linen_c", np.repeat(np.clip(0.80 + (hgt - 0.55) * 0.26 + thick * 0.35 + field(n, n, 74, 0.3, 40) * 0.018, 0, 1)[..., None], 3, 2))
        save("linen_n", normal(hgt * 2.2, 0.9))

    if want("stone"):       # 1.6 m tile, pale veined stone: worktop, hearth
        n = 1024
        base = field(n, n, 80, 2.2, 2)
        dx, dy = field(n, n, 81, 2.4, 1.5) * 60, field(n, n, 82, 2.4, 1.5) * 60
        v1 = np.exp(-np.abs(warp(field(n, n, 83, 5.0, 1.0, hi=30), dx * 0.4, dy * 0.4)) * 34)
        v2 = np.exp(-np.abs(warp(field(n, n, 84, 4.4, 2, hi=40), dx * 0.4, dy * 0.4)) * 44) * step(-0.3, 1.2, field(n, n, 85, 2.4, 1.5))
        c = mix((0.83, 0.815, 0.785), (0.72, 0.70, 0.665), np.clip(0.5 + base * 0.25, 0, 1))
        c = mix(c, (0.46, 0.43, 0.39), np.clip(v1 * 0.42 + v2 * 0.22, 0, 1))
        save("stone_c", c + field(n, n, 86, 0.4, 60)[..., None] * 0.008)

    if want("slate"):       # 1.6 m tile, split grey stone: pavers, plinth, steps
        n = 1024
        a, b, g = field(n, n, 90, 2.2, 2), field(n, n, 91, 1.4, 10), field(n, n, 92, 0.4, 70)
        c = mix((0.46, 0.45, 0.43), (0.32, 0.315, 0.305), np.clip(0.5 + a * 0.26 + b * 0.14, 0, 1))
        c = mix(c, (0.50, 0.44, 0.35), step(0.7, 2.0, field(n, n, 93, 2.0, 3)) * 0.4)
        save("slate_c", c + g[..., None] * 0.018)
        save("slate_n", normal(a * 4 + b * 2.2 + g * 0.35, 0.55))

    if want("gravel"):      # 1 m tile
        n = 1024
        d1, d2, who = cells(n, n, 30, 100)
        e1, e2, who2 = cells(n, n, 58, 101)
        r = np.random.default_rng(5)
        dome = np.sqrt(np.clip(1 - (d1 / 0.62) ** 2, 0, 1)) * step(0.0, 0.16, d2 - d1)
        dome2 = np.sqrt(np.clip(1 - (e1 / 0.66) ** 2, 0, 1)) * step(0.0, 0.18, e2 - e1)
        top = (r.random(900)[who] > 0.30) & (dome > 0.42)
        tone = np.where(top, r.random(900)[who], r.random(3364)[who2])
        warm = np.where(top, r.random(900)[who], r.random(3364)[who2])
        c = mix((0.40, 0.375, 0.335), (0.66, 0.63, 0.575), tone)
        c = mix(c, (0.56, 0.47, 0.36), step(0.72, 1.0, warm) * 0.55)
        h = np.where(top, dome * 1.0 + 0.5, dome2 * 0.55)
        c = c * (0.42 + 0.58 * step(0.0, 0.75, h))[..., None]
        save("gravel_c", c * (1 + field(n, n, 102, 0.8, 30) * 0.05)[..., None])
        save("gravel_n", normal(h * 14, 0.5))

    if want("ground"):      # 4 m tile, what shows between the grass: thatch, soil and moss
        n = 1024
        thatch = field(n, n, 110, 0.7, 40, sx=6) * 0.5 + field(n, n, 111, 0.7, 40, sy=6) * 0.5
        a, b = field(n, n, 112, 1.8, 3), field(n, n, 113, 1.5, 8)
        c = mix((0.20, 0.215, 0.105), (0.33, 0.31, 0.165), np.clip(0.5 + a * 0.24 + thatch * 0.16, 0, 1))
        c = mix(c, (0.215, 0.17, 0.115), step(0.6, 1.9, b) * 0.6)
        save("ground_c", c * (1 + thatch * 0.12)[..., None])

    if want("rug"):         # the whole rug, 3.2 x 2.4 m: cream wool, a hand-drawn dark lattice
        w, h = 1536, 1152
        y, x = np.mgrid[0:h, 0:w]
        mx, my = x / w * 3.2, y / h * 2.4
        wob = field(h, w, 120, 2.2, 2) * 0.012 + field(h, w, 121, 1.4, 10) * 0.004
        wob2 = field(h, w, 122, 2.2, 2) * 0.012 + field(h, w, 123, 1.4, 10) * 0.004
        a = (mx + wob) / 0.8 + (my + wob2) / 0.6
        b = (mx + wob) / 0.8 - (my + wob2) / 0.6
        near = np.minimum(np.abs(a - np.round(a)), np.abs(b - np.round(b))) * 0.48
        line = step(0.013, 0.007, near)
        line *= 0.72 + 0.28 * step(-1, 0.6, field(h, w, 124, 1.0, 14))
        inset = np.minimum(np.minimum(mx, 3.2 - mx), np.minimum(my, 2.4 - my)) + wob * 0.4
        line *= step(0.13, 0.15, inset)
        line = np.maximum(line, step(0.006, 0.003, np.abs(inset - 0.10)) * 0.9)
        pile = field(h, w, 125, 0.4, 90) * 0.5 + field(h, w, 126, 1.0, 30, sx=2) * 0.5
        c = mix((0.80, 0.755, 0.68), (0.70, 0.645, 0.56), np.clip(0.4 + field(h, w, 127, 2.2, 2) * 0.22, 0, 1))
        c = mix(c, (0.215, 0.19, 0.165), line * 0.92)
        save("rug_c", c * (1 + pile * 0.075)[..., None])
        save("rug_n", normal(pile * 1.6 - line * 0.8, 0.6))

    if want("art"):         # the lounge picture: hills at dusk in a few washes of ink (ink, clay, gold)
        w, h = 1024, 768
        y, x = np.mgrid[0:h, 0:w]
        v, u = y / h, x / w
        paper = 1 + field(h, w, 130, 0.5, 60) * 0.018 + field(h, w, 131, 2.0, 2) * 0.018
        c = mix((0.86, 0.80, 0.70), (0.80, 0.66, 0.50), step(0.0, 0.62, v))
        sun = np.hypot((u - 0.63) * w / h, v - 0.33)
        c = mix(c, (0.72, 0.50, 0.23), step(0.092, 0.088, sun + field(h, w, 132, 1.2, 20) * 0.0012) * (0.86 + 0.1 * np.clip(field(h, w, 133, 1.6, 6), -1, 1)))
        for i, (base, amp, col) in enumerate([(0.50, 0.055, (0.62, 0.52, 0.42)), (0.60, 0.07, (0.46, 0.38, 0.32)), (0.70, 0.075, (0.27, 0.245, 0.23)), (0.84, 0.06, (0.135, 0.125, 0.12))]):
            prof = np.zeros(w); r = np.random.default_rng(300 + i)
            for k in range(1, 26):
                prof += r.normal() / k ** 1.35 * np.sin(2 * np.pi * (k * np.arange(w) / w * 0.8 + r.random()))
            top = base + prof[None, :] * amp * 0.62
            wash = 0.80 + 0.20 * np.exp(-(v - top) * 9) + field(h, w, 134 + i, 2.0, 3) * 0.05
            c = mix(c, col, step(-0.002, 0.003, v - top) * np.clip(wash, 0, 1))
        m = np.minimum(np.minimum(u * w, w - u * w), np.minimum(v * h, h - v * h))
        c = mix((0.90, 0.875, 0.83), c, step(70, 72, m + field(h, w, 139, 1.2, 20) * 1.0))
        save("art_c", c * paper[..., None])

    if want("drawing"):     # two brush drawings side by side: a reed, and the hills
        w, h = 1024, 726
        y, x = np.mgrid[0:h, 0:w]
        paper = 1 + field(h, w, 150, 0.5, 60) * 0.016 + field(h, w, 151, 2.0, 2) * 0.014
        c = np.ones((h, w, 3)) * (0.885, 0.855, 0.80)
        r = np.random.default_rng(8); ink = np.zeros((h, w)); dry = field(h, w, 152, 0.8, 30)
        for k in range(9):                                      # stems: long arcs that thin out as they rise
            x0, lean, top, thick = 256 + r.normal() * 14, r.uniform(-150, 150), r.uniform(80, 330), r.uniform(1.6, 5.5)
            t = np.clip((h - 90 - y) / (h - 90 - top), 0, 1)
            d = np.abs(x - (x0 + lean * t ** 1.8))
            on = (y > top) & (y < h - 90)
            ink = np.maximum(ink, on * step(thick * (1.05 - t) + 0.9, thick * (1.05 - t) - 0.7, d) * np.clip(0.82 + dry * 0.10 * t, 0, 1))
        for k, (cy, hh, lo) in enumerate(((300, 60, 0.30), (400, 70, 0.52), (520, 64, 0.86))):   # hills, one wash each
            u = np.arange(w) / w; prof = sum(r.normal() / q ** 1.4 * np.sin(2 * np.pi * (q * u * 1.7 + r.random())) for q in range(1, 18))
            top = cy + prof[None, :] * hh * 0.7
            wash = step(0, 3, y - top) * step(620, 600, y + dry * 3) * step(590, 594, x + dry * 2) * step(966, 962, x + dry * 2)
            ink = np.maximum(ink, wash * np.clip(lo * (0.72 + 0.28 * np.exp(-(y - top) / 26)) + field(h, w, 160 + k, 2.0, 3) * 0.03, 0, 1))
        sun = np.hypot(x - 850, y - 190)
        c = mix(c, (0.13, 0.125, 0.12), np.clip(ink, 0, 1) * 0.93)
        c = mix(c, (0.70, 0.33, 0.17), step(36, 34, sun + dry * 0.6) * 0.88)
        save("drawing_c", c * paper[..., None])


if __name__ == "__main__":
    main()
