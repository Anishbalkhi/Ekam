"""Test renders. blender -b model/out/house.blend --python model/shot.py -- <out folder> <w> <h> <samples> <exposure> pose [pose ...]"""
import bpy, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world
a = sys.argv[sys.argv.index("--") + 1:]
out, w, h, spp, ev = a[0], int(a[1]), int(a[2]), int(a[3]), float(a[4])
world.sky(); world.ground()
sc = bpy.context.scene
sc.render.engine = "CYCLES"; c = sc.cycles
c.samples = spp; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 4; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
sc.render.use_persistent_data = True
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = ev
P = world.poses(w / h)
for n in a[5:]:
    t = time.time(); world.aim(P[n], w, h); sc.render.filepath = os.path.join(out, n + ".png"); bpy.ops.render.render(write_still=True)
    print("SHOT", n, [round(v, 2) for v in P[n]], f"{time.time() - t:.0f}s", flush=True)
