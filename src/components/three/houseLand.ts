import * as THREE from "three";
import type { Kit } from "./houseLoad";
import { outdoors } from "./houseLook";

/*
  Everything outside: the meadow, the path, plants and trees near the house, and
  behind them the far hills and the sky, which are one wide picture made in
  Blender (model/land.py, model/strip.py).
*/

const PATH_X = -2.4; // the path runs straight out from the steps
const PATH = { from: 7.35, to: 60 };

export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* metres to the nearest wall or deck edge, 0 on the building */
const fromHouse = (x: number, z: number) => Math.hypot(Math.max(-10.4 - x, 0, x - 9.4), Math.max(-4.4 - z, 0, z - 6.95));
const fromPath = (x: number, z: number) => (z > 6 && z < PATH.to + 1 ? Math.abs(x - PATH_X) : Math.hypot(x - PATH_X, z - (z < 6 ? 6 : PATH.to + 1)));
const patchy = (x: number, z: number) => 0.5 + 0.5 * Math.sin(x * 0.21 + 1.7 * Math.sin(z * 0.13)) * Math.sin(z * 0.17 + 1.3 * Math.sin(x * 0.11 + 2));

/* the height of the ground: level by the house and the path, gently uneven further out */
export function groundAt(x: number, z: number) {
  const free = smooth(4, 20, fromHouse(x, z)) * smooth(2, 9, fromPath(x, z));
  return free * (0.34 * Math.sin(x * 0.16 + 0.6) * Math.sin(z * 0.13 + 1.1) + 0.16 * Math.sin(x * 0.37 + z * 0.29));
}

export function buildLand(scene: THREE.Scene, kit: Kit) {
  const light = kit.picture("light_ground");
  const rand = seeded(11);
  const between = (a: number, b: number) => a + (b - a) * rand();

  /* ---- far hills and sky ---- */
  const far = new THREE.Group();
  const patch = (name: string, lon: [number, number], lat: [number, number], uvLon: [number, number], uvLat: [number, number], radius: number) => {
    const nx = Math.ceil((lon[1] - lon[0]) / 4);
    const ny = Math.ceil((lat[1] - lat[0]) / 4);
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const a = THREE.MathUtils.degToRad(lon[0] + ((lon[1] - lon[0]) * i) / nx);
        const e = THREE.MathUtils.degToRad(lat[1] + ((lat[0] - lat[1]) * j) / ny);
        pos.push(Math.sin(a) * Math.cos(e) * radius, Math.sin(e) * radius, -Math.cos(a) * Math.cos(e) * radius);
        uv.push(uvLon[0] + ((uvLon[1] - uvLon[0]) * i) / nx, uvLat[0] + ((uvLat[1] - uvLat[0]) * j) / ny);
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * (nx + 1) + i;
        idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ map: kit.picture(name), color: new THREE.Color(1.5, 1.48, 1.56), side: THREE.DoubleSide, depthWrite: false });
    /* a little more colour in the last light */
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = max( vec3( 0.0 ), mix( vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), diffuseColor.rgb, 1.38 ) );");
    };
    const m = new THREE.Mesh(g, mat);
    m.renderOrder = -10;
    m.frustumCulled = false;
    far.add(m);
  };
  patch("dome", [-180, 180], [28, 90], [0, 1], [0, 62 / 180], 640);
  patch("strip_front", [-35, 75], [-8, 30], [0, 1], [0, 1], 620);
  patch("strip_rest", [75, 325], [-8, 30], [0, 1], [0, 1], 620);
  far.position.set(-6, 4, 14); // where the picture was taken from
  scene.add(far);

  /* ---- the meadow ---- */
  {
    const rings = 46;
    const around = 96;
    const pos: number[] = [];
    const col: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= rings; j++)
      for (let i = 0; i < around; i++) {
        const r = 136 * Math.pow(j / rings, 1.55);
        const a = (i / around) * Math.PI * 2;
        const x = -4 + Math.cos(a) * r;
        const z = 12 + Math.sin(a) * r;
        const e = 0.4;
        pos.push(x, groundAt(x, z), z);
        const n = new THREE.Vector3((groundAt(x - e, z) - groundAt(x + e, z)) / (2 * e), 1, (groundAt(x, z - e) - groundAt(x, z + e)) / (2 * e)).normalize();
        nor.push(n.x, n.y, n.z);
        const tone = 0.86 + 0.28 * patchy(x * 1.7, z * 1.7);
        col.push(tone, tone, tone, 1 - smooth(82, 132, r)); // melts into the far land
      }
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < around; i++) {
        const k = j * around + i;
        const n = j * around + ((i + 1) % around);
        idx.push(k, n, k + around, n, n + around, k + around);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, outdoors(new THREE.MeshLambertMaterial({ map: kit.picture("ground_c"), color: new THREE.Color(2.35, 2.3, 2.2), vertexColors: true, transparent: true, side: THREE.DoubleSide }), "ground", light));
    m.renderOrder = -5;
    scene.add(m);
  }

  /* ---- the path: large slate slabs in a bed of gravel ---- */
  {
    const flat = (quads: { x0: number; x1: number; z0: number; z1: number; y: number; deep: number; du: number; dv: number }[], tile: number) => {
      const pos: number[] = [];
      const nor: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      const face = (p: number[][], n: number[], shift: number[]) => {
        const k = pos.length / 3;
        for (const [x, y, z] of p) {
          pos.push(x, y, z);
          nor.push(...n);
          uv.push((x + (n[0] ? y : 0)) / tile + shift[0], (z + (n[2] ? y : 0)) / tile + shift[1]);
        }
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      };
      for (const q of quads) {
        const s = [q.du, q.dv];
        const { x0, x1, z0, z1, y, deep } = q;
        face([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0], s);
        if (!deep) continue;
        const b = y - deep;
        face([[x0, b, z1], [x1, b, z1], [x1, y, z1], [x0, y, z1]], [0, 0, 1], s);
        face([[x0, b, z0], [x0, b, z1], [x0, y, z1], [x0, y, z0]], [-1, 0, 0], s);
        face([[x1, b, z1], [x1, b, z0], [x1, y, z0], [x1, y, z1]], [1, 0, 0], s);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    };
    const slabs = [];
    for (let z = PATH.from + 0.1; z < PATH.to - 1; z += 1.24)
      slabs.push({ x0: PATH_X - 0.98 + between(-0.012, 0.012), x1: PATH_X + 0.98 + between(-0.012, 0.012), z0: z, z1: z + 1.06, y: 0.062, deep: 0.05, du: rand(), dv: rand() });
    const slate = outdoors(new THREE.MeshLambertMaterial({ map: kit.picture("slate_c"), color: 0xb5b0a8 }), "slab", light);
    const gravel = outdoors(new THREE.MeshLambertMaterial({ map: kit.picture("gravel_c"), color: new THREE.Color(1.35, 1.28, 1.12) }), "slab", light);
    scene.add(new THREE.Mesh(flat(slabs, 1.6), slate));
    scene.add(new THREE.Mesh(flat([{ x0: PATH_X - 1.24, x1: PATH_X + 1.24, z0: PATH.from - 0.5, z1: PATH.to, y: 0.022, deep: 0, du: 0, dv: 0 }], 1.1), gravel));
  }

  /* ---- grass ---- */
  {
    /* one clump: three upright cards, turned against each other */
    const card = () => {
      const pos: number[] = [];
      const uv: number[] = [];
      const idx: number[] = [];
      for (let k = 0; k < 2; k++) {
        const a = (k / 2) * Math.PI + 0.3;
        const c = Math.cos(a) * 0.5;
        const s = Math.sin(a) * 0.5;
        const n = pos.length / 3;
        pos.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s);
        uv.push(0.01, 0.995, 0.99, 0.995, 0.99, 0.01, 0.01, 0.01);
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(pos.length / 3).fill([0, 1, 0]).flat(), 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    };
    type Clump = { x: number; y: number; z: number; w: number; h: number; plume: boolean };
    const plots = new Map<string, Clump[]>();
    const plant = (c: Clump) => {
      const key = Math.floor(c.x / 14) + "," + Math.floor(c.z / 14);
      const plot = plots.get(key);
      if (plot) plot.push(c);
      else plots.set(key, [c]);
    };
    const meadow = (n: number, x0: number, x1: number, z0: number, z1: number) => {
      for (let i = 0; i < n; i++) {
        const x = between(x0, x1);
        const z = between(z0, z1);
        const wall = fromHouse(x, z);
        const path = fromPath(x, z);
        if (wall < 0.25 || path < 1.22) continue;
        const lush = patchy(x, z);
        const room = smooth(0.2, 7, wall) * smooth(1.1, 5, path); // kept short by the house and the path
        const h = (0.15 + 0.09 * rand()) * (1 - room) + room * (0.2 + 0.36 * lush * between(0.6, 1.2) + 0.08 * rand());
        plant({ x, y: groundAt(x, z) - 0.02, z, w: h * between(1.1, 1.7) + 0.16, h, plume: room > 0.7 && lush > 0.66 && rand() < 0.16 });
      }
    };
    meadow(13000, -36, 20, 6.5, 50);
    meadow(5000, -26, 16, 6.5, 24); // the middle of the first view
    meadow(3200, -44, 10, 50, 86); // a phone's first view starts from further back
    meadow(2400, -34, 26, -22, 6.5);
    meadow(2200, 9.6, 25, -14, 5); // outside the suite's window
    /* the beds along the deck */
    for (const [x0, x1] of [[-10.1, -4.55], [-0.25, 2.75]])
      for (let x = x0; x < x1; x += 0.13) {
        const h = between(0.42, 0.78);
        plant({ x, y: 0.34, z: between(6.08, 6.72), w: h * between(0.9, 1.25), h, plume: rand() < 0.3 });
      }

    const mat = outdoors(new THREE.MeshLambertMaterial({ map: kit.picture("grass"), color: 0x9fa98a, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide }), "grass", light);
    const at = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const tone = new THREE.Color();
    for (const plot of plots.values()) {
      const g = card();
      const cells = new Float32Array(plot.length * 2);
      const m = new THREE.InstancedMesh(g, mat, plot.length);
      plot.forEach((c, i) => {
        turn.setFromAxisAngle(up, rand() * Math.PI * 2);
        m.setMatrixAt(i, at.compose(new THREE.Vector3(c.x, c.y, c.z), turn, new THREE.Vector3(c.w, c.h, c.w)));
        const pick = c.plume ? 3 : Math.floor(rand() * 3);
        cells[i * 2] = pick % 2 ? 0.5 : 0;
        cells[i * 2 + 1] = pick > 1 ? 0.5 : 0;
        const v = between(0.78, 1.12);
        m.setColorAt(i, tone.setRGB(v * between(0.95, 1.08), v, v * between(0.86, 1)));
      });
      g.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 2));
      m.computeBoundingSphere();
      scene.add(m);
    }
  }

  /* ---- trees and shrubs near the house ---- */
  {
    type Spot = [x: number, z: number, size: number, turn: number, sink?: number];
    const stands: Record<string, Spot[]> = {
      tall: [
        [11.8, -9.0, 0.88, 0.4], [16.8, 4.2, 0.72, 2.1], [15.5, -14.5, 1.0, 4.0], [21.5, 5.6, 0.9, 5.2], [8.2, -13, 0.84, 1.2],
        [-19.5, -13, 0.62, 3.3], [-25, -17, 0.7, 0.9], [3.2, -17.5, 0.8, 2.8], [31, -24, 1.0, 0.2],
      ],
      round: [
        [15.2, 4.6, 0.42, 1.0, 0.7], [11.6, 5.4, 0.28, 3.0, 0.5], [25.5, 1.4, 0.8, 0.2], [-13.2, -3.6, 0.32, 2.2, 0.55], [-14.6, -1.8, 0.24, 5.1, 0.4],
        [-15.5, -7.5, 0.4, 4.1, 0.7], [10.9, 2.4, 0.22, 0.5, 0.4], [36, -14, 1.0, 1.9], [-31, -22, 0.9, 5.5], [-1.5, -11.5, 0.34, 1.1, 0.6], [1.5, -13.5, 0.44, 3.9, 0.7], [13.0, 7.2, 0.24, 4.4, 0.4],
      ],
    };
    const wood = outdoors(new THREE.MeshLambertMaterial({ color: 0x5c5247 }), "bark", light);
    const leaf = outdoors(new THREE.MeshLambertMaterial({ map: kit.picture("twigs"), color: 0xc4bfa6, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide }), "leaf", light);
    const at = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const tone = new THREE.Color();
    for (const [kind, spots] of Object.entries(stands))
      for (const [part, mat] of [["wood", wood], ["leaf", leaf]] as const) {
        const model = kit.meshes.get(`${kind}|${part}`);
        if (!model) continue;
        const m = new THREE.InstancedMesh(model.geometry, mat, spots.length);
        spots.forEach(([x, z, size, a, sink = 0], i) => {
          turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);
          m.setMatrixAt(i, at.compose(new THREE.Vector3(x, groundAt(x, z) - sink, z), turn, new THREE.Vector3(size, size, size)));
          if (part === "leaf") m.setColorAt(i, tone.setRGB(0.86 + 0.3 * ((i * 0.37) % 1), 0.94 + 0.1 * ((i * 0.61) % 1), 0.8 + 0.25 * ((i * 0.83) % 1)));
        });
        m.computeBoundingSphere();
        scene.add(m);
      }
  }

  return { far };
}
