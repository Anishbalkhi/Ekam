"""
The morning sky (since 28 Dec 2026; the dusk one is in git history), painted with numpy, as a picture of the whole sky (equirectangular).
It lights the house in Blender and hangs behind it on the web page, so both agree.
Heading 0 (the way the first camera looks, three.js -z) is the middle of the picture; right is +x.

  python model/sky.py      -> model/out/sky.npy (linear light, float32, 1024 x 2048 x 3) and a preview PNG
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from textures import field, step, mix, save, warp

H, W = 1024, 2048
GLOW = -130.0  # heading of the sun, degrees: behind the first camera, over its left shoulder, so it lights the front
SUN_UP = 34.0  # the sun's height above the horizon, degrees: mid-morning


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
    glow = [(236, 236, 228), (226, 232, 234), (204, 222, 236), (176, 206, 234), (146, 188, 230), (118, 168, 222), (96, 150, 212), (82, 136, 204)]
    away = [(214, 226, 234), (200, 220, 236), (176, 206, 234), (150, 190, 230), (124, 172, 224), (100, 154, 216), (82, 138, 208), (70, 126, 200)]
    ramp = lambda cs: np.stack([np.interp(up, stops, [lin(c)[k] for c in cs]) for k in range(3)], -1)
    sky = mix(ramp(away), ramp(glow), near ** 2.2)
    # the sun's own glow: a bright soft halo round it
    cosang = np.sin(np.radians(EL)) * np.sin(np.radians(SUN_UP)) + np.cos(np.radians(EL)) * np.cos(np.radians(SUN_UP)) * np.cos(d)
    ang = np.degrees(np.arccos(np.clip(cosang, -1, 1)))
    sky = sky + lin((255, 246, 224)) * (np.exp(-(ang / 9) ** 2) * 1.6 + np.exp(-(ang / 30) ** 2) * 0.25)[..., None]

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
    cover = step(0.45, 1.9, thick) * step(0.6, 7, up) * 0.55  # fair-weather cloud, the sky mostly clear
    edge = np.clip(1 - np.abs(cover - 0.32) / 0.32, 0, 1)
    warm = near ** 3 * step(48, 6, up)
    body = mix(lin((214, 222, 232)) * np.ones(3), lin((238, 238, 236)) * np.ones(3), 0.5 * warm)
    rim = mix(lin((246, 248, 250)) * np.ones(3), lin((255, 252, 244)) * np.ones(3), 0.6 * warm)
    cloud = mix(body, rim, edge * 0.8)
    out = mix(sky, cloud, cover)

    # below the horizon: the far ground, only ever seen as light from under the edge of the world
    below = step(0, -1.5, EL)
    out = mix(out, lin((92, 104, 74)) * np.ones(3), below)
    return out.astype(np.float32)


if __name__ == "__main__":
    a = paint()
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
    np.save(os.path.join(root, "sky.npy"), a)
    s = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, 9) ** (1 / 2.4) - 0.055)
    save("sky_preview", s)
    print("sky mean", a[: H // 2].mean((0, 1)))
