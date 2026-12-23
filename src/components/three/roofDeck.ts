/*
  A roof terrace on the house: black steel rod railings round the edges of both
  roofs, a teak deck on the lounge roof with a low round table and two lounge
  chairs, and concrete planters and pots of shrubs and small trees.

  None of it is in the baked model, so it is built here from simple shapes.
  The house's own surfaces take their light from baked pictures; these pieces
  have none, so each face is given its light by hand once, from the dusk sky
  (a soft key from behind the house, where the sky is still bright, and fill
  from above), and darkened towards the roof where it stands. All of it goes
  into one mesh, drawn in one call; the soft shadows under the furniture are a
  second one.

  Heights are found by dropping a ray onto the roof at each spot, so it all
  stands on the roof however the roof slopes. The roof outlines and the flue's
  place were measured from house.glb.
*/
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { House } from "./houseScene";

/* the roofs' flat tops, measured from the model (metres) */
const LOUNGE = { x0: -10.16, x1: 2.89, z0: -3.72, z1: 4.31 };
const BLOCK = { x0: 2.37, x1: 9.67, z0: -4.61, z1: 4.47 };
const BLOCK_FRONT = 3.72; // the tall block's front wall, where the lounge roof's railing stops

const STEEL = 0x1b1c1e;
const TEAK = 0x8a6246;
const LINEN = 0xddd5c6;
const PLANTER = 0x4a4b4d; // charcoal fibre-cement
const SOIL = 0x2b231c;

const KEY = new THREE.Vector3(0.3, 0.7, -0.65).normalize();

export function addRoofDeck(scene: THREE.Scene, house: House) {
  /* ---- where the roof is ---- */
  const roofs = ["out|steel", "out|black", "out|clad", "out|plaster"]
    .map((name) => house.piece(name))
    .filter((g): g is THREE.BufferGeometry => !!g)
    .map((g) => new THREE.Mesh(g));
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const roofHere = (x: number, z: number, below = 20) => {
    ray.set(new THREE.Vector3(x, below, z), down);
    const hit = ray.intersectObjects(roofs, false)[0];
    return hit ? hit.point.y : 0;
  };
  /* the lounge roof runs in under the block's overhang, so there the ray starts below the overhang */
  const roofAt = (x: number, z: number) => roofHere(x, z, x < LOUNGE.x1 + 0.1 && z > LOUNGE.z0 - 0.1 && z < LOUNGE.z1 + 0.1 ? 6.5 : 20);
  const lounge = roofAt((LOUNGE.x0 + LOUNGE.x1) / 2, 0);

  /* ---- the pieces, each painted with its light and put in one pile ---- */
  const pile: THREE.BufferGeometry[] = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const add = (g: THREE.BufferGeometry, hex: number, at: THREE.Matrix4, floor: number, shade = 1) => {
    const flat = (g.index ? g.toNonIndexed() : g).applyMatrix4(at);
    g.dispose();
    for (const k of Object.keys(flat.attributes)) if (k !== "position" && k !== "normal") flat.deleteAttribute(k);
    const n = flat.attributes.normal;
    const p = flat.attributes.position;
    const base = new THREE.Color(hex);
    const colour = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) {
      const lit = 0.34 + 0.55 * Math.max(0, n.getX(i) * KEY.x + n.getY(i) * KEY.y + n.getZ(i) * KEY.z) + 0.24 * (0.5 + 0.5 * n.getY(i));
      const near = 0.62 + 0.38 * THREE.MathUtils.smoothstep(p.getY(i) - floor, 0, 0.3);
      const f = lit * near * shade;
      colour[i * 3] = base.r * f;
      colour[i * 3 + 1] = base.g * f;
      colour[i * 3 + 2] = base.b * f;
    }
    flat.setAttribute("color", new THREE.BufferAttribute(colour, 3));
    pile.push(flat);
  };
  const place = (x: number, y: number, z: number, turn = 0, tilt = 0) => m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(tilt, turn, 0, "YXZ")), new THREE.Vector3(1, 1, 1)).clone();
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  /* soft shadows on the roof under what stands on it */
  const blots: THREE.BufferGeometry[] = [];
  const blot = (x: number, z: number, w: number, d: number, turn = 0, y = roofAt(x, z)) => {
    const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(turn).translate(x, y + 0.02, z);
    blots.push(g);
  };

  /* ---- railings: square posts, a flat top rail and four round rods ---- */
  const HIGH = 1.0;
  const RODS = [0.2, 0.4, 0.6, 0.8];
  const railing = (ax: number, az: number, bx: number, bz: number, below = 20) => {
    const roofAt = (x: number, z: number) => roofHere(x, z, below);
    const len = Math.hypot(bx - ax, bz - az);
    const turn = Math.atan2(bx - ax, bz - az); // the run lies along local z
    const posts = Math.max(1, Math.ceil(len / 1.5));
    const yA = roofAt(ax, az);
    const yB = roofAt(bx, bz);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      const y = roofAt(x, z);
      add(box(0.045, HIGH, 0.045), STEEL, place(x, y + HIGH / 2, z, turn), y);
      add(box(0.11, 0.012, 0.11), STEEL, place(x, y + 0.006, z, turn), y);
    }
    /* the rails follow the roof's slope from one end to the other */
    const tilt = -Math.atan2(yB - yA, len);
    const mid = (yA + yB) / 2;
    const cx = (ax + bx) / 2;
    const cz = (az + bz) / 2;
    add(box(0.07, 0.03, len + 0.07), STEEL, place(cx, mid + HIGH + 0.015, cz, turn, tilt), mid - 5, 1.05);
    for (const h of RODS) add(new THREE.CylinderGeometry(0.009, 0.009, len, 8).rotateX(Math.PI / 2), STEEL, place(cx, mid + h, cz, turn, tilt), mid - 5);
  };
  const inL = 0.2;
  const L = { x0: LOUNGE.x0 + inL, x1: LOUNGE.x1 - 0.08, z0: LOUNGE.z0 + inL, z1: LOUNGE.z1 - inL };
  railing(L.x0, L.z1, L.x1, L.z1, 6.5); // front
  railing(L.x0, L.z0, L.x0, L.z1, 6.5); // the far end
  railing(L.x0, L.z0, L.x1, L.z0, 6.5); // back
  railing(L.x1, BLOCK_FRONT, L.x1, L.z1, 6.5); // the short return to the block's wall
  const inB = 0.16;
  const B = { x0: BLOCK.x0 + inB, x1: BLOCK.x1 - inB, z0: BLOCK.z0 + inB, z1: BLOCK.z1 - inB };
  railing(B.x0, B.z1, B.x1, B.z1);
  railing(B.x1, B.z0, B.x1, B.z1);
  railing(B.x0, B.z0, B.x1, B.z0);
  railing(B.x0, B.z0, B.x0, B.z1);

  /* ---- a teak deck on the lounge roof, its boards running front to back ---- */
  const deck = { x0: -6.4, x1: -2.0, z0: -0.2, z1: 3.5 };
  const grain = [1, 0.93, 1.06, 0.97, 1.03, 0.9];
  let k = 0;
  for (let x = deck.x0; x < deck.x1 - 0.05; x += 0.15, k++) {
    add(box(0.14, 0.05, deck.z1 - deck.z0), TEAK, place(x + 0.07, lounge + 0.075, (deck.z0 + deck.z1) / 2), lounge, grain[k % grain.length] * 0.92);
  }
  add(box(deck.x1 - deck.x0 + 0.02, 0.05, deck.z1 - deck.z0 + 0.02), 0x15120f, place((deck.x0 + deck.x1) / 2, lounge + 0.025, (deck.z0 + deck.z1) / 2), lounge - 1);
  blot((deck.x0 + deck.x1) / 2, (deck.z0 + deck.z1) / 2, deck.x1 - deck.x0 + 0.5, deck.z1 - deck.z0 + 0.5, 0, lounge);
  const top = lounge + 0.1; // the deck's surface

  /* ---- a low round table ---- */
  const tx = -4.2;
  const tz = 1.65;
  add(new THREE.CylinderGeometry(0.4, 0.4, 0.035, 40), TEAK, place(tx, top + 0.44, tz), top, 1.08);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 12), STEEL, place(tx, top + 0.22, tz), top);
  add(new THREE.CylinderGeometry(0.22, 0.24, 0.02, 32), STEEL, place(tx, top + 0.01, tz), top);
  add(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 16), 0xe9e4da, place(tx + 0.12, top + 0.54, tz - 0.08), top + 0.4);

  /* ---- two lounge chairs, either side of the table and turned a little towards the garden ---- */
  const chair = (x: number, z: number, turn: number) => {
    const at = (lx: number, ly: number, lz: number, tilt = 0) => {
      const v = new THREE.Vector3(lx, ly, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
      return place(x + v.x, top + ly, z + v.z, turn, tilt);
    };
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.29, 0.27]) add(box(0.04, 0.36, 0.04), STEEL, at(sx, 0.18, sz), top);
    add(box(0.7, 0.05, 0.68), TEAK, at(0, 0.385, 0), top);
    for (const sx of [-0.355, 0.355]) {
      add(box(0.065, 0.04, 0.72), TEAK, at(sx, 0.63, 0.01), top, 1.05);
      add(box(0.03, 0.22, 0.03), STEEL, at(sx, 0.51, 0.27), top);
    }
    add(box(0.66, 0.52, 0.04), TEAK, at(0, 0.66, -0.33, -0.26), top);
    add(new RoundedBoxGeometry(0.62, 0.1, 0.6, 3, 0.035), LINEN, at(0, 0.46, 0.02), top);
    add(new RoundedBoxGeometry(0.6, 0.42, 0.1, 3, 0.04), LINEN, at(0, 0.7, -0.25, -0.26), top);
    blot(x, z, 0.95, 0.95, turn, top);
  };
  chair(tx - 0.95, tz + 0.1, Math.PI / 2 - 0.35);
  chair(tx + 0.95, tz + 0.1, -Math.PI / 2 + 0.35);
  blot(tx, tz, 0.85, 0.85, 0, top);

  /* ---- planters and pots ---- */
  const shrubs: [number, number, number, number][] = []; // x, y (soil), z, size
  const trees: [number, number, number, number][] = [];
  const trough = (x: number, z: number, w: number, d: number, turn = 0) => {
    const y = roofAt(x, z);
    add(box(w, 0.48, d), PLANTER, place(x, y + 0.24, z, turn), y);
    add(box(w + 0.03, 0.025, d + 0.03), PLANTER, place(x, y + 0.4925, z, turn), y, 1.15); // a lip round the top
    add(box(w - 0.08, 0.02, d - 0.08), SOIL, place(x, y + 0.47, z, turn), y);
    blot(x, z, w + 0.35, d + 0.35, turn, y);
    const n = Math.max(2, Math.round(w / 0.44));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const v = new THREE.Vector3(0, 0, t * (w - 0.2)).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn + Math.PI / 2);
      shrubs.push([x + v.x, y + 0.47, z + v.z, 0.095 + 0.012 * ((i * 7) % 3)]);
    }
  };
  const pot = (x: number, z: number) => {
    const y = roofAt(x, z);
    add(new THREE.CylinderGeometry(0.3, 0.24, 0.62, 28), PLANTER, place(x, y + 0.31, z), y);
    add(new THREE.TorusGeometry(0.29, 0.014, 6, 32).rotateX(Math.PI / 2), PLANTER, place(x, y + 0.62, z), y, 1.15);
    add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 28), SOIL, place(x, y + 0.61, z), y);
    blot(x, z, 0.95, 0.95, 0, y);
    trees.push([x, y + 0.61, z, 0.17]);
  };
  /* lounge roof: a row along the back, one along the far end (clear of the stove's flue), and two trees by the deck */
  trough(-7.9, L.z0 + 0.42, 2.6, 0.5);
  trough(-4.2, L.z0 + 0.42, 2.6, 0.5);
  trough(-0.5, L.z0 + 0.42, 2.6, 0.5);
  trough(L.x0 + 0.42, -1.0, 2.2, 0.5, Math.PI / 2);
  pot(-6.85, 3.55);
  pot(-1.55, 3.55);
  /* block roof: a planter at each front corner */
  trough(B.x0 + 1.4, B.z1 - 0.42, 2.0, 0.5);
  trough(B.x1 - 1.4, B.z1 - 0.42, 2.0, 0.5);

  /* ---- put it in the scene ---- */
  const solid = new THREE.Mesh(mergeGeometries(pile), new THREE.MeshBasicMaterial({ vertexColors: true }));
  pile.forEach((g) => g.dispose());
  const shadows = new THREE.Mesh(
    mergeGeometries(blots),
    new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: blotPicture(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
  );
  blots.forEach((g) => g.dispose());
  scene.add(solid, shadows);

  /* the plants: the garden's own shrub and tree models, small */
  const grow = (spots: [number, number, number, number][], sink: number) => {
    if (!spots.length) return;
    const rand = (i: number) => ((Math.sin(i * 91.7 + 3.1) * 43758.5) % 1 + 1) % 1;
    for (const part of ["wood", "leaf"] as const) {
      const model = house.piece(`round|${part}`);
      let like: THREE.InstancedMesh | undefined;
      scene.traverse((o) => {
        if ((o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.Mesh).geometry === model) like = o as THREE.InstancedMesh;
      });
      if (!model || !like) continue;
      const m = new THREE.InstancedMesh(model, like.material, spots.length);
      spots.forEach(([x, y, z, size], i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(i) * 6.3);
        m.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y - sink * size, z), q, new THREE.Vector3(size, size * (0.85 + 0.3 * rand(i + 9)), size)));
        if (like!.instanceColor) m.setColorAt(i, new THREE.Color(0.85 + 0.2 * rand(i + 4), 0.9 + 0.15 * rand(i + 5), 0.8 + 0.2 * rand(i + 6)));
      });
      m.computeBoundingSphere(); // so the walk-through skips them when they are out of view
      scene.add(m);
    }
  };
  grow(shrubs, 1.6);
  grow(trees, 0.2);
}

/* a soft-edged dark patch, for the shadows */
function blotPicture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 64);
  g.filter = "blur(9px)";
  g.fillStyle = "#fff";
  g.fillRect(14, 14, 36, 36);
  const t = new THREE.CanvasTexture(c);
  return t;
}
