"""The sky, the ground and the web page's camera positions, for renders and light baking."""
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
F = 1.0
BOX = dict(x0=-10.2, x1=9.7, y0=0, y1=7.2, z0=-4.6, z1=5.9)


SUN = 3.2  # the morning sun, W/m2 (Blender's sun strength)


def sun(strength=SUN):
    """The morning sun, from where the sky picture paints it (sky.GLOW, sky.SUN_UP)."""
    import sky as S
    a, e = math.radians(S.GLOW), math.radians(S.SUN_UP)
    to_sun = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))  # Blender axes: three -z is +y
    d = bpy.data.lights.new("sun", "SUN"); d.energy = strength; d.color = (1.0, 0.965, 0.9); d.angle = math.radians(1.2)
    o = bpy.data.objects.new("sun", d); o.rotation_euler = (-to_sun).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def sky(strength=1.0, lift=1.0, with_sun=True):
    """lift: how much stronger the sky lights things than it looks (2.4 for the old dusk; 1 in daylight).
    with_sun: also puts the morning sun in the scene."""
    if with_sun: sun()
    a = np.load(os.path.join(OUT, "sky.npy"))
    h, w, _ = a.shape
    a = np.roll(a, -w // 4, 1)[::-1]
    img = bpy.data.images.new("sky", w, h, float_buffer=True, alpha=False)
    img.colorspace_settings.name = "Linear Rec.709"
    img.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1), np.float32)], 2).ravel().astype(np.float32))
    img.pack()
    wd = bpy.data.worlds.new("sky"); bpy.context.scene.world = wd; wd.use_nodes = True
    nt = wd.node_tree; t = nt.nodes.new("ShaderNodeTexEnvironment"); t.image = img
    nt.links.new(t.outputs[0], nt.nodes["Background"].inputs[0])
    lp = nt.nodes.new("ShaderNodeLightPath"); m = nt.nodes.new("ShaderNodeMix"); m.data_type = "FLOAT"
    m.inputs[2].default_value = strength * lift; m.inputs[3].default_value = strength
    tr = nt.nodes.new("ShaderNodeMath"); tr.operation = "MAXIMUM"
    nt.links.new(lp.outputs["Is Camera Ray"], tr.inputs[0]); nt.links.new(lp.outputs["Is Transmission Ray"], tr.inputs[1])
    nt.links.new(tr.outputs[0], m.inputs[0]); nt.links.new(m.outputs[0], nt.nodes["Background"].inputs[1])


def ground(colour=(0.095, 0.105, 0.045), size=160):
    me = bpy.data.meshes.new("ground"); s = size / 2
    me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    m = bpy.data.materials.new("ground"); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*colour, 1); b.inputs["Roughness"].default_value = 1; b.inputs["Specular IOR Level"].default_value = 0
    me.materials.append(m)
    o = bpy.data.objects.new("ground", me); bpy.context.scene.collection.objects.link(o)
    return o


def first(aspect):
    """The same sums as layout() in houseStage.ts."""
    tall = aspect < 0.9
    lens, yaw, pitch, share, cx, cy = (46, 14, 3, 0.92, 0, -0.08) if tall else (30, 22, 2.5, 0.6, 0.3, -0.14)
    r = math.radians
    tv = math.tan(r(lens) / 2); th = tv * aspect
    fwd = Vector((math.sin(r(yaw)) * math.cos(r(pitch)), math.sin(r(pitch)), -math.cos(r(yaw)) * math.cos(r(pitch))))
    right = Vector((math.cos(r(yaw)), 0, math.sin(r(yaw)))); up = right.cross(fwd)
    C = [Vector((x, y, z)) for x in (BOX["x0"], BOX["x1"]) for y in (BOX["y0"], BOX["y1"]) for z in (BOX["z0"], BOX["z1"])]
    mid = Vector(((BOX["x0"] + BOX["x1"]) / 2, (BOX["y0"] + BOX["y1"]) / 2, (BOX["z0"] + BOX["z1"]) / 2))

    def seen(e):
        xs, ys = [], []
        for c in C:
            v = c - e; d = max(0.1, v.dot(fwd)); xs.append(v.dot(right) / (d * th)); ys.append(v.dot(up) / (d * tv))
        return min(xs), max(xs), min(ys), max(ys)
    a, b = 8, 260
    for _ in range(26):
        d = (a + b) / 2; s = seen(mid - fwd * d)
        if (s[1] - s[0]) / 2 > share: a = d
        else: b = d
    d = (a + b) / 2; e = mid - fwd * d
    for _ in range(3):
        s = seen(e); e += right * ((s[0] + s[1]) / 2 - cx) * th * d; s2 = s; e += up * ((s2[2] + s2[3]) / 2 - cy) * tv * d
    return (e.x, max(1.5, e.y), e.z, yaw, pitch, lens)


def poses(aspect):
    E = F + 1.6; lens = max(50, min(76, math.degrees(2 * math.atan(math.tan(math.radians(42)) / aspect))))
    tall = aspect < 0.9
    return {
        "first": first(aspect),
        "path": (-2.7, 2.45, 13.5, 3, -1, 36),
        "door": (-2.25, E, 3.5, -26, -2, 46),
        "lounge": (-1.7, E, 0.9, -84, -3, lens) if tall else (-1.7, E, 1.3, -66, -4, lens),
        "turn": (-2.3, E, 1.15, -12, -6, lens),
        "kitchen": (-2.75, E, 1.4, 56, -9, lens),
        "hall": (-0.6, E, 1.9, 86, -4, lens),
        "suite": (3.5, E, 3.1, 28, -7, lens) if tall else (4.15, E, 2.15, 40, -7, lens),
    }


def aim(pose, w, h):
    x, y, z, head, tilt, fov = pose
    sc = bpy.context.scene
    c = bpy.data.cameras.new("cam"); c.sensor_fit = "VERTICAL"; c.angle = math.radians(fov); c.clip_start = 0.05; c.clip_end = 3000
    o = bpy.data.objects.new("cam", c); sc.collection.objects.link(o)
    o.location = (x, -z, y); o.rotation_euler = (math.radians(90 + tilt), 0, -math.radians(head))
    sc.camera = o; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.resolution_percentage = 100
