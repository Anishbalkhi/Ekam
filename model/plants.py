"""Trees, grown branch by branch. Used far off in the painted backdrop and, with leaf pictures, near the house."""
import math
import numpy as np


def unit(v):
    return v / (np.linalg.norm(v) + 1e-9)


class Tree:
    """verts/faces of the wood, and a list of leaf sprays: place, direction, size, how deep inside the crown (0 rim, 1 heart)."""

    def __init__(self, seed, height=8.0, stems=1, first=0.32, spread=0.9, droop=0.0, levels=3, girth=0.011, sides=7, spray=0.55, thick=1.0, twigs=3):
        self.r = np.random.default_rng(seed)
        self.v, self.f, self.uv = [], [], []
        self.sprays = []
        self.h, self.first, self.spread, self.droop, self.levels, self.sides, self.size, self.thick, self.twigs = height, first, spread, droop, levels, sides, spray, thick, twigs
        for s in range(stems):
            a = 6.283 * s / max(1, stems) + self.r.random()
            lean = 0.0 if stems == 1 else 0.17
            self.grow(np.array([math.cos(a) * 0.16 * (stems > 1), -0.15, math.sin(a) * 0.16 * (stems > 1)]), unit(np.array([math.cos(a) * lean, 1, math.sin(a) * lean])), height * self.r.uniform(0.86, 1.0), height * girth, 0)
        c = np.array([s[0] for s in self.sprays]); self.mid = c.mean(0); ext = np.percentile(np.abs(c - self.mid), 92, axis=0) + 0.2
        self.depth = np.clip(1 - np.linalg.norm((c - self.mid) / ext, axis=1), 0, 1)

    def tube(self, pts, rad):
        n = self.sides if rad[0] > 0.03 else (5 if rad[0] > 0.012 else 3)
        base = len(self.v); side = None; run = 0
        for i, p in enumerate(pts):
            t = unit(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
            if side is None:
                side = unit(np.cross(t, [0.3, 0.2, 1]))
            side = unit(side - t * side.dot(t)); up = np.cross(side, t)
            if i: run += np.linalg.norm(p - pts[i - 1])
            for k in range(n):
                a = 6.28318 * k / n
                self.v.append(p + (side * math.cos(a) + up * math.sin(a)) * rad[i]); self.uv.append((k / n, run))
        for i in range(len(pts) - 1):
            for k in range(n):
                a, b = base + i * n + k, base + i * n + (k + 1) % n
                self.f.append((a, b, b + n)); self.f.append((a, b + n, a + n))

    def grow(self, p, d, length, rad, level):
        r = self.r; n = 9 if level == 0 else (6 if level == 1 else 4)
        pts = [p]; v = d
        wob = (0.05, 0.13, 0.20, 0.24)[min(level, 3)]
        for i in range(n):
            pull = np.array([0, 0.05 if level == 0 else 0.07 - self.droop, 0])
            v = unit(v + r.normal(0, wob, 3) + pull); pts.append(pts[-1] + v * length / n)
        rads = [rad * (1 - 0.80 * (i / n) ** 1.1) + 0.003 for i in range(n + 1)]
        self.tube(pts, rads)
        if level >= self.levels:
            for t in np.linspace(0.25, 1, self.twigs):
                q = pts[int(t * n)]; self.sprays.append((q, unit(v + r.normal(0, 0.55, 3)), self.size * r.uniform(0.7, 1.2)))
            return
        kids = (int(self.h * 2.3 * self.thick), 5, 3)[min(level, 2)]
        for k in range(kids):
            t = self.first + (0.98 - self.first) * (k + r.random() * 0.8) / kids if level == 0 else r.uniform(0.25, 1)
            i = min(int(t * n), n - 1); q = pts[i] + (pts[i + 1] - pts[i]) * (t * n - i)
            a = k * 2.4 + r.random() * 0.9
            out = np.array([math.cos(a), 0, math.sin(a)]); axis = unit(pts[i + 1] - pts[i])
            nd = unit(axis * (0.55 if level == 0 else 0.8) + out * self.spread * (1.0 if level == 0 else 0.75) + np.array([0, 0.12 - self.droop, 0]))
            crown = math.sin(math.pi * min(1, max(0.06, (t - self.first) / (1.02 - self.first))) ** 0.72) if level == 0 else 1
            L = length * (0.40 * crown + 0.05 if level == 0 else r.uniform(0.42, 0.62))
            self.grow(q, nd, L, max(0.004, rads[i] * (0.46 if level == 0 else 0.6)), level + 1)

    def loose_leaves(self, per=9, size=0.13):
        """Every leaf as one small folded kite: for trees far away, where pictures of leaves are not needed."""
        r = self.r; V, Fc = [], []
        for q, d, s in self.sprays:
            for _ in range(per):
                c = q + d * s * r.uniform(0, 0.9) + r.normal(0, s * 0.30, 3); a = unit(d * 0.4 + r.normal(0, 1, 3)); b = unit(np.cross(a, r.normal(0, 1, 3))); z = size * r.uniform(0.7, 1.3)
                k = len(V); V += [c - a * z * 0.5, c + b * z * 0.32, c + a * z * 0.5, c - b * z * 0.32]; Fc.append((k, k + 1, k + 2, k + 3))
        return np.array(V), Fc

    def cards(self):
        """Every spray as two crossed cards: positions, picture corners, normals that point out of the crown, shade."""
        r = self.r; P, T, N, C, Fc = [], [], [], [], []
        for (q, d, s), deep in zip(self.sprays, self.depth):
            cell = np.array([r.integers(2), r.integers(2)]) * 0.5
            side0 = unit(np.cross(d, r.normal(0, 1, 3)))
            for turn in (0,):
                side = side0; k = len(P)
                for u, w in ((-0.5, 0), (0.5, 0), (0.5, 1), (-0.5, 1)):
                    p = q + side * u * s * 1.05 + d * (w - 0.06) * s * 1.05; P.append(p); T.append(cell + np.array([u + 0.5, w]) * 0.5)
                    N.append(unit((p - self.mid) * np.array([1, 0.8, 1]) + np.array([0, 0.6, 0]))); C.append(1 - 0.72 * deep ** 0.7)
                Fc.append((k, k + 1, k + 2)); Fc.append((k, k + 2, k + 3))
        return np.array(P), np.array(T), np.array(N), np.array(C), np.array(Fc)


def conifer(seed, h=11.0):
    """A dark spruce for the far woods: whorls of drooping fronds."""
    r = np.random.default_rng(seed); V, Fc = [], []
    y = 0.08 * h
    while y < h * 0.985:
        t = y / h; reach = (1 - t) ** 0.85 * h * 0.21 * r.uniform(0.85, 1.1) + 0.12; n = int(7 + 8 * (1 - t)); a0 = r.random() * 6.28
        for k in range(n):
            a = a0 + 6.283 * k / n + r.normal(0, 0.12); L = reach * r.uniform(0.72, 1.1); w = L * 0.24 + 0.08; dx, dz = math.cos(a), math.sin(a); y0 = y + r.normal(0, 0.06)
            i = len(V); V += [(0, y0 + 0.12 * L, 0), (dx * L * 0.6 - dz * w, y0 - L * 0.20, dz * L * 0.6 + dx * w), (dx * L, y0 - L * 0.30, dz * L), (dx * L * 0.6 + dz * w, y0 - L * 0.20, dz * L * 0.6 - dx * w)]
            Fc.append((i, i + 1, i + 2, i + 3))
        y += 0.030 * h * (1.15 - 0.6 * t)
    return np.array(V), Fc
