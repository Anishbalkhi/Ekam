"""
The dusk sky, painted with numpy, as a picture of the whole sky (equirectangular).
It lights the house in Blender and hangs behind it on the web page, so both agree.
Heading 0 (the way the first camera looks, three.js -z) is the middle of the picture; right is +x.

  python model/sky.py      -> model/out/sky.npy (linear light, float32, 1024 x 2048 x 3) and a preview PNG
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from textures import field, step, mix, save, warp

H, W = 1024, 2048
GLOW = 4.0  # heading of the last light, degrees


def lin(c):
    c = np.asarray(c, float) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def paint(h=H, w=W):
    return paint_part(-180, 180, -90, 90, w, h)


def paint_part(lon0, lon1, lat0, lat1, w, h):
    """The sky between two headings and two heights above the horizon, in degrees."""
    el = lat1 - (np.arange(h) + 0.5) / h * (lat1 - lat0)
    az = lon0 + (np.arange(w) + 0.5) / w * (lon1 - lon0)
    AZ, EL = np.meshgrid(az, el)
    up = np.clip(EL, 0, 90)
    d = np.radians(AZ - GLOW)
    near = (0.5 + 0.5 * np.cos(d))              # 1 towards the glow, 0 opposite

    stops = [0, 2.5, 6, 11, 18, 30, 50, 90]
    glow = [(238, 184, 132), (226, 172, 136), (186, 156, 146), (142, 141, 152), (108, 121, 143), (80, 97, 124), (60, 77, 105), (48, 63, 91)]
    away = [(126, 128, 146), (128, 130, 149), (122, 128, 149), (108, 119, 143), (92, 106, 133), (74, 90, 118), (58, 74, 102), (48, 63, 91)]
    ramp = lambda cs: np.stack([np.interp(up, stops, [lin(c)[k] for c in cs]) for k in range(3)], -1)
    sky = mix(ramp(away), ramp(glow), near ** 2.2)

    # thin cloud, drawn on a flat ceiling high overhead so it closes up towards the horizon
    r = 1 / (np.sin(np.radians(np.maximum(up, 0.05))) + 0.10)
    u = r * np.sin(np.radians(AZ)) * np.cos(np.radians(up))
    v = r * np.cos(np.radians(AZ)) * np.cos(np.radians(up))
    n = 1024
    big = field(n, n, 501, 3.0, 2, sx=0.55, sy=1.5)
    fine = field(n, n, 502, 2.2, 6, sx=0.6, sy=1.8)
    wx, wy = field(n, n, 503, 3.2, 2) * 26, field(n, n, 504, 3.2, 2) * 26
    big, fine = warp(big, wx, wy), warp(fine, wx, wy)

    def at(img, scale):
        x, y = (u * scale) % n, (v * scale) % n
        x0, y0 = np.floor(x).astype(int) % n, np.floor(y).astype(int) % n
        fx, fy = x - np.floor(x), y - np.floor(y)
        x1, y1 = (x0 + 1) % n, (y0 + 1) % n
        return (img[y0, x0] * (1 - fx) + img[y0, x1] * fx) * (1 - fy) + (img[y1, x0] * (1 - fx) + img[y1, x1] * fx) * fy

    thick = at(big, 62) * 0.72 + at(fine, 88) * 0.36
    cover = step(0.15, 1.9, thick) * step(0.6, 7, up) * 0.62
    edge = np.clip(1 - np.abs(cover - 0.32) / 0.32, 0, 1)
    warm = near ** 3 * step(48, 6, up)
    body = mix(sky * 0.80 + lin((96, 100, 116)) * 0.10, lin((214, 158, 134)) * np.ones(3), 0.42 * warm)
    rim = mix(sky * 1.15, lin((248, 196, 150)) * np.ones(3), 0.62 * warm)
    cloud = mix(body, rim, edge * 0.8)
    out = mix(sky, cloud, cover)

    # below the horizon: the far ground, only ever seen as light from under the edge of the world
    below = step(0, -1.5, EL)
    out = mix(out, lin((62, 64, 52)) * np.ones(3), below)
    return out.astype(np.float32)


if __name__ == "__main__":
    a = paint()
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
    np.save(os.path.join(root, "sky.npy"), a)
    s = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, 9) ** (1 / 2.4) - 0.055)
    save("sky_preview", s)
    print("sky mean", a[: H // 2].mean((0, 1)))
