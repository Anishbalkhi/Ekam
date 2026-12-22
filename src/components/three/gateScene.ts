import * as THREE from "three";

/*
  The gate from the Ekam logo, built life size, and the view behind it.

  The logo shows a round arch on two fluted pillars, a lotus crown on top and
  four-point stars. Here that arch is a real doorway in an ivory wall. Its two
  doors carry the elephant emblem and swing open; behind them a long pool runs
  to a stepped tower with ivory piers and a gold spire. It is dusk in there:
  lit windows, lamps along the water, the first stars, and the word EKAM
  standing very large in the sky behind the tower.

  The tower, the pool and the trees are a stand-in drawn in code, because no
  photograph or render of an Ekam project exists yet.

  One unit is one metre. The wall stands on z = 0 and faces +z, towards the
  visitor. Everything behind the wall has a negative z.
*/

/** The page's ivory. The wall is the page, so the two must be the same colour. */
export const PAGE = 0xf4efe6;

const INK = 0x10152c;
const GOLD = 0xc9a45c;
const IVORY = 0xefe8da;

export const GATE = {
  /** half the width of the opening */
  half: 2.3,
  /** height at which the round top starts */
  spring: 5.3,
  /** highest point of the opening */
  top: 7.6,
  /** width of the dark moulding round the opening */
  frame: 0.46,
  /** thickness of the wall at the gate */
  depth: 1.7,
  /** eye height of someone walking through */
  eye: 1.7,
};

/** Top and full width of the gate including its moulding. */
export const GATE_OUTER = { top: GATE.top + GATE.frame, width: (GATE.half + GATE.frame) * 2 };

/** Height of the topmost star above the floor; the layout keeps the page's top bar clear of it. */
export const STARS_TOP = GATE_OUTER.top + 1.5;

const STEP_A = 0.2; // how far the outer moulding stands out from the wall
const STEP_B = 0.34; // and the raised inner band
const POOL = { half: 3.4, near: 6.5, far: 205 }; // the long pool, measured back from the wall
const TOWER_Z = -250;
/** The big word stands this far back, behind the whole skyline. */
export const WORD_Z = -640;

export type Gate = {
  /** The two door leaves. Turn them about their y axis to open: left positive, right negative. */
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
  /** Size and place the big word in the sky: its width and the height of its middle, in metres. */
  placeWord: (width: number, middle: number) => void;
  /**
   * Call once a frame with the time in seconds, and how far the visitor has
   * arrived inside (0 = not yet, 1 = fully), which brings up the big word.
   */
  tick: (seconds: number, arrived: number) => void;
};

const V = (x: number, y: number) => new THREE.Vector2(x, y);

/** A repeatable random number source, so the scene looks the same on every visit. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Outline of a round-topped opening: up the left side, over the top, down the right side. */
function archOutline(half: number, spring: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  const sideSteps = 8;
  for (let i = 0; i < sideSteps; i++) pts.push(V(-half, (spring * i) / sideSteps));
  const arcSteps = 64;
  for (let i = 0; i <= arcSteps; i++) {
    const a = Math.PI * (1 - i / arcSteps);
    pts.push(V(Math.cos(a) * half, spring + Math.sin(a) * half));
  }
  for (let i = sideSteps - 1; i >= 0; i--) pts.push(V(half, (spring * i) / sideSteps));
  return pts;
}

/** A flat band between two arches of the same centre, pushed out from the wall. */
function archBand(innerHalf: number, outerHalf: number, zBack: number, zFront: number, material: THREE.Material) {
  const shape = new THREE.Shape(archOutline(outerHalf, GATE.spring));
  shape.holes.push(new THREE.Path(archOutline(innerHalf, GATE.spring)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: zFront - zBack, bevelEnabled: false, curveSegments: 1 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.z = zBack;
  return mesh;
}

/** The inside face of the doorway: a strip that follows the opening through the wall's thickness. */
function liningGeometry(outline: THREE.Vector2[], zFront: number, zBack: number) {
  const pos: number[] = [];
  const idx: number[] = [];
  outline.forEach((p, i) => {
    pos.push(p.x, p.y, zFront, p.x, p.y, zBack);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** A four-point star like the ones in the logo. */
function starGeometry(radius: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.22;
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    pts.push(V(Math.cos(a) * r, Math.sin(a) * r));
  }
  return new THREE.ShapeGeometry(new THREE.Shape(pts));
}

/** One lotus petal, standing on its base at the origin. */
function petalGeometry(width: number, height: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width, height * 0.42, 0, height);
  s.quadraticCurveTo(-width, height * 0.42, 0, 0);
  return new THREE.ShapeGeometry(s, 10);
}

/** A slim cypress: a spindle turned on a lathe, standing on the ground. */
function cypressGeometry() {
  const profile: [number, number][] = [
    [0.0, 1.0],
    [0.55, 1.3],
    [0.98, 2.6],
    [1.08, 4.2],
    [0.94, 6.6],
    [0.62, 9.2],
    [0.26, 11.4],
    [0.0, 12.4],
  ];
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => V(r, y)),
    10,
  );
}

/* ---------- pictures painted in code ---------- */

function canvasTexture(canvas: HTMLCanvasElement, repeat = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

/**
  Dusk. Only the lowest part of this picture is ever on screen, so the colour
  change is packed into it: deep navy overhead, teal lower down, and the last
  warm light along the horizon behind the tower.
*/
function skyTexture() {
  const { c, g } = makeCanvas(512, 512);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#040a18");
  grad.addColorStop(0.55, "#071428");
  grad.addColorStop(0.72, "#0c2443");
  grad.addColorStop(0.86, "#154067");
  grad.addColorStop(0.945, "#2d668c");
  grad.addColorStop(0.98, "#7f9aa1");
  grad.addColorStop(1, "#e7b780");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 512);
  g.translate(256, 512);
  g.scale(1, 0.5);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, 96);
  glow.addColorStop(0, "rgba(255,206,140,0.95)");
  glow.addColorStop(0.35, "rgba(255,190,120,0.4)");
  glow.addColorStop(1, "rgba(255,190,120,0)");
  g.fillStyle = glow;
  g.fillRect(-256, -1024, 512, 1024);
  return canvasTexture(c);
}

/** A soft, long cloud. */
function cloudTexture() {
  const { c, g } = makeCanvas(512, 192);
  const rnd = seeded(23);
  for (let i = 0; i < 26; i++) {
    const x = 70 + rnd() * 372;
    const y = 96 + (rnd() - 0.5) * 60 * (1 - Math.abs(x - 256) / 300);
    const r = 34 + rnd() * 46;
    const blob = g.createRadialGradient(x, y, 0, x, y, r);
    blob.addColorStop(0, "rgba(255,255,255,0.34)");
    blob.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = blob;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return canvasTexture(c);
}

/** A round soft spot, white on clear, for glows and soft shadows. */
function spotTexture() {
  const { c, g } = makeCanvas(128, 128);
  const spot = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  spot.addColorStop(0, "rgba(255,255,255,1)");
  spot.addColorStop(0.5, "rgba(255,255,255,0.38)");
  spot.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = spot;
  g.fillRect(0, 0, 128, 128);
  return canvasTexture(c);
}

/** Strong along one edge, fading to nothing at the other. */
function fadeTexture() {
  const { c, g } = makeCanvas(4, 128);
  const fade = g.createLinearGradient(0, 128, 0, 0);
  fade.addColorStop(0, "rgba(255,255,255,1)");
  fade.addColorStop(0.35, "rgba(255,255,255,0.4)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, 4, 128);
  return canvasTexture(c);
}

/** The gate's soft shadow on the wall, falling a little down and to the right. */
function gateShadowTexture(area: { x0: number; x1: number; y0: number; y1: number }) {
  const PX = 44; // pixels per metre
  const FAR = 4000; // the gate itself is drawn off the canvas, so only its shadow lands on it
  const { c, g } = makeCanvas(Math.round((area.x1 - area.x0) * PX), Math.round((area.y1 - area.y0) * PX));
  g.shadowColor = "rgba(58,44,22,0.5)";
  g.shadowBlur = 34;
  g.shadowOffsetX = FAR + 0.36 * PX;
  g.shadowOffsetY = 0.14 * PX;
  g.fillStyle = "#000";
  g.beginPath();
  archOutline(GATE.half + GATE.frame + 0.14, GATE.spring).forEach((p, i) => {
    const x = (p.x - area.x0) * PX - FAR;
    const y = (area.y1 - p.y) * PX;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  });
  g.closePath();
  g.fill();
  return canvasTexture(c);
}

const BAY = 3.0; // width of one window bay
const FLOOR = 3.4; // height of one floor
const TILE = { bays: 8, floors: 16 }; // one copy of the window picture

/**
  A curtain wall at dusk: dark glass in fine frames, and the rooms that have
  their lights on. Returns the whole picture and, apart, only the lights, so the
  lit rooms can glow however dark the evening is.
*/
function glassTextures() {
  const CELL = 64;
  const W = TILE.bays * CELL;
  const H = TILE.floors * CELL;
  const whole = makeCanvas(W, H);
  const lights = makeCanvas(W, H);
  const rnd = seeded(11);
  const warm = ["#ffd088", "#ffbe6a", "#ffe2ad", "#f3a650"];
  whole.g.fillStyle = "#0d1329";
  whole.g.fillRect(0, 0, W, H);
  lights.g.fillStyle = "#000";
  lights.g.fillRect(0, 0, W, H);
  for (let fy = 0; fy < TILE.floors; fy++) {
    for (let bx = 0; bx < TILE.bays; bx++) {
      const x = bx * CELL;
      const y = fy * CELL;
      const r = rnd();
      const v = Math.floor(rnd() * 9);
      const lit = r < 0.27;
      const pane = lit
        ? warm[Math.floor(rnd() * warm.length)]
        : r < 0.5
          ? `rgb(${40 + v},${58 + v},${104 + v})`
          : `rgb(${26 + v},${38 + v},${74 + v})`;
      for (const { g } of lit ? [whole, lights] : [whole]) {
        g.globalAlpha = lit ? 0.6 + rnd() * 0.4 : 1;
        g.fillStyle = pane;
        g.fillRect(x + 4, y + 10, CELL - 8, CELL - 16);
        g.globalAlpha = 1;
        /* a mullion down the middle of the pane */
        g.fillStyle = g === lights.g ? "#000" : "#0d1329";
        g.fillRect(x + CELL / 2 - 1, y + 10, 2, CELL - 16);
      }
      /* a soft sheen at the head of each pane and a floor line under it */
      whole.g.fillStyle = "rgba(255,255,255,0.06)";
      whole.g.fillRect(x + 4, y + 10, CELL - 8, 7);
      whole.g.fillStyle = "#18213f";
      whole.g.fillRect(x, y + CELL - 5, CELL, 3);
    }
  }
  return { map: canvasTexture(whole.c, true), lights: canvasTexture(lights.c, true) };
}

/** The word EKAM in the logo's lettering, drawn large enough to stand in the sky. */
function wordTexture(family: string) {
  const SIZE = 400;
  const GAP = SIZE * 0.07;
  const PAD = 20;
  const font = `500 ${SIZE}px ${family}`;
  const probe = makeCanvas(8, 8).g;
  probe.font = font;
  const letters = [..."EKAM"].map((ch) => ({ ch, w: probe.measureText(ch).width }));
  const cap = probe.measureText("EKAM").actualBoundingBoxAscent || SIZE * 0.7;
  const total = letters.reduce((sum, l) => sum + l.w, 0) + GAP * (letters.length - 1);
  const { c, g } = makeCanvas(Math.ceil(total + PAD * 2), Math.ceil(cap + PAD * 2));
  g.font = font;
  g.fillStyle = "#fff";
  let x = PAD;
  for (const l of letters) {
    g.fillText(l.ch, x, PAD + cap);
    x += l.w + GAP;
  }
  /* a little fainter towards the foot, where the skyline crosses it */
  g.globalCompositeOperation = "destination-in";
  const fadeDown = g.createLinearGradient(0, 0, 0, c.height);
  fadeDown.addColorStop(0, "rgba(0,0,0,1)");
  fadeDown.addColorStop(1, "rgba(0,0,0,0.5)");
  g.fillStyle = fadeDown;
  g.fillRect(0, 0, c.width, c.height);
  return canvasTexture(c);
}

/** The two door leaves, painted as one picture so the emblem sits across the join. */
function doorTexture() {
  const W = 640;
  const H = Math.round((W * GATE.top) / (GATE.half * 2));
  const { c, g } = makeCanvas(W, H);
  const tex = canvasTexture(c);
  const px = (metres: number) => (metres / (GATE.half * 2)) * W;
  const y = (metres: number) => H - (metres / GATE.top) * H;
  const gold = "#c9a45c";

  const paint = (emblem?: HTMLImageElement) => {
    g.fillStyle = "#131a36";
    g.fillRect(0, 0, W, H);

    /* a gold line that follows the arch, a hand's width in from the edge */
    const inset = 0.26;
    g.strokeStyle = gold;
    g.lineWidth = 3;
    g.beginPath();
    archOutline(GATE.half - inset, GATE.spring).forEach((p, i) => {
      const cx = W / 2 + px(p.x);
      const cy = y(Math.max(p.y, inset));
      if (i === 0) g.moveTo(cx, cy);
      else g.lineTo(cx, cy);
    });
    g.closePath();
    g.stroke();

    /* a sunk panel low on each leaf */
    for (const side of [-1, 1]) {
      const x0 = W / 2 + side * px(0.3);
      const x1 = W / 2 + side * px(GATE.half - 0.62);
      g.strokeRect(Math.min(x0, x1), y(2.15), Math.abs(x1 - x0), y(0.62) - y(2.15));
    }

    /* where the leaves meet, and a ring handle on each */
    g.fillStyle = "#070a18";
    g.fillRect(W / 2 - 2, 0, 4, H);
    g.lineWidth = 2;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.arc(W / 2 + side * px(0.2), y(2.55), px(0.085), 0, Math.PI * 2);
      g.stroke();
    }

    if (emblem) {
      const w = px(2.9);
      const h = (w * emblem.naturalHeight) / emblem.naturalWidth;
      g.drawImage(emblem, W / 2 - w / 2, y(4.55) - h / 2, w, h);
    }
    tex.needsUpdate = true;
  };

  paint();
  const img = new Image();
  img.onload = () => paint(img);
  img.src = "/brand/ekam-emblem-lg.png";
  return tex;
}

/* ---------- the scene ---------- */

export function buildGate(scene: THREE.Scene, opts: { brandFont: string }): Gate {
  const haze = 0x1f4467;
  scene.fog = new THREE.Fog(haze, 150, 1050);
  /* evening light: a blue sky overhead and a cool, low key light */
  scene.add(new THREE.HemisphereLight(0x86a2d8, 0x1c2433, 1.2));
  const sun = new THREE.DirectionalLight(0xc3d5f7, 1.0);
  sun.position.set(-70, 90, 80);
  scene.add(sun);

  const ink = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.62, emissive: 0x070a16 });
  const gold = new THREE.MeshBasicMaterial({ color: GOLD, fog: false });
  const spot = spotTexture();
  const fade = fadeTexture();
  /** A see-through layer laid on the wall or floor: a wash of light or a soft shadow. */
  const veil = (map: THREE.Texture, color: number, opacity: number) =>
    new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, fog: false });

  /* ----- the wall, which is the page itself, and the floor it stands on ----- */
  const wallShape = new THREE.Shape([V(-220, 0), V(220, 0), V(220, 160), V(-220, 160)]);
  wallShape.holes.push(new THREE.Path(archOutline(GATE.half, GATE.spring)));
  scene.add(new THREE.Mesh(new THREE.ShapeGeometry(wallShape), new THREE.MeshBasicMaterial({ color: PAGE, fog: false })));

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(440, 80).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xe9e2d4, fog: false }),
  );
  floor.position.set(0, 0, 40);
  scene.add(floor);

  /*
    Light and shade that make the wall a wall: a wash of light, shade where wall
    meets floor, and the gate's own shadow. Each is a see-through layer on the
    wall with the doorway cut out of it, so none of them veils the view inside.
  */
  type Area = { x0: number; x1: number; y0: number; y1: number };
  const wallLayer = (area: Area, material: THREE.Material, order: number, cutDoorway = true) => {
    const shape = new THREE.Shape([V(area.x0, area.y0), V(area.x1, area.y0), V(area.x1, area.y1), V(area.x0, area.y1)]);
    if (cutDoorway) shape.holes.push(new THREE.Path(archOutline(GATE.half, GATE.spring)));
    const geo = new THREE.ShapeGeometry(shape);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) - area.x0) / (area.x1 - area.x0), (pos.getY(i) - area.y0) / (area.y1 - area.y0));
    }
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.z = 0.002 * order;
    mesh.renderOrder = order;
    scene.add(mesh);
  };
  wallLayer({ x0: -29, x1: 23, y0: 0, y1: 26 }, veil(spot, 0xffffff, 0.55), 1);
  /* the shade along the wall's foot is lower than the doorway, so it is laid in two runs, one each side */
  const footShade = veil(fade, 0x4a3a20, 0.13);
  wallLayer({ x0: -220, x1: -GATE.half, y0: 0, y1: 1.5 }, footShade, 2, false);
  wallLayer({ x0: GATE.half, x1: 220, y0: 0, y1: 1.5 }, footShade, 2, false);
  const shadowArea = { x0: -5.6, x1: 6.6, y0: 0, y1: 11.6 };
  wallLayer(shadowArea, veil(gateShadowTexture(shadowArea), 0xffffff, 0.62), 3);

  const floorFoot = new THREE.Mesh(new THREE.PlaneGeometry(440, 2.6).rotateX(-Math.PI / 2), veil(fade, 0x4a3a20, 0.2));
  floorFoot.rotation.y = Math.PI; // strongest against the wall
  floorFoot.position.set(0, 0.003, 1.3);
  floorFoot.renderOrder = 2;
  scene.add(floorFoot);

  const footShadow = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.6).rotateX(-Math.PI / 2), veil(spot, 0x3a2c16, 0.3));
  footShadow.position.set(0.5, 0.004, 1.1);
  footShadow.renderOrder = 3;
  scene.add(footShadow);

  /* ----- the gate: stepped moulding, gold lines, pillars, keystone, crown, stars ----- */
  const gate = new THREE.Group();
  scene.add(gate);
  const outer = GATE.half + GATE.frame;
  const inner = GATE.half + 0.2; // edge of the raised inner band
  gate.add(archBand(GATE.half, outer, 0, STEP_A, ink));
  gate.add(archBand(GATE.half, inner, STEP_A, STEP_B, ink));
  gate.add(archBand(GATE.half, GATE.half + 0.045, STEP_B, STEP_B + 0.02, gold));
  gate.add(archBand(inner - 0.03, inner, STEP_B, STEP_B + 0.02, gold));
  gate.add(archBand(outer - 0.05, outer, STEP_A, STEP_A + 0.02, gold));

  const lining = new THREE.Mesh(
    liningGeometry(archOutline(GATE.half, GATE.spring), STEP_B, -GATE.depth),
    new THREE.MeshStandardMaterial({ color: 0x161d3a, roughness: 0.8, side: THREE.DoubleSide }),
  );
  gate.add(lining);

  /* a row of gold beads round the arch, between the two bands */
  const beadGeo = new THREE.CircleGeometry(0.034, 12);
  const beadRing = (inner + outer - 0.05) / 2;
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * (i / 20);
    const bead = new THREE.Mesh(beadGeo, gold);
    bead.position.set(Math.cos(a) * beadRing, GATE.spring + 0.32 + Math.sin(a) * beadRing * 0.985, STEP_A + 0.012);
    if (bead.position.y > GATE.spring + 0.3) gate.add(bead);
  }

  for (const side of [-1, 1]) {
    const x = side * (GATE.half + GATE.frame / 2);
    const block = (w: number, h: number, d: number, y: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, d / 2);
      gate.add(m);
    };
    block(GATE.frame + 0.3, 0.2, 0.58, 0.1, ink); // foot of the pillar, in two steps
    block(GATE.frame + 0.2, 0.5, 0.5, 0.45, ink);
    block(GATE.frame + 0.26, 0.045, 0.54, 0.72, gold);
    block(GATE.frame + 0.2, 0.3, 0.5, GATE.spring, ink); // capital
    block(GATE.frame + 0.3, 0.07, 0.58, GATE.spring + 0.185, ink);
    block(GATE.frame + 0.26, 0.045, 0.54, GATE.spring + 0.13, gold);
    block(GATE.frame + 0.26, 0.045, 0.54, GATE.spring - 0.17, gold);
    /* fluting: fine gold lines up each pillar */
    for (const dx of [-0.11, 0, 0.11]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.014, GATE.spring - 1.12, 0.02), gold);
      line.position.set(x + dx, 0.76 + (GATE.spring - 1.12) / 2, STEP_A + 0.01);
      gate.add(line);
    }
  }

  /* keystone at the top of the arch, with the lotus crown standing on it */
  const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.6, 0.46), ink);
  keystone.position.set(0, GATE.top + GATE.frame / 2 + 0.02, 0.23);
  gate.add(keystone);
  const keyPlate = new THREE.Mesh(starGeometry(0.15), gold);
  keyPlate.position.set(0, GATE.top + GATE.frame / 2 + 0.02, 0.465);
  gate.add(keyPlate);

  const crown = new THREE.Group();
  crown.position.set(0, GATE_OUTER.top + 0.06, 0.24);
  const petals: [number, number, number][] = [
    [0, 0.19, 0.8],
    [0.5, 0.16, 0.62],
    [-0.5, 0.16, 0.62],
    [1.02, 0.13, 0.47],
    [-1.02, 0.13, 0.47],
  ];
  for (const [turn, w, h] of petals) {
    const petal = new THREE.Mesh(petalGeometry(w, h), gold);
    petal.rotation.z = -turn;
    crown.add(petal);
  }
  crown.add(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.04), gold));
  gate.add(crown);

  /* stars in an arc above the crown */
  const stars: THREE.Mesh[] = [];
  const starRing = STARS_TOP - 0.24 - GATE.spring;
  const starSpec: [number, number][] = [
    [0, 0.24],
    [0.36, 0.15],
    [-0.36, 0.15],
    [0.74, 0.11],
    [-0.74, 0.11],
    [1.1, 0.08],
    [-1.1, 0.08],
  ];
  for (const [angle, size] of starSpec) {
    const star = new THREE.Mesh(starGeometry(size), gold);
    star.position.set(Math.sin(angle) * starRing, GATE.spring + Math.cos(angle) * starRing, 0.03);
    gate.add(star);
    stars.push(star);
  }

  /* ----- the doors ----- */
  /* the doors show their painted colours whatever the light: the picture mostly lights itself */
  const doorPicture = doorTexture();
  const doorMat = new THREE.MeshStandardMaterial({
    map: doorPicture,
    color: 0x6a6a6a,
    emissive: 0xffffff,
    emissiveMap: doorPicture,
    emissiveIntensity: 0.72,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const makeLeaf = (side: -1 | 1) => {
    const outline = archOutline(GATE.half, GATE.spring).filter((p) => p.x * side >= -1e-6);
    const pts = side < 0 ? [...outline, V(0, 0)] : [V(0, 0), ...outline];
    const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (GATE.half * 2) + 0.5, pos.getY(i) / GATE.top);
    geo.translate(-side * GATE.half, 0, 0); // hinge on the leaf's outer edge
    const leaf = new THREE.Group();
    leaf.position.set(side * GATE.half, 0, -GATE.depth + 0.06);
    leaf.add(new THREE.Mesh(geo, doorMat));
    scene.add(leaf);
    return leaf;
  };
  const leftDoor = makeLeaf(-1);
  const rightDoor = makeLeaf(1);

  /* ----- everything that stands up behind the wall; it is drawn twice, the second time upside down as the pool's reflection ----- */
  const world = new THREE.Group();

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(5200, 2400), new THREE.MeshBasicMaterial({ map: skyTexture(), fog: false }));
  sky.position.set(0, 1200, -1200);
  world.add(sky);

  /* the first stars */
  const starCount = 340;
  const starAt = new Float32Array(starCount * 3);
  const starShade = new Float32Array(starCount * 3);
  const starRnd = seeded(41);
  for (let i = 0; i < starCount; i++) {
    starAt[i * 3] = (starRnd() - 0.5) * 3600;
    starAt[i * 3 + 1] = 190 + Math.pow(starRnd(), 0.7) * 1500;
    starAt[i * 3 + 2] = -1180;
    const shade = 0.3 + starRnd() * 0.7;
    starShade.set([shade, shade, shade], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starAt, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starShade, 3));
  const nightSky = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ map: spot, color: 0xdfe8ff, vertexColors: true, size: 3.4, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false }),
  );
  nightSky.renderOrder = -3;
  world.add(nightSky);

  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTexture(), color: 0x8fa9d2, transparent: true, opacity: 0.18, depthWrite: false, fog: false });
  const cloudSpec: [number, number, number, number][] = [
    [-190, 470, 620, 0.9],
    [330, 330, 470, 1.4],
    [-640, 300, 560, 1.1],
    [820, 520, 700, 0.7],
    [90, 700, 820, 0.5],
  ];
  for (const [x, y, width, speed] of cloudSpec) {
    const cloud = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 0.34), cloudMat);
    cloud.position.set(x, y, -1150);
    cloud.userData.drift = { x, speed };
    cloud.renderOrder = -2;
    world.add(cloud);
  }

  const glass = glassTextures();
  const glassMat = (tint: number, glow: number) =>
    new THREE.MeshStandardMaterial({
      map: glass.map,
      color: tint,
      roughness: 0.5,
      emissive: 0xffffff,
      emissiveMap: glass.lights,
      emissiveIntensity: glow,
    });
  const towerMat = glassMat(0xffffff, 1.2);
  const farMat = glassMat(0x9fb0d6, 0.75);

  /** A glass-fronted block standing on y0, with the window picture kept at one size whatever the block's size. */
  const block = (w: number, h: number, d: number, x: number, y0: number, z: number, mat: THREE.Material) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const face = [
      [d, h],
      [d, h],
      [0, 0],
      [0, 0],
      [w, h],
      [w, h],
    ];
    for (let f = 0; f < 6; f++) {
      for (let i = 0; i < 4; i++) {
        const k = f * 4 + i;
        uv.setXY(k, (uv.getX(k) * face[f][0]) / (BAY * TILE.bays), (uv.getY(k) * face[f][1]) / (FLOOR * TILE.floors));
      }
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y0 + h / 2, z);
    world.add(mesh);
    return mesh;
  };

  /* ivory stonework on the tower: upright piers on each front and a band at each step. All one batch of boxes. */
  const stoneBoxes: THREE.Matrix4[] = [];
  const noTurn = new THREE.Quaternion();
  const stoneBox = (w: number, h: number, d: number, x: number, y0: number, z: number) => {
    stoneBoxes.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y0 + h / 2, z), noTurn, new THREE.Vector3(w, h, d)));
  };
  /** One part of the tower: glass block, piers across its front, a stone band round its top. */
  const tier = (w: number, h: number, d: number, x: number, y0: number, piers: number) => {
    block(w, h, d, x, y0, TOWER_Z, towerMat);
    const front = TOWER_Z + d / 2;
    for (let i = 0; i < piers; i++) {
      const px = x - w / 2 + (w * i) / (piers - 1);
      const corner = i === 0 || i === piers - 1;
      stoneBox(corner ? 1.2 : 0.7, h + 1.1, 1.0, px, y0, front + 0.3);
    }
    stoneBox(w + 1.0, 0.9, d + 1.0, x, y0 + h - 0.45, TOWER_Z);
  };
  tier(62, 8, 30, 0, 0, 17); // podium
  tier(19, 24, 22, -27, 0, 6); // wings
  tier(19, 24, 22, 27, 0, 6);
  tier(24, 48, 24, 0, 8, 9); // shaft
  tier(17, 12, 17, 0, 56, 7);
  tier(11, 6, 11, 0, 68, 5);

  const stone = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: IVORY, roughness: 0.9, emissive: 0x3a2e1f }), // softly floodlit
    stoneBoxes.length,
  );
  stoneBoxes.forEach((m, i) => stone.setMatrixAt(i, m));
  world.add(stone);

  /* gold at the very top: a cap, four fins, a fine spire, and a glow round them */
  const towerGold = new THREE.MeshBasicMaterial({ color: 0xdcb96e });
  const goldPart = (geo: THREE.BufferGeometry, x: number, y: number, z = TOWER_Z) => {
    const m = new THREE.Mesh(geo, towerGold);
    m.position.set(x, y, z);
    world.add(m);
  };
  goldPart(new THREE.BoxGeometry(7, 1.4, 7), 0, 75.2);
  for (const [fx, fz] of [
    [-2.6, 2.6],
    [2.6, 2.6],
    [-2.6, -2.6],
    [2.6, -2.6],
  ]) {
    goldPart(new THREE.BoxGeometry(0.5, 3.4, 0.5), fx, 77.6, TOWER_Z + fz);
  }
  goldPart(new THREE.CylinderGeometry(0.06, 0.34, 9.5, 8), 0, 80.65);
  goldPart(new THREE.SphereGeometry(0.42, 12, 10), 0, 85.6);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: spot, color: 0xffe2a6, opacity: 0.5, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
  );
  halo.position.set(0, 77, TOWER_Z + 8);
  halo.scale.set(52, 52, 1);
  world.add(halo);

  /* and warm light spilling from the podium at its foot */
  const spill = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: spot, color: 0xffb866, opacity: 0.2, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
  );
  spill.position.set(0, 7, TOWER_Z + 22);
  spill.scale.set(190, 62, 1);
  world.add(spill);

  /* quieter buildings further off, so the skyline has depth */
  const skyline: [number, number, number, number][] = [
    [-60, -300, 26, 50],
    [64, -320, 24, 60],
    [-106, -380, 30, 68],
    [114, -400, 30, 54],
    [-38, -430, 20, 42],
    [44, -455, 22, 48],
    [-158, -480, 34, 76],
    [168, -505, 36, 62],
  ];
  for (const [x, z, w, h] of skyline) block(w, h, w, x, 0, z, farMat);

  /* the garden: two rows of cypress, rounder trees behind them, clipped hedges, lamps along the pool */
  const rnd = seeded(5);
  const tint = new THREE.Color();
  const m4 = new THREE.Matrix4();
  const place = (x: number, y: number, z: number, sx: number, sy = sx, sz = sx) =>
    m4.compose(new THREE.Vector3(x, y, z), noTurn, new THREE.Vector3(sx, sy, sz));

  const cypressZ: number[] = [];
  for (let z = -34; z > -POOL.far; z -= 13) cypressZ.push(z); // none right beside the visitor at the end of the walk
  const cypress = new THREE.InstancedMesh(cypressGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), cypressZ.length * 2);
  const cypressTrunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.15, 0.2, 1.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x2f2822, roughness: 1 }),
    cypressZ.length * 2,
  );
  let n = 0;
  for (const z of cypressZ) {
    for (const side of [-1, 1]) {
      const s = 0.86 + rnd() * 0.3;
      cypress.setMatrixAt(n, place(side * 10.6, 0, z, s));
      cypress.setColorAt(n, tint.setHSL(0.42 + rnd() * 0.03, 0.3 + rnd() * 0.08, 0.17 + rnd() * 0.04));
      cypressTrunk.setMatrixAt(n, place(side * 10.6, 0.7, z, 1));
      n++;
    }
  }

  const roundZ: number[] = [];
  for (let z = -44; z > -POOL.far - 30; z -= 17) roundZ.push(z);
  const canopy = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(3.4, 3),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
    roundZ.length * 2,
  );
  const canopyTrunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.22, 0.3, 3.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x2f2822, roughness: 1 }),
    roundZ.length * 2,
  );
  n = 0;
  for (const z of roundZ) {
    for (const side of [-1, 1]) {
      const s = 0.85 + rnd() * 0.45;
      const x = side * (17.5 + rnd() * 3.5);
      const dz = (rnd() - 0.5) * 6;
      canopy.setMatrixAt(n, place(x, 3.0 + 2.9 * s, z + dz, s, s * 0.9, s));
      canopy.setColorAt(n, tint.setHSL(0.4 + rnd() * 0.05, 0.26 + rnd() * 0.08, 0.15 + rnd() * 0.04));
      canopyTrunk.setMatrixAt(n, place(x, 1.7, z + dz, 1));
      n++;
    }
  }

  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2c4a3b, roughness: 1 });
  for (const side of [-1, 1]) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, POOL.far - 14), hedgeMat);
    hedge.position.set(side * 8.2, 0.425, -(POOL.far + 14) / 2);
    world.add(hedge);
  }

  const lampZ: number[] = [];
  for (let z = -38; z > -POOL.far; z -= 24) lampZ.push(z);
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, 3.1, 6), ink, lampZ.length * 2);
  const lantern = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.17, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffdc94 }),
    lampZ.length * 2,
  );
  const glowAt: number[] = [];
  n = 0;
  for (const z of lampZ) {
    for (const side of [-1, 1]) {
      post.setMatrixAt(n, place(side * 4.7, 1.55, z, 1));
      lantern.setMatrixAt(n, place(side * 4.7, 3.2, z, 1));
      glowAt.push(side * 4.7, 3.2, z);
      n++;
    }
  }
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute("position", new THREE.Float32BufferAttribute(glowAt, 3));
  const lampGlow = new THREE.Points(
    glowGeo,
    new THREE.PointsMaterial({ map: spot, color: 0xffc777, size: 4.2, sizeAttenuation: true, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  world.add(cypress, cypressTrunk, canopy, canopyTrunk, post, lantern, lampGlow);

  scene.add(world);
  const reflection = world.clone(true);
  reflection.scale.y = -1;
  scene.add(reflection);

  const clouds: THREE.Object3D[] = [];
  for (const group of [world, reflection]) {
    group.traverse((o) => {
      if (o.userData.drift) clouds.push(o);
    });
  }

  /* ----- the ground: stone round the pool, lawn beyond, with the pool left open so the reflection shows through ----- */
  const flat = (shape: THREE.Shape, color: number) => {
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color, roughness: 1 }),
    );
    scene.add(mesh);
    return mesh;
  };
  const STONE_HALF = 7.7;
  const BACK = 1300;
  const paving = new THREE.Shape([V(-STONE_HALF, 0), V(STONE_HALF, 0), V(STONE_HALF, BACK), V(-STONE_HALF, BACK)]);
  paving.holes.push(new THREE.Path([V(-POOL.half, POOL.near), V(POOL.half, POOL.near), V(POOL.half, POOL.far), V(-POOL.half, POOL.far)]));
  flat(paving, 0xe6dfd2);
  for (const side of [-1, 1]) {
    const a = side * STONE_HALF;
    const b = side * 1500;
    flat(new THREE.Shape([V(Math.min(a, b), 0), V(Math.max(a, b), 0), V(Math.max(a, b), BACK), V(Math.min(a, b), BACK)]), 0x9fb08c);
  }

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(POOL.half * 2, POOL.far - POOL.near).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x0a1630, transparent: true, opacity: 0.5 }),
  );
  water.position.set(0, -0.04, -(POOL.near + POOL.far) / 2);
  scene.add(water);

  /* a pale stone rim round the pool */
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.9 });
  const rim = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), rimMat);
    m.position.set(x, 0.08, z);
    scene.add(m);
  };
  const poolLength = POOL.far - POOL.near;
  const poolMid = -(POOL.near + POOL.far) / 2;
  rim(0.4, poolLength + 0.8, -POOL.half - 0.2, poolMid);
  rim(0.4, poolLength + 0.8, POOL.half + 0.2, poolMid);
  rim(POOL.half * 2, 0.4, 0, -POOL.near + 0.2);
  rim(POOL.half * 2, 0.4, 0, -POOL.far - 0.2);

  /* ----- the word EKAM, very large, in the sky behind the whole skyline. It shows once the visitor is through the gate. ----- */
  const wordMat = new THREE.MeshBasicMaterial({ color: 0xe6edff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wordMat);
  word.visible = false;
  word.renderOrder = -1;
  scene.add(word);
  const wordBox = { width: 600, middle: 180, shape: 0.22 }; // shape = height ÷ width, known once the lettering is drawn
  const setWord = () => {
    word.scale.set(wordBox.width, wordBox.width * wordBox.shape, 1);
    word.position.set(0, wordBox.middle, WORD_Z);
  };
  const drawWord = () => {
    const picture = wordTexture(opts.brandFont);
    const canvas = picture.image as HTMLCanvasElement;
    wordBox.shape = canvas.height / canvas.width;
    wordMat.map = picture;
    wordMat.needsUpdate = true;
    setWord();
  };
  /* the lettering can only be drawn once its font has arrived */
  if (document.fonts?.load) document.fonts.load(`500 64px ${opts.brandFont}`, "EKAM").then(drawWord, drawWord);
  else drawWord();

  return {
    leftDoor,
    rightDoor,
    placeWord(width, middle) {
      wordBox.width = width;
      wordBox.middle = middle;
      setWord();
    },
    tick(seconds, arrived) {
      wordMat.opacity = 0.42 * arrived;
      word.visible = arrived > 0.002 && wordMat.map !== null;
      stars.forEach((star, i) => {
        const s = 1 + Math.sin(seconds * 1.4 + i * 1.9) * 0.16;
        star.scale.set(s, s, 1);
      });
      /* clouds drift slowly to the right and come round again */
      for (const cloud of clouds) {
        const { x, speed } = cloud.userData.drift as { x: number; speed: number };
        cloud.position.x = ((x + seconds * speed * 3 + 1400) % 2800) - 1400;
      }
    },
  };
}
