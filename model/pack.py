"""
Writes the pictures the web page loads. python model/pack.py, then node model/pack.cjs
Light is stored on a scale of doublings, so dark corners keep as many steps as bright lamps: value = log2(light).
"""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from textures import save
import sky
from strip import build, enc
OUT = os.path.join(HERE, "out"); LO, HI = -7.0, 4.0
r = np.random.default_rng(1)
for p in ("in", "out", "goods", "ground"):
    f = os.path.join(OUT, f"light_{p}.npy")
    if not os.path.exists(f): continue
    a = np.load(f).astype(np.float32); v = (np.log2(np.maximum(a, 2.0 ** LO)) - LO) / (HI - LO)
    save("light_" + p, v + (r.random(v.shape[:2]) - 0.5)[..., None] / 255)
for part, lon in (("front", (-35, 75)), ("rest", (75, 325))):
    if os.path.exists(os.path.join(OUT, f"land_{part}.npy")): save("strip_" + part, enc(build(part, lon)))
save("dome", enc(sky.paint(512, 1024)))
