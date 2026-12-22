"""Lays the rendered land over the painted sky and saves the web page's backdrop. python model/strip.py [preview]"""
import os, sys, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import sky
from textures import save
OUT = os.path.join(HERE, "out"); TOP = 30; LAT = (-8, 10)
def build(part, lon):
    land = np.load(os.path.join(OUT, f"land_{part}.npy")); h, w, _ = land.shape; ppd = h / (LAT[1] - LAT[0]); H = int(round((TOP - LAT[0]) * ppd))
    out = sky.paint_part(lon[0], lon[1], LAT[0], TOP, w, H)
    a = np.clip(land[..., 3:4], 0, 1); y0 = H - h
    out[y0:] = out[y0:] * (1 - a) + land[..., :3]
    return out
enc = lambda a: np.where(a <= 0.0031308, a * 12.92, 1.055 * np.clip(a, 0, 9) ** (1 / 2.4) - 0.055)
if __name__ == "__main__":
    for part, lon in (("front", (-35, 75)), ("rest", (75, 325))):
        if os.path.exists(os.path.join(OUT, f"land_{part}.npy")): save("strip_" + part, enc(build(part, lon)))
