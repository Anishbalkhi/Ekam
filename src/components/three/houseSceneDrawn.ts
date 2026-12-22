import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/*
  Everything the camera sees in section 1: an overcast evening on open land,
  and a dark timber house with its lights on. The house is a real model inside
  and out, so the camera can walk in through the open glass door and on through
  three rooms: the lounge, the kitchen and the suite.

  It is a stand-in, drawn in code, until the real home (renders or film) is
  ready. Distances are in metres; y is up, the camera first looks from +z.

  Plan (seen from above, +z towards the first camera):

        x = -9 ............... -2 ........ 3 ............ 9
   z=-3 +----------------------+-----------+
        |  lounge              | kitchen   |   suite    (z = -4 to 3.5)
   z= 3 +--glass---[door]------+---glass---+
                    x = -3 to -1.5
*/

export const FOG = 0xa9b2b4; // the haze the far land fades into; the sky's horizon is the same colour
export const FLOOR = 1.0; // height of the floors above the ground

/** The whole house, roofs included: used to fit the first view to the screen. */
export const HOUSE_BOX = { x0: -9.9, x1: 9.5, y0: 0, y1: 7.2, z0: -4.5, z1: 4.1 };

export type House = {
  /** Stands the big word in the land behind the house: where its middle is, which way it faces, how wide it is. */
  placeWord: (at: THREE.Vector3, facing: THREE.Quaternion, width: number) => void;
  /** Before each redraw: the time, and how visible the big word is (0 to 1). */
  tick: (seconds: number, wordShown: number) => void;
  /** Goes up when something in the scene has changed by itself (the big word's lettering arrived). */
  changed: () => number;
  /** Stops late work (a font still loading) from touching a scene that is gone. */
  dispose: () => void;
};

const F = FLOOR;
const WALL = 0.22; // wall thickness

/* ---------- small tools ---------- */
const seeded = (seed: number) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* smooth random field: the land's hills and colours come from it */
const hash = (x: number, z: number) => {
  let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const noise = (x: number, z: number) => {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
};
const fbm = (x: number, z: number) => {
  let sum = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < 4; i++) {
    sum += amp * noise(x * f, z * f);
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / 0.9375;
};

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

function texture(c: HTMLCanvasElement, tile = 0) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (tile) {
    /* the picture covers "tile" metres; surfaces carry their size in metres as texture coordinates */
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / tile, 1 / tile);
  }
  return t;
}

/* ---------- pictures painted in code ---------- */

/* upright timber boards */
function boardsTexture(red: number, green: number, blue: number, spread: number) {
  const { c, g } = canvas(512, 512);
  const r = seeded(11);
  const boards = 8;
  const bw = 512 / boards;
  for (let i = 0; i < boards; i++) {
    const k = 1 + (r() - 0.5) * spread;
    g.fillStyle = `rgb(${Math.round(red * k)},${Math.round(green * k)},${Math.round(blue * k)})`;
    g.fillRect(i * bw, 0, bw + 1, 512);
    for (let j = 0; j < 22; j++) {
      g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.04 + r() * 0.06})` : `rgba(255,255,255,${0.02 + r() * 0.03})`;
      g.fillRect(i * bw + r() * bw, 0, 1 + r() * 1.5, 512);
    }
    g.fillStyle = "rgba(0,0,0,0.6)";
    g.fillRect(i * bw, 0, 3, 512);
    g.fillStyle = "rgba(255,255,255,0.05)";
    g.fillRect(i * bw + 3, 0, 1.5, 512);
  }
  return texture(c, 1.2);
}

/* oak planks, running left to right */
function plankTexture() {
  const { c, g } = canvas(1024, 1024);
  const r = seeded(23);
  const rows = 12;
  const rh = 1024 / rows;
  for (let j = 0; j < rows; j++) {
    let x = -r() * 420;
    while (x < 1024) {
      const len = 380 + r() * 440;
      const k = 0.84 + r() * 0.28;
      g.fillStyle = `rgb(${Math.round(188 * k)},${Math.round(141 * k)},${Math.round(92 * k)})`;
      g.fillRect(x, j * rh, len + 1, rh + 1);
      g.fillStyle = "rgba(60,36,16,0.45)";
      g.fillRect(x, j * rh, 2, rh);
      x += len;
    }
    for (let s = 0; s < 34; s++) {
      g.fillStyle = `rgba(70,40,15,${0.03 + r() * 0.05})`;
      g.fillRect(0, j * rh + r() * rh, 1024, 1);
    }
    g.fillStyle = "rgba(50,30,12,0.5)";
    g.fillRect(0, j * rh, 1024, 2);
  }
  return texture(c, 2.4);
}

/* fine speckle, so the ground has some grain up close */
function speckleTexture() {
  const { c, g } = canvas(256, 256);
  const r = seeded(31);
  g.fillStyle = "#e4e4e4";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const v = Math.round(150 + r() * 105);
    g.fillStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.45})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2.4, 1 + r() * 2.4);
  }
  return texture(c, 5);
}

/* overcast sky, wrapped right round; the middle row is the horizon */
function skyTexture() {
  const { c, g } = canvas(1024, 512);
  const fog = `#${FOG.toString(16).padStart(6, "0")}`;
  const down = g.createLinearGradient(0, 0, 0, 512);
  down.addColorStop(0, "#4f5b68");
  down.addColorStop(0.26, "#6c7884");
  down.addColorStop(0.42, "#919da4");
  down.addColorStop(0.5, fog);
  down.addColorStop(1, fog);
  g.fillStyle = down;
  g.fillRect(0, 0, 1024, 512);

  const blot = (x: number, y: number, radius: number, rgb: string, alpha: number) => {
    for (const shift of [-1024, 0, 1024]) {
      g.save();
      g.translate(x + shift, y);
      g.scale(1, 0.4);
      const soft = g.createRadialGradient(0, 0, 0, 0, 0, radius);
      soft.addColorStop(0, `rgba(${rgb},${alpha})`);
      soft.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = soft;
      g.fillRect(-radius, -radius, radius * 2, radius * 2);
      g.restore();
    }
  };
  const r = seeded(5);
  for (let i = 0; i < 90; i++) {
    const light = r() < 0.5;
    blot(r() * 1024, 12 + r() * 215, 46 + r() * 120, light ? "216,222,224" : "50,58,68", 0.1 + r() * 0.1);
  }
  /* a pale break in the cloud, low down, behind and to the left of the house */
  blot(880, 214, 210, "238,240,236", 0.5);
  blot(860, 236, 120, "246,244,236", 0.4);
  return texture(c);
}

/* a line of hills as a cut-out, wrapped right round */
function ridgeTexture(seed: number, rough: number, top: string, foot: string) {
  const { c, g } = canvas(2048, 256);
  const off = seed * 13.7;
  const down = g.createLinearGradient(0, 0, 0, 256);
  down.addColorStop(0, top);
  down.addColorStop(1, foot);
  g.fillStyle = down;
  g.beginPath();
  g.moveTo(0, 256);
  for (let x = 0; x <= 2048; x += 4) {
    const a = (x / 2048) * Math.PI * 2;
    const big = fbm(Math.cos(a) * rough + off, Math.sin(a) * rough + off);
    const small = fbm(Math.cos(a) * rough * 4.3 + off * 2, Math.sin(a) * rough * 4.3 - off);
    const height = clamp01(0.1 + 1.05 * Math.pow(big, 1.6) + (small - 0.5) * 0.14);
    g.lineTo(x, 252 - height * 244);
  }
  g.lineTo(2048, 256);
  g.closePath();
  g.fill();
  return texture(c);
}

/* a soft round spot: lamp glows, mist, and the shadows under furniture */
function spotTexture() {
  const { c, g } = canvas(128, 128);
  const soft = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, "rgba(255,255,255,1)");
  soft.addColorStop(0.35, "rgba(255,255,255,0.5)");
  soft.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = soft;
  g.fillRect(0, 0, 128, 128);
  return texture(c);
}

/* the fire behind the stove's glass */
function fireTexture() {
  const { c, g } = canvas(128, 128);
  g.fillStyle = "#2a0d04";
  g.fillRect(0, 0, 128, 128);
  const glow = g.createRadialGradient(64, 96, 4, 64, 84, 78);
  glow.addColorStop(0, "#fff1b8");
  glow.addColorStop(0.3, "#ffb13a");
  glow.addColorStop(0.65, "#e3541a");
  glow.addColorStop(1, "rgba(60,14,4,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  return texture(c);
}

/* a lit room seen through a window from outside: warm walls, a darker floor line, a lamp or two */
function litRoomTexture() {
  const { c, g } = canvas(512, 128);
  const down = g.createLinearGradient(0, 0, 0, 128);
  down.addColorStop(0, "#f1b566");
  down.addColorStop(0.7, "#e59a48");
  down.addColorStop(1, "#8a5324");
  g.fillStyle = down;
  g.fillRect(0, 0, 512, 128);
  for (const [x, radius] of [[110, 90], [380, 70]] as const) {
    const soft = g.createRadialGradient(x, 40, 0, x, 40, radius);
    soft.addColorStop(0, "rgba(255,236,190,0.95)");
    soft.addColorStop(1, "rgba(255,236,190,0)");
    g.fillStyle = soft;
    g.fillRect(0, 0, 512, 128);
  }
  g.fillStyle = "rgba(70,40,18,0.55)";
  g.fillRect(200, 78, 120, 50);
  g.fillRect(430, 60, 46, 68);
  return texture(c);
}

/* the painting in the lounge */
function artTexture() {
  const { c, g } = canvas(512, 336);
  const r = seeded(77);
  g.fillStyle = "#23282b";
  g.fillRect(0, 0, 512, 336);
  for (let i = 0; i < 9; i++) {
    const y = 40 + i * 30 + r() * 12;
    g.fillStyle = `rgba(${150 + Math.round(r() * 70)},${150 + Math.round(r() * 50)},${120 + Math.round(r() * 40)},${0.1 + r() * 0.16})`;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 70 + i) * 10 + r() * 6);
    g.lineTo(512, 336);
    g.lineTo(0, 336);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "rgba(226,170,92,0.85)";
  g.beginPath();
  g.arc(372, 92, 26, 0, Math.PI * 2);
  g.fill();
  return texture(c);
}

/* the word EKAM in heavy, wide capitals; "shape" is its width divided by its height */
function wordTexture(family: string) {
  const size = 420;
  const probe = canvas(8, 8).g;
  const setFont = (g: CanvasRenderingContext2D) => {
    g.font = `900 ${size}px ${family}`;
    /* ask for the font's wide cut, where the browser lets a canvas do so */
    if ("fontStretch" in g) (g as unknown as { fontStretch: string }).fontStretch = "expanded";
    if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = "-6px";
  };
  setFont(probe);
  const m = probe.measureText("EKAM");
  const left = Math.ceil(m.actualBoundingBoxLeft) + 6;
  const wide = left + Math.ceil(m.actualBoundingBoxRight) + 6;
  const up = Math.ceil(m.actualBoundingBoxAscent) + 6;
  const high = up + Math.ceil(m.actualBoundingBoxDescent) + 6;
  const { c, g } = canvas(wide, high);
  setFont(g);
  g.fillStyle = "#fff";
  g.fillText("EKAM", left, up);
  return { map: texture(c), shape: wide / high };
}

/* ---------- the scene ---------- */
export function buildHouse(scene: THREE.Scene, opts: { wideFont: string }): House {
  const rand = seeded(7);
  let gone = false;

  scene.fog = new THREE.Fog(FOG, 120, 820);

  /* the sky's own soft light, and a low sun somewhere behind the cloud */
  scene.add(new THREE.HemisphereLight(0xcdd8e1, 0x6a6753, 2.3));
  const sun = new THREE.DirectionalLight(0xffeeda, 1.9);
  sun.position.set(-24, 36, 30);
  sun.target.position.set(0, 1, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26;
  sun.shadow.camera.bottom = -26;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 120;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const spot = spotTexture();

  /* ----- sky, far hills, mist ----- */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 48, 24),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  const ridge = (radius: number, height: number, seed: number, rough: number, top: string, foot: string, order: number) => {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 96, 1, true),
      new THREE.MeshBasicMaterial({
        map: ridgeTexture(seed, rough, top, foot),
        transparent: true,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    ring.position.y = height / 2 - 14;
    ring.renderOrder = order;
    scene.add(ring);
  };
  ridge(720, 260, 1, 1.3, "#687780", "#96a2a7", -6);
  ridge(520, 170, 2, 1.8, "#55635f", "#869391", -5);
  ridge(340, 92, 3, 2.5, "#465041", "#6c775f", -4);

  const mists: { sprite: THREE.Sprite; x: number; drift: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const a = rand() * Math.PI * 2;
    const far = 170 + rand() * 270;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: spot,
        color: 0xe2e7e8,
        transparent: true,
        opacity: 0.2 + rand() * 0.22,
        depthWrite: false,
        fog: false,
      }),
    );
    sprite.position.set(Math.cos(a) * far, 12 + rand() * 30, Math.sin(a) * far);
    sprite.scale.set(240 + rand() * 220, 46 + rand() * 44, 1);
    sprite.renderOrder = -3;
    scene.add(sprite);
    mists.push({ sprite, x: sprite.position.x, drift: rand() * 6 });
  }

  /* ----- the land ----- */
  {
    const geo = new THREE.PlaneGeometry(1800, 1800, 180, 180);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const colours = new Float32Array(pos.count * 3);
    const moss = new THREE.Color(0x727a4c);
    const dry = new THREE.Color(0xa89f68);
    const peat = new THREE.Color(0x5e5443);
    const mix = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      /* flat where the house stands and where the camera walks, hills further out */
      const far = smooth(75, 330, r);
      /* the land stays low behind and to the left, where the sky is brightest */
      const turn = Math.atan2(z, x) + Math.PI * 0.75;
      const valley = 1 - 0.7 * Math.exp(-Math.pow(Math.atan2(Math.sin(turn), Math.cos(turn)) / 0.55, 2));
      const hills = (fbm(x / 170 + 3.1, z / 170 + 7.7) - 0.36) * 100 * far * valley;
      const bumps = (fbm(x / 16, z / 16) - 0.5) * 0.5 * smooth(13, 36, r);
      pos.setY(i, hills + bumps);
      uv.setXY(i, x, z);

      const a = fbm(x / 42 + 11, z / 42 + 5);
      const b = fbm(x / 9 + 2, z / 9 + 3);
      mix.copy(moss).lerp(dry, smooth(0.34, 0.68, a)).lerp(peat, smooth(0.52, 0.8, b) * 0.55);
      colours[i * 3] = mix.r;
      colours[i * 3 + 1] = mix.g;
      colours[i * 3 + 2] = mix.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    geo.computeVertexNormals();
    const land = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: speckleTexture() }));
    land.receiveShadow = true;
    scene.add(land);
  }

  /* tufts of grass round the house */
  {
    const count = 7600;
    /* one tuft: a handful of thin blades leaning out from a point. Their normals point straight
       up, so a blade takes the same light as the ground it grows from and reads as soft grass. */
    const blades: number[] = [];
    for (let b = 0; b < 6; b++) {
      const turn = (b / 6) * Math.PI * 2 + rand() * 0.9;
      const lean = 0.08 + rand() * 0.2;
      const tall = 0.3 + rand() * 0.3;
      const half = 0.016 + rand() * 0.012;
      const cx = Math.cos(turn);
      const cz = Math.sin(turn);
      const foot = 0.03 + rand() * 0.05;
      blades.push(
        cx * foot - cz * half, -0.04, cz * foot + cx * half,
        cx * foot + cz * half, -0.04, cz * foot - cx * half,
        cx * (foot + lean), tall, cz * (foot + lean),
      );
    }
    const tuft = new THREE.BufferGeometry();
    tuft.setAttribute("position", new THREE.Float32BufferAttribute(blades, 3));
    tuft.setAttribute("normal", new THREE.Float32BufferAttribute(new Array(blades.length / 3).fill([0, 1, 0]).flat(), 3));
    const tufts = new THREE.InstancedMesh(
      tuft,
      new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
      count,
    );
    const at = new THREE.Object3D();
    const tint = new THREE.Color();
    const palette = [0x7f8551, 0xa79d66, 0x6b7247, 0xb5a970, 0x5f6640];
    let placed = 0;
    while (placed < count) {
      const a = rand() * Math.PI * 2;
      const far = 7 + Math.pow(rand(), 1.25) * 88;
      const x = Math.cos(a) * far;
      const z = Math.sin(a) * far;
      const onHouse = x > -11.5 && x < 11 && z > -6 && z < 5.6;
      const onPath = Math.abs(x + 2.25) < 1.9 && z > 5 && z < 42;
      if (onHouse || onPath) continue;
      const s = 0.6 + rand() * 0.9;
      at.position.set(x, 0, z);
      at.rotation.set(0, rand() * Math.PI * 2, 0);
      at.scale.set(s * (0.9 + rand() * 0.6), s, s * (0.9 + rand() * 0.6));
      at.updateMatrix();
      tufts.setMatrixAt(placed, at.matrix);
      tufts.setColorAt(placed, tint.setHex(palette[Math.floor(rand() * palette.length)]));
      placed++;
    }
    scene.add(tufts);
  }

  /* a few boulders */
  {
    const stone = new THREE.MeshStandardMaterial({ color: 0x777870, roughness: 1, flatShading: true });
    const spots: [number, number, number][] = [
      [-24, 4, 1.3], // these two are clear of the heading, bottom left of the first view
      [-26, 6.5, 0.7],
      [12, 15, 1.1],
      [15.5, 8, 1.7],
      [-25, -6, 2.2],
      [22, -9, 1.9],
      [9, 27, 0.6],
    ];
    for (const [x, z, s] of spots) {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), stone);
      rock.position.set(x, s * 0.22, z);
      rock.scale.set(s * (0.9 + rand() * 0.5), s * 0.55, s * (0.8 + rand() * 0.5));
      rock.rotation.y = rand() * 6;
      rock.castShadow = true;
      rock.receiveShadow = true;
      scene.add(rock);
    }
  }

  /* the gravel path up to the steps */
  {
    const { c, g } = canvas(64, 256);
    const along = g.createLinearGradient(0, 0, 0, 256);
    along.addColorStop(0, "rgba(255,255,255,0)");
    along.addColorStop(0.3, "rgba(255,255,255,1)");
    along.addColorStop(1, "rgba(255,255,255,1)");
    g.fillStyle = along;
    g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = "destination-in";
    const across = g.createLinearGradient(0, 0, 64, 0);
    across.addColorStop(0, "rgba(255,255,255,0)");
    across.addColorStop(0.22, "rgba(255,255,255,1)");
    across.addColorStop(0.78, "rgba(255,255,255,1)");
    across.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = across;
    g.fillRect(0, 0, 64, 256);
    const geo = new THREE.PlaneGeometry(3.2, 38);
    geo.rotateX(-Math.PI / 2);
    const path = new THREE.Mesh(
      geo,
      new THREE.MeshLambertMaterial({ color: 0xa39b87, map: texture(c), transparent: true, depthWrite: false }),
    );
    path.position.set(-2.25, 0.03, 24.6);
    path.receiveShadow = true;
    scene.add(path);
  }

  /* ----- materials of the house ----- */
  const planks = plankTexture();
  const clad = new THREE.MeshStandardMaterial({ map: boardsTexture(46, 48, 50, 0.22), roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.7 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x8b8c88, roughness: 0.95 });
  const oak = new THREE.MeshStandardMaterial({ map: planks, roughness: 0.5 });
  const ceiling = new THREE.MeshStandardMaterial({ map: planks, color: 0xd6b48a, roughness: 0.85 });
  const darkCeiling = new THREE.MeshStandardMaterial({ map: planks, color: 0x5d5048, roughness: 0.9 });
  const plaster = new THREE.MeshStandardMaterial({ color: 0xd9d1c3, roughness: 0.95 });
  const timber = new THREE.MeshStandardMaterial({ color: 0xa97c4c, roughness: 0.6 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x4a3526, roughness: 0.6 });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x3d4147, roughness: 1 });
  const cushion = new THREE.MeshStandardMaterial({ color: 0x4b5057, roughness: 1 });
  const mustard = new THREE.MeshStandardMaterial({ color: 0xc88a2e, roughness: 0.75 });
  const linen = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 1 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x9c9993, roughness: 0.75 });
  const black = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.55 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb58a45, roughness: 0.4, metalness: 0.6 });
  const rug = new THREE.MeshStandardMaterial({ color: 0xb9ad98, roughness: 1 });
  const shade = new THREE.MeshStandardMaterial({
    color: 0xf2d6a6,
    emissive: 0xffb866,
    emissiveIntensity: 2.4,
    side: THREE.DoubleSide,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xa9c0cc,
    transparent: true,
    opacity: 0.13,
    roughness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const under = new THREE.MeshBasicMaterial({
    map: spot,
    color: 0x000000,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const house = new THREE.Group();
  scene.add(house);

  /* ----- building blocks ----- */
  const solid = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = house, cast = true) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  /* a plain block, given by its two opposite corners */
  const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material, cast = true) => {
    const mesh = solid(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, house, cast);
    mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return mesh;
  };

  type Opening = { a0: number; a1: number; y0: number; y1: number };
  const outline = (a0: number, a1: number, y0: number, y1: number, openings: Opening[]) => {
    const shape = new THREE.Shape();
    shape.moveTo(a0, y0);
    shape.lineTo(a1, y0);
    shape.lineTo(a1, y1);
    shape.lineTo(a0, y1);
    shape.closePath();
    for (const o of openings) {
      const hole = new THREE.Path();
      hole.moveTo(o.a0, o.y0);
      hole.lineTo(o.a0, o.y1);
      hole.lineTo(o.a1, o.y1);
      hole.lineTo(o.a1, o.y0);
      hole.closePath();
      shape.holes.push(hole);
    }
    return shape;
  };

  /* a boarded wall that runs along x, standing at z, with window and door openings cut out */
  const wallAlongX = (z: number, x0: number, x1: number, y0: number, y1: number, openings: Opening[] = []) => {
    const geo = new THREE.ExtrudeGeometry(outline(x0, x1, y0, y1, openings), { depth: WALL, bevelEnabled: false });
    geo.translate(0, 0, z - WALL / 2);
    return solid(geo, clad);
  };

  /* the same, running along z and standing at x */
  const wallAlongZ = (x: number, z0: number, z1: number, y0: number, y1: number, openings: Opening[] = []) => {
    const geo = new THREE.ExtrudeGeometry(outline(z0, z1, y0, y1, openings), { depth: WALL, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2); // the outline's first axis becomes z
    geo.translate(x + WALL / 2, 0, 0);
    return solid(geo, clad);
  };

  /* a flat sheet (floor or ceiling) whose pattern is laid out in metres */
  const sheet = (x0: number, x1: number, z0: number, z1: number, y: number, mat: THREE.Material, faceUp: boolean) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    geo.rotateX(faceUp ? -Math.PI / 2 : Math.PI / 2);
    geo.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) geo.attributes.uv.setXY(i, pos.getX(i), pos.getZ(i));
    return solid(geo, mat, house, false);
  };

  /* window glass: a pane facing z, or a pane facing x */
  const paneAtZ = (z: number, x0: number, x1: number, y0: number, y1: number) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), glass);
    pane.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
    house.add(pane);
  };
  const paneAtX = (x: number, z0: number, z1: number, y0: number, y1: number) => {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), glass);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
    house.add(pane);
  };

  const rounded = (w: number, h: number, d: number, radius: number) =>
    new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2, h / 2, d / 2) * 0.98);

  /* one piece of furniture, placed by its middle */
  const piece = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = house,
  ) => {
    const mesh = solid(geo, mat, parent);
    mesh.position.set(x, y, z);
    return mesh;
  };

  /* the soft dark patch a piece of furniture leaves on the floor */
  const ground = (x: number, z: number, w: number, d: number, turn = 0) => {
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    const patch = new THREE.Mesh(geo, under);
    patch.position.set(x, F + 0.03, z);
    patch.rotation.y = turn;
    house.add(patch);
  };

  /* a lamp: light in the room, plus the bloom the eye sees round it */
  const lamp = (x: number, y: number, z: number, colour: number, power: number, reach: number, bloom: number) => {
    const light = new THREE.PointLight(colour, power, reach, 2);
    light.position.set(x, y, z);
    house.add(light);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: spot,
        color: colour,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    /* keep "bloom" under twice the distance to the nearest wall: a halo that reaches into a wall is cut off in a hard line */
    halo.position.set(x, y, z);
    halo.scale.set(bloom, bloom, 1);
    house.add(halo);
    return { light, halo };
  };

  /* ===== the glass wing: lounge and kitchen ===== */
  const A = { x0: -9, x1: 3, z0: -3, z1: 3, top: 4.0 };

  /* floor: a slab on short piers, boarded in oak */
  slab(A.x0 - 0.1, A.x1, F - 0.3, F, A.z0 - 0.1, A.z1 + 0.1, concrete);
  sheet(A.x0, A.x1, A.z0, A.z1, F + 0.004, oak, true);
  for (const x of [-8.2, -5.4, -2.6, 0.2]) {
    for (const z of [-2.2, 2.2]) slab(x - 0.22, x + 0.22, 0, F - 0.3, z - 0.22, z + 0.22, concrete);
  }

  /* back wall, with the kitchen's long window */
  const slot = { a0: -1.3, a1: 2.1, y0: F + 1.25, y1: F + 1.9 };
  wallAlongX(A.z0, A.x0, A.x1, F, A.top, [slot]);
  paneAtZ(A.z0, slot.a0, slot.a1, slot.y0, slot.y1);
  slab(-8.94, -2.05, F, A.top, A.z0 + 0.11, A.z0 + 0.15, plaster, false); // the lounge's pale wall

  /* front: floor-to-ceiling glass in eight bays; the bay at x = -3 to -1.5 stands open */
  const glassTop = A.top - 0.22;
  const bays = [-9, -7.5, -6, -4.5, -3, -1.5, 0, 1.5, 3];
  for (let i = 0; i < 8; i++) {
    if (bays[i] !== -3) paneAtZ(A.z1, bays[i] + 0.04, bays[i + 1] - 0.04, F + 0.05, glassTop);
    slab(bays[i] - 0.04, bays[i] + 0.04, F, glassTop, A.z1 - 0.06, A.z1 + 0.06, dark);
  }
  slab(A.x0 - 0.06, A.x1, glassTop, A.top, A.z1 - 0.1, A.z1 + 0.1, dark);
  slab(A.x0 - 0.06, -3, F, F + 0.05, A.z1 - 0.06, A.z1 + 0.06, dark);
  slab(-1.5, A.x1, F, F + 0.05, A.z1 - 0.06, A.z1 + 0.06, dark);
  /* the sliding door, pushed back behind the next bay */
  paneAtZ(A.z1 - 0.09, -4.46, -3.04, F + 0.05, glassTop);

  /* the lounge's far end is glass too */
  const ends = [-3, -1, 1, 3];
  for (let i = 0; i < 3; i++) paneAtX(A.x0, ends[i] + 0.04, ends[i + 1] - 0.04, F + 0.05, glassTop);
  for (const z of [-1, 1]) slab(A.x0 - 0.06, A.x0 + 0.06, F, glassTop, z - 0.04, z + 0.04, dark);
  slab(A.x0 - 0.1, A.x0 + 0.1, glassTop, A.top, A.z0, A.z1, dark);
  slab(A.x0 - 0.06, A.x0 + 0.06, F, F + 0.05, A.z0, A.z1, dark);

  /* ceiling and roof */
  sheet(A.x0, A.x1, A.z0, A.z1, A.top - 0.004, ceiling, false);
  slab(A.x0 - 0.9, A.x1 + 0.2, A.top + 0.02, A.top + 0.28, A.z0 - 0.7, A.z1 + 0.9, dark);
  /* the underside of the eaves. The room lights shine straight through walls, so it is painted a fixed dark
     colour that light does not touch; it also closes the gap between the wall and the roof. */
  {
    const eaves = new THREE.MeshBasicMaterial({ color: 0x121314 });
    slab(A.x0 - 0.9, A.x1, A.top - 0.01, A.top + 0.03, A.z1 - 0.08, A.z1 + 0.9, eaves, false);
    slab(A.x0 - 0.9, A.x0 + 0.08, A.top - 0.01, A.top + 0.03, A.z0 - 0.7, A.z1 + 0.9, eaves, false);
  }

  /* the deck and steps up to the open door */
  slab(-3.7, -0.8, F - 0.14, F, A.z1 + 0.1, 5.0, timber);
  for (let i = 0; i < 3; i++) slab(-3.4, -1.1, 0, F - 0.25 * (i + 1), 5.0 + 0.34 * i, 5.34 + 0.34 * i, timber);

  /* ===== the tall block: the suite ===== */
  const B = { x0: 3, x1: 9, z0: -4, z1: 3.5, top: 4.6 };
  slab(B.x0, B.x1, 0, F, B.z0, B.z1, concrete);
  sheet(B.x0, B.x1, B.z0, B.z1, F + 0.004, oak, true);

  const door = { a0: 1.0, a1: 2.2, y0: F, y1: F + 2.15 }; // from the kitchen
  const front = { a0: 5.0, a1: 7.2, y0: F + 0.9, y1: F + 2.9 }; // the square window seen from outside
  const view = { a0: -2.6, a1: 1.2, y0: F + 0.55, y1: F + 2.95 }; // the picture window by the bed
  wallAlongZ(B.x0, B.z0, B.z1, F, B.top, [door]);
  wallAlongX(B.z1, B.x0, B.x1, F, B.top, [front]);
  wallAlongZ(B.x1, B.z0, B.z1, F, B.top, [view]);
  wallAlongX(B.z0, B.x0, B.x1, F, B.top);
  paneAtZ(B.z1, front.a0, front.a1, front.y0, front.y1);
  paneAtX(B.x1, view.a0, view.a1, view.y0, view.y1);
  /* window frames */
  slab(front.a0 - 0.05, front.a1 + 0.05, front.y1, front.y1 + 0.06, B.z1 - 0.14, B.z1 + 0.14, dark);
  slab(front.a0 - 0.05, front.a1 + 0.05, front.y0 - 0.06, front.y0, B.z1 - 0.14, B.z1 + 0.16, dark);
  slab((front.a0 + front.a1) / 2 - 0.03, (front.a0 + front.a1) / 2 + 0.03, front.y0, front.y1, B.z1 - 0.04, B.z1 + 0.04, dark);
  slab(B.x1 - 0.14, B.x1 + 0.14, view.y1, view.y1 + 0.06, view.a0 - 0.05, view.a1 + 0.05, dark);
  slab(B.x1 - 0.14, B.x1 + 0.16, view.y0 - 0.06, view.y0, view.a0 - 0.05, view.a1 + 0.05, dark);

  sheet(B.x0, B.x1, B.z0, B.z1, B.top - 0.004, darkCeiling, false);

  /* an upper floor on the tall block. The walk does not go up there: its windows are lit panels. */
  const upTop = 6.9;
  const band = { a0: 3.9, a1: 8.1, y0: B.top + 0.75, y1: B.top + 1.75 };
  const side = { a0: -2.2, a1: 2.2, y0: B.top + 0.75, y1: B.top + 1.75 };
  slab(B.x0 - 0.12, B.x1 + 0.12, B.top, B.top + 0.14, B.z0 - 0.12, B.z1 + 0.12, dark);
  wallAlongZ(B.x0, B.z0, B.z1, B.top + 0.14, upTop, [side]);
  wallAlongX(B.z1, B.x0, B.x1, B.top + 0.14, upTop, [band]);
  wallAlongZ(B.x1, B.z0, B.z1, B.top + 0.14, upTop, [side]);
  wallAlongX(B.z0, B.x0, B.x1, B.top + 0.14, upTop);
  {
    const lit = new THREE.MeshBasicMaterial({ map: litRoomTexture(), toneMapped: false });
    const frontRoom = new THREE.Mesh(new THREE.PlaneGeometry(band.a1 - band.a0, band.y1 - band.y0), lit);
    frontRoom.position.set((band.a0 + band.a1) / 2, (band.y0 + band.y1) / 2, B.z1 - 0.06);
    house.add(frontRoom);
    for (const x of [B.x0, B.x1]) {
      const sideRoom = new THREE.Mesh(new THREE.PlaneGeometry(side.a1 - side.a0, side.y1 - side.y0), lit);
      sideRoom.rotation.y = x === B.x0 ? -Math.PI / 2 : Math.PI / 2;
      sideRoom.position.set(x + (x === B.x0 ? 0.06 : -0.06), (side.y0 + side.y1) / 2, 0);
      house.add(sideRoom);
    }
    for (const x of [5.3, 6.7]) slab(x - 0.03, x + 0.03, band.y0, band.y1, B.z1 - 0.05, B.z1 + 0.05, dark, false);
  }
  slab(B.x0 - 0.4, B.x1 + 0.5, upTop, upTop + 0.28, B.z0 - 0.5, B.z1 + 0.7, dark);

  /* ===== the lounge ===== */
  const sofa = (x: number, z: number, turn: number, length: number) => {
    const g = new THREE.Group();
    g.position.set(x, F, z);
    g.rotation.y = turn; // it faces +z before turning
    house.add(g);
    piece(rounded(length, 0.3, 0.92, 0.06), fabric, 0, 0.25, 0, g);
    piece(rounded(length, 0.52, 0.2, 0.08), fabric, 0, 0.62, -0.36, g);
    for (const side of [-1, 1]) piece(rounded(0.18, 0.5, 0.92, 0.07), fabric, side * (length / 2 - 0.09), 0.43, 0, g);
    const seats = Math.max(2, Math.round(length / 0.95));
    const each = (length - 0.4 - 0.03 * (seats - 1)) / seats;
    for (let i = 0; i < seats; i++) {
      const cx = -length / 2 + 0.2 + each / 2 + i * (each + 0.03);
      piece(rounded(each, 0.16, 0.64, 0.06), cushion, cx, 0.47, 0.08, g);
      piece(rounded(each, 0.36, 0.16, 0.07), cushion, cx, 0.73, -0.2, g).rotation.x = -0.2;
    }
    ground(x, z, length + 0.7, 1.7, turn);
  };

  slab(-8.0, -3.9, F + 0.006, F + 0.022, -1.9, 1.0, rug, false);
  sofa(-5.7, -2.2, 0, 2.7); // against the pale wall, looking out through the glass
  sofa(-8.1, -0.35, Math.PI / 2, 1.9); // at the far end, looking down the room

  /* low table */
  piece(rounded(1.35, 0.05, 0.72, 0.02), timber, -5.7, F + 0.35, -0.55);
  piece(rounded(1.0, 0.3, 0.42, 0.03), black, -5.7, F + 0.17, -0.55);
  ground(-5.7, -0.55, 1.9, 1.2);

  /* wood stove in the far corner by the glass, its pipe going up through the roof */
  {
    const sx = -8.15;
    const sz = 1.8;
    slab(sx - 0.5, sx + 0.5, F + 0.004, F + 0.03, sz - 0.5, sz + 0.5, stone, false);
    piece(rounded(0.56, 0.72, 0.5, 0.04), black, sx, F + 0.53, sz);
    for (const dx of [-0.2, 0.2]) {
      for (const dz of [-0.18, 0.18]) piece(new THREE.CylinderGeometry(0.022, 0.022, 0.17, 8), black, sx + dx, F + 0.085, sz + dz);
    }
    piece(new THREE.CylinderGeometry(0.075, 0.075, 3.5, 16), black, sx, F + 0.89 + 1.75, sz - 0.08);
    const fireGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.34),
      new THREE.MeshBasicMaterial({ map: fireTexture(), toneMapped: false }),
    );
    fireGlass.rotation.y = Math.PI / 2; // faces down the room
    fireGlass.position.set(sx + 0.285, F + 0.52, sz);
    house.add(fireGlass);
    ground(sx, sz, 1.3, 1.2);
  }
  const fire = lamp(-7.75, F + 0.55, 1.8, 0xff7a2e, 13, 9, 1.0);

  /* sideboard with the record player */
  piece(rounded(1.9, 0.6, 0.46, 0.02), timber, -3.55, F + 0.44, -2.58);
  slab(-4.4, -2.7, F, F + 0.14, -2.76, -2.42, black);
  piece(rounded(0.46, 0.09, 0.36, 0.015), walnut, -4.0, F + 0.785, -2.58);
  piece(new THREE.CylinderGeometry(0.15, 0.15, 0.016, 32), black, -4.03, F + 0.84, -2.58);
  piece(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 20), mustard, -4.03, F + 0.845, -2.58);
  for (let i = 0; i < 4; i++) {
    const sleeve = piece(
      new THREE.BoxGeometry(0.012, 0.31, 0.31),
      [mustard, linen, fabric, stone][i],
      -3.12 + i * 0.045,
      F + 0.895,
      -2.6,
    );
    sleeve.rotation.z = -0.16;
  }
  ground(-3.55, -2.5, 2.4, 0.9);

  /* the painting */
  piece(new THREE.BoxGeometry(1.7, 1.14, 0.04), timber, -5.7, F + 2.02, A.z0 + 0.17);
  {
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.04), new THREE.MeshStandardMaterial({ map: artTexture(), roughness: 0.9 }));
    art.position.set(-5.7, F + 2.02, A.z0 + 0.193);
    house.add(art);
  }

  /* floor lamp behind the corner sofa */
  piece(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), black, -7.45, F + 0.01, -2.4);
  piece(new THREE.CylinderGeometry(0.012, 0.012, 1.5, 8), black, -7.45, F + 0.75, -2.4);
  piece(new THREE.CylinderGeometry(0.17, 0.23, 0.3, 28, 1, true), shade, -7.45, F + 1.56, -2.4).castShadow = false;
  lamp(-7.45, F + 1.5, -2.3, 0xffc98a, 15, 10, 1.05);

  /* a row of small lights along the ceiling */
  for (const x of [-7.2, -5.2, -3.2]) {
    piece(new THREE.CylinderGeometry(0.05, 0.05, 0.09, 12), black, x, A.top - 0.05, 0.4).castShadow = false;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.04, 16), shade);
    dot.rotation.x = Math.PI / 2;
    dot.position.set(x, A.top - 0.097, 0.4);
    house.add(dot);
  }
  lamp(-5.2, A.top - 0.5, 0.3, 0xffbf80, 20, 12, 0.01);

  /* ===== the kitchen ===== */
  const tx = 0.4;
  const tz = -0.3;
  piece(rounded(2.6, 0.06, 1.0, 0.02), timber, tx, F + 0.74, tz);
  for (const side of [-1, 1]) piece(new THREE.BoxGeometry(0.07, 0.71, 0.78), timber, tx + side * 1.05, F + 0.355, tz);
  ground(tx, tz, 3.5, 2.7);
  for (const cx of [-0.5, 0.4, 1.3]) {
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(cx, F, tz + side * 0.76);
      g.rotation.y = side > 0 ? Math.PI : 0; // each chair faces the table
      house.add(g);
      piece(rounded(0.42, 0.05, 0.42, 0.02), mustard, 0, 0.46, 0, g);
      piece(rounded(0.42, 0.4, 0.04, 0.02), mustard, 0, 0.78, -0.2, g).rotation.x = -0.1;
      for (const lx of [-0.17, 0.17]) {
        for (const lz of [-0.17, 0.17]) piece(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8), black, lx, 0.22, lz, g);
      }
    }
  }

  /* one lamp over the table */
  piece(new THREE.CylinderGeometry(0.006, 0.006, 1.02, 6), black, tx, A.top - 0.51, tz).castShadow = false;
  {
    piece(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mustard, tx, F + 1.72, tz);
    const inside = new THREE.Mesh(new THREE.CircleGeometry(0.33, 32), shade);
    inside.rotation.x = Math.PI / 2;
    inside.position.set(tx, F + 1.724, tz);
    house.add(inside);
  }
  lamp(tx, F + 1.6, tz, 0xffc27a, 34, 11, 1.3);
  lamp(0.4, F + 2.25, -2.2, 0xffd3a1, 12, 7, 0.01); // a hidden strip over the worktop

  /* units along the back wall, under the long window */
  const unitBack = A.z0 + 0.11;
  slab(-1.9, 2.3, F, F + 0.88, unitBack, unitBack + 0.6, black);
  slab(-1.92, 2.32, F + 0.88, F + 0.92, unitBack, unitBack + 0.63, stone);
  slab(2.3, B.x0 - 0.11, F, F + 2.25, unitBack, unitBack + 0.62, black);
  for (const x of [-0.8, 0.3, 1.4]) slab(x - 0.004, x + 0.004, F + 0.06, F + 0.86, unitBack + 0.6, unitBack + 0.606, dark, false);
  piece(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 8), brass, 0.3, F + 1.07, unitBack + 0.2);
  {
    const spout = piece(new THREE.TorusGeometry(0.08, 0.014, 8, 16, Math.PI), brass, 0.3, F + 1.22, unitBack + 0.28);
    spout.rotation.y = Math.PI / 2;
  }

  /* ===== the suite ===== */
  const bx = 6.1;
  const wallIn = B.z0 + 0.11; // the inner face of the wall behind the bed
  slab(4.5, 7.7, F + 0.006, F + 0.022, -2.5, 0.3, rug, false);
  piece(rounded(2.5, 0.95, 0.07, 0.02), timber, bx, F + 0.78, wallIn + 0.04);
  piece(rounded(2.0, 0.28, 2.15, 0.04), walnut, bx, F + 0.2, wallIn + 1.16);
  piece(rounded(1.86, 0.2, 2.0, 0.08), linen, bx, F + 0.43, wallIn + 1.12);
  piece(rounded(1.92, 0.14, 1.45, 0.07), linen, bx, F + 0.56, wallIn + 1.44);
  piece(rounded(1.96, 0.07, 0.5, 0.03), fabric, bx, F + 0.64, wallIn + 1.86);
  for (const side of [-1, 1]) piece(rounded(0.74, 0.16, 0.42, 0.08), linen, bx + side * 0.44, F + 0.62, wallIn + 0.36).rotation.x = 0.3;
  ground(bx, wallIn + 1.2, 2.9, 3.0);
  for (const side of [-1, 1]) {
    const x = bx + side * 1.38;
    piece(rounded(0.46, 0.42, 0.4, 0.02), timber, x, F + 0.21, wallIn + 0.26);
    piece(new THREE.CylinderGeometry(0.05, 0.07, 0.16, 16), brass, x, F + 0.5, wallIn + 0.26);
    piece(new THREE.CylinderGeometry(0.11, 0.14, 0.2, 24, 1, true), shade, x, F + 0.68, wallIn + 0.26).castShadow = false;
    lamp(x, F + 0.74, wallIn + 0.4, 0xffc98a, 11, 8, 0.74);
  }

  /* a soft light in the ceiling, so the room glows through its windows at dusk */
  lamp(5.9, B.top - 0.55, 0.3, 0xffc68a, 26, 12, 0.01);

  /* stone bath by the picture window */
  piece(rounded(0.84, 0.56, 1.7, 0.14), stone, 7.95, F + 0.28, 2.1);
  slab(7.65, 8.25, F + 0.54, F + 0.566, 1.42, 2.78, new THREE.MeshStandardMaterial({ color: 0x4d5759, roughness: 0.15 }), false);
  piece(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 8), brass, 7.34, F + 0.45, 2.75);
  piece(new THREE.TorusGeometry(0.1, 0.016, 8, 16, Math.PI), brass, 7.44, F + 0.9, 2.75);
  ground(7.95, 2.1, 1.5, 2.3);

  /* ----- the big word, standing in the land behind the house ----- */
  const wordMat = new THREE.MeshBasicMaterial({
    color: 0xefe2b6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wordMat);
  word.renderOrder = -1;
  word.visible = false;
  scene.add(word);
  const wordBox = { width: 1, shape: 4.4 };
  let changes = 0;
  const sizeWord = () => word.scale.set(wordBox.width, wordBox.width / wordBox.shape, 1);
  document.fonts
    .load(`900 64px ${opts.wideFont}`, "EKAM")
    .catch(() => [])
    .then(() => {
      if (gone) return;
      const made = wordTexture(opts.wideFont);
      wordMat.map = made.map;
      wordMat.needsUpdate = true;
      wordBox.shape = made.shape;
      sizeWord();
      changes++;
    });

  return {
    placeWord(at, facing, width) {
      word.position.copy(at);
      wordBox.width = width;
      word.quaternion.copy(facing);
      sizeWord();
    },
    changed: () => changes,
    tick(seconds, wordShown) {
      wordMat.opacity = 0.97 * wordShown;
      word.visible = wordShown > 0.003 && wordMat.map !== null;

      const flicker = Math.sin(seconds * 9.1) * 1.5 + Math.sin(seconds * 23.7) * 1.0;
      fire.light.intensity = 13 + flicker;
      fire.halo.material.opacity = 0.5 + flicker * 0.03;

      for (const m of mists) m.sprite.position.x = m.x + Math.sin(seconds * 0.03 + m.drift) * 40;
    },
    dispose() {
      gone = true;
    },
  };
}
