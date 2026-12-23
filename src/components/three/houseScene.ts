import * as THREE from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { SURFACES, loadHouse, type Kit } from "./houseLoad";
import { buildLand } from "./houseLand";
import { DUSK, lit, type Probe } from "./houseLook";

/*
  The house at dusk. The model, its furniture and the light in it are made in
  Blender by the scripts in /model and fetched by houseLoad.ts; this file gives
  every piece its surface, and adds what has to be worked out live: reflections,
  glass, the fire, the glow round the lamps and the big word behind the house.

  Metres; x runs right along the front, y up, z towards the garden.
*/

export const FOG = 0x4c5a70; // shown for the moment before the first picture
export const FLOOR = 1.0; // height of the floors above the ground
/** The whole house, deck and steps included: the first view is fitted to it. */
export const HOUSE_BOX = { x0: -10.2, x1: 9.7, y0: 0, y1: 7.2, z0: -4.6, z1: 5.9 };

export type House = {
  /** Stands the big word EKAM in the land behind the house. */
  placeWord: (at: THREE.Vector3, facing: THREE.Quaternion, width: number) => void;
  /** Before each picture: seconds for the fire's flicker, how much of the word shows, and where the camera is. */
  tick: (seconds: number, wordShown: number, eye: THREE.Vector3) => void;
  /** Goes up whenever something in the scene has changed by itself. */
  changed: () => number;
  /** One step of the work left over from loading (the reflections indoors). False once there is none left. */
  settle: () => boolean;
  /** How much of the white line drawing over the outside shows, 0 to 1, and the picture's size in pixels (only when it was asked for with `outline`). */
  outline: (shown: number, width: number, height: number) => void;
  /** One of the model's pieces, by name ("out|steel" and so on), as it came from Blender. */
  piece: (name: string) => THREE.BufferGeometry | undefined;
  dispose: () => void;
};

type Room = "wing" | "block" | "garden";

/* sorts a mesh's triangles by the room they are in, so each room can have its own reflections */
function byRoom(mesh: THREE.Mesh, where: (x: number, y: number, z: number) => Room) {
  const g = mesh.geometry;
  const p = g.attributes.position;
  const index = g.index!;
  const sorted: Record<Room, number[]> = { wing: [], block: [], garden: [] };
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    const b = index.getX(i + 1);
    const c = index.getX(i + 2);
    sorted[where((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getY(a) + p.getY(b) + p.getY(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3)].push(a, b, c);
  }
  const out: { room: Room; geometry: THREE.BufferGeometry }[] = [];
  const v = new THREE.Vector3();
  for (const room of ["wing", "block", "garden"] as const) {
    const list = sorted[room];
    if (!list.length) continue;
    const part = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(g.attributes)) part.setAttribute(name, attribute);
    part.setIndex(list);
    const box = new THREE.Box3();
    for (const i of list) box.expandByPoint(v.fromBufferAttribute(p, i));
    part.boundingBox = box;
    part.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    out.push({ room, geometry: part });
  }
  return out;
}

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
};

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
  /* lit like the sky behind it: pale at the top, warmer towards the horizon */
  const wash = g.createLinearGradient(0, 0, 0, high);
  wash.addColorStop(0, "#fbf5e8");
  wash.addColorStop(0.5, "#f8efdd");
  wash.addColorStop(1, "#f3e1c6");
  g.fillStyle = wash;
  g.fillText("EKAM", left, up);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, shape: wide / high };
}

const GLASS = {
  vertexShader: /* glsl */ `
varying vec3 vAt; varying vec3 vOut;
void main() {
	vec4 at = modelMatrix * vec4( position, 1.0 );
	vAt = at.xyz; vOut = normalize( mat3( modelMatrix ) * normal );
	gl_Position = projectionMatrix * viewMatrix * at;
}`,
  /* mirrors whichever side the camera is on, more the flatter it is looked at; the rest shows through, a little greyer */
  fragmentShader: /* glsl */ `
uniform samplerCube around; uniform vec3 probeAt, boxLow, boxHigh; uniform float fitted, strength;
varying vec3 vAt; varying vec3 vOut;
void main() {
	vec3 look = normalize( vAt - cameraPosition );
	vec3 n = normalize( vOut ); n *= - sign( dot( n, look ) );
	vec3 m = reflect( look, n );
	vec3 reach = max( ( boxHigh - vAt ) / m, ( boxLow - vAt ) / m );
	vec3 hit = vAt + m * min( min( reach.x, reach.y ), reach.z ) - probeAt;
	vec3 dir = mix( m, normalize( hit ), fitted );
	float mirror = ( 0.055 + 0.945 * pow( 1.0 - abs( dot( look, n ) ), 5.0 ) ) * 1.25;
	mirror = min( mirror, 0.85 ) * strength;
	vec3 c = min( textureCube( around, dir ).rgb, vec3( 6.0 ) );
	gl_FragColor = vec4( c * mirror, clamp( mirror + 0.05, 0.0, 1.0 ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
};

/* a lampshade is brightest where the bulb is straight behind it, and falls off towards its sides */
const SHINE = {
  vertexShader: `varying vec3 vN; varying vec3 vP; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); vP = p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }`,
  fragmentShader: /* glsl */ `
uniform vec3 colour; uniform float edge; varying vec3 vN; varying vec3 vP;
void main() {
	float f = abs( dot( normalize( vN ), normalize( vP ) ) );
	gl_FragColor = vec4( colour * mix( edge, 1.0, f * f ), 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
};

const FIRE = {
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: /* glsl */ `
uniform float time; varying vec2 vUv;
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float noise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float curl( vec2 p ) { return noise( p ) * 0.55 + noise( p * 2.1 + 7.0 ) * 0.28 + noise( p * 4.3 + 3.0 ) * 0.17; }
void main() {
	vec2 p = vec2( vUv.x, 1.0 - vUv.y );
	float sway = ( curl( vec2( p.x * 3.0, p.y * 2.2 - time * 1.1 ) ) - 0.5 ) * 0.34 * p.y;
	float x = ( p.x - 0.5 + sway ) * 2.0;
	float tongue = curl( vec2( p.x * 5.0 + sway * 4.0, p.y * 2.4 - time * 1.9 ) );
	float reach = 0.80 * ( 1.0 - x * x * 1.15 ) * ( 0.55 + 0.9 * tongue );
	float flame = smoothstep( 0.0, 0.42, reach - p.y + 0.16 );
	float heart = smoothstep( 0.12, 0.62, reach - p.y );
	vec3 c = mix( vec3( 1.0, 0.17, 0.02 ), vec3( 1.0, 0.62, 0.20 ), heart ) * flame * ( 0.8 + 3.6 * heart );
	/* two logs and the embers under them */
	float logA = smoothstep( 0.055, 0.035, abs( p.y - 0.13 - ( p.x - 0.5 ) * 0.10 ) ) * step( abs( p.x - 0.47 ), 0.34 );
	float logB = smoothstep( 0.05, 0.03, abs( p.y - 0.22 + ( p.x - 0.5 ) * 0.22 ) ) * step( abs( p.x - 0.55 ), 0.26 );
	float wood = max( logA, logB );
	float ember = noise( p * vec2( 26.0, 40.0 ) + vec2( 0.0, time * 0.15 ) );
	c = mix( c, vec3( 0.03, 0.015, 0.01 ) + vec3( 1.6, 0.32, 0.05 ) * pow( ember, 3.0 ), wood * 0.9 );
	c += vec3( 1.3, 0.25, 0.04 ) * smoothstep( 0.10, 0.0, p.y ) * ( 0.4 + 0.8 * ember );
	gl_FragColor = vec4( c + vec3( 0.03, 0.011, 0.005 ), 1.0 );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,
};

/*
  The line drawing over the outside, for the flight over the house: the edges
  of the walls, roof, deck and window frames, as steady lines nearly two
  pixels wide.

  Where an edge has a twin straight below it (the top and bottom of the roof's
  edge, of the deck, of the planters) only the top one is kept, so the drawing
  reads as single clean lines rather than pairs. The lines are drawn on from
  the front left corner of the house to the back right, and are nudged towards the camera by half a percent of
  their distance (enough for the depth test to tell them from their face) so they sit on their faces, while edges the
  house itself hides stay hidden.
*/
function lineDrawing(pieces: THREE.BufferGeometry[]) {
  const level = new Map<string, number[][]>(); // level edges, by where they run on the ground plan (to 15 cm)
  const upright: number[][] = [];
  const v = new THREE.Vector3();
  const q = (n: number) => Math.round(n / 0.15);
  for (const piece of pieces) {
    const p = new THREE.EdgesGeometry(piece, 28).attributes.position;
    for (let i = 0; i < p.count; i += 2) {
      const e = [p.getX(i), p.getY(i), p.getZ(i), p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
      if (v.set(e[3] - e[0], e[4] - e[1], e[5] - e[2]).length() < 0.06) continue;
      if (Math.abs(v.y) > 0.02 * v.length()) {
        upright.push(e);
        continue;
      }
      const key = [q(e[0]) + "," + q(e[2]), q(e[3]) + "," + q(e[5])].sort().join(" ");
      const list = level.get(key);
      if (list) list.push(e);
      else level.set(key, [e]);
    }
  }
  /* of level twins less than half a metre apart, keep the top one (a window's head and sill are further apart and both stay) */
  const kept = [...upright];
  for (const list of level.values()) {
    list.sort((m, n) => n[1] - m[1]);
    let last = Infinity;
    for (const e of list)
      if (last - e[1] > 0.5) {
        kept.push(e);
        last = e[1];
      }
  }
  const geometry = new LineSegmentsGeometry().setPositions(kept.flat());
  const material = new LineMaterial({ color: 0xf3ead6, linewidth: 1.8, transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.shown = shown;
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "uniform float shown;\nvarying float vLeft;\nvoid main() {")
      .replace(
        "vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );",
        `vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );
			start.xyz -= normalize( start.xyz ) * max( 0.05, length( start.xyz ) * 0.005 ); end.xyz -= normalize( end.xyz ) * max( 0.05, length( end.xyz ) * 0.005 );
			vec3 mid = ( instanceStart + instanceEnd ) * 0.5;
			float along = clamp( ( mid.x + 10.5 ) / 21.0 * 0.62 + ( 6.0 - mid.z ) / 11.0 * 0.38, 0.0, 1.0 );
			vLeft = shown * 1.3 - along;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform float shown;\nvarying float vLeft;\nvoid main() {")
      .replace("gl_FragColor = vec4( diffuseColor.rgb, alpha );", "alpha *= smoothstep( 0.0, 0.22, vLeft ) * min( 1.0, shown * 2.5 );\n\t\t\tif ( alpha < 0.004 ) discard;\n\t\t\tgl_FragColor = vec4( diffuseColor.rgb, alpha );");
  };
  const shown = { value: 0 };
  const lines = new LineSegments2(geometry, material);
  lines.renderOrder = 6;
  lines.frustumCulled = false;
  lines.visible = false;
  return {
    lines,
    show(amount: number, width: number, height: number) {
      shown.value = amount;
      material.opacity = 0.9;
      material.resolution.set(width, height);
      lines.visible = amount > 0.002;
    },
  };
}

/* ---------- the scene ---------- */
export async function buildHouse(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  opts: { wideFont: string; stopped: () => boolean; outline?: boolean },
): Promise<House> {
  const kit: Kit = await loadHouse(renderer);
  if (opts.stopped()) {
    kit.dispose();
    throw new Error("stopped");
  }
  const { far } = buildLand(scene, kit);
  let changes = 0;
  let gone = false;

  /* ---- what each room's surfaces mirror ---- */
  const probes: Record<Room, Probe> = {
    wing: { at: new THREE.Vector3(-3.4, 2.5, 0.7), box: new THREE.Box3(new THREE.Vector3(-9, 1, -3), new THREE.Vector3(3, 4, 3)), soft: null, sharp: null },
    block: { at: new THREE.Vector3(6.1, 2.6, 0.6), box: new THREE.Box3(new THREE.Vector3(3, 1, -4), new THREE.Vector3(9, 4.6, 3.5)), soft: null, sharp: null },
    garden: { at: new THREE.Vector3(-3, 2.2, 13), box: null, soft: null, sharp: null },
  };
  const users: Record<Room, THREE.MeshStandardMaterial[]> = { wing: [], block: [], garden: [] };
  const panes: { room: Room; mat: THREE.ShaderMaterial }[] = [];
  const softener = new THREE.PMREMGenerator(renderer);
  const targets: THREE.WebGLRenderTarget[] = [];

  /* ---- surfaces ---- */
  const made = new Map<string, THREE.MeshStandardMaterial>();
  const surface = (key: string, layer: string, room: Room) => {
    const id = [key, layer, room].join();
    const known = made.get(id);
    if (known) return known;
    const s = SURFACES[key];
    const colour = new THREE.Color(s.tex ? (s.tint ?? "#ffffff") : (s.color ?? "#ffffff")).multiplyScalar(s.gain ?? 1);
    const mat = new THREE.MeshStandardMaterial({
      color: colour,
      roughness: s.roughTex ? 1 : (s.rough ?? 0.7),
      metalness: s.metal ?? 0,
      lightMap: kit.picture("light_" + layer),
      vertexColors: !!s.vertex,
      side: s.twoSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    if (s.tex) mat.map = kit.picture(s.tex + "_c");
    if (s.tex && s.bump) {
      mat.normalMap = kit.picture(s.tex + "_n");
      mat.normalScale.setScalar(s.bump);
    }
    if (s.roughTex) mat.roughnessMap = kit.picture(s.tex + "_r");
    if (s.sheer) Object.assign(mat, { transparent: true, opacity: 0.6, depthWrite: false });
    lit(mat, probes[room], layer === "out" || room === "garden" ? DUSK : 1.25);
    users[room].push(mat);
    made.set(id, mat);
    return mat;
  };

  const fire = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 } }, ...FIRE });
  const clear: THREE.Mesh[] = [];
  const thin: THREE.Mesh[] = [];
  const bulbs: THREE.Mesh[] = [];
  const indoors = (x: number): Room => (x < 2.95 ? "wing" : "block");
  for (const [name, mesh] of kit.meshes) {
    const [layer, key] = name.split("|");
    if (layer === "tall" || layer === "round") continue; // trees: see houseLand.ts
    if (layer === "plain") {
      const s = SURFACES[key];
      if (key === "glass") {
        for (const part of byRoom(mesh, (x, y) => (y > 4.7 ? "garden" : indoors(x)))) {
          const mat = new THREE.ShaderMaterial({
            uniforms: {
              around: { value: null },
              probeAt: { value: new THREE.Vector3() },
              boxLow: { value: new THREE.Vector3() },
              boxHigh: { value: new THREE.Vector3() },
              fitted: { value: 0 },
              strength: { value: 0 },
            },
            ...GLASS,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneMinusSrcAlphaFactor,
          });
          panes.push({ room: part.room, mat });
          const m = new THREE.Mesh(part.geometry, mat);
          clear.push(m);
          scene.add(m);
        }
      } else if (key === "fire") {
        scene.add(new THREE.Mesh(mesh.geometry, fire));
      } else {
        /* lampshades and bulbs simply shine */
        const mat = new THREE.ShaderMaterial({ uniforms: { colour: { value: new THREE.Color(s.glow!).multiplyScalar(s.power ?? 1) }, edge: { value: key === "shade" ? 0.22 : 0.7 } }, ...SHINE, side: s.twoSided ? THREE.DoubleSide : THREE.FrontSide });
        const m = new THREE.Mesh(mesh.geometry, mat);
        if (key === "bulb") bulbs.push(m);
        scene.add(m);
      }
      continue;
    }
    const where = layer === "out" ? (): Room => "garden" : layer === "in" ? indoors : (x: number, y: number, z: number): Room => (z > 3.6 || y > 4.7 ? "garden" : indoors(x));
    for (const part of byRoom(mesh, where)) {
      const m = new THREE.Mesh(part.geometry, surface(key, layer, part.room));
      if (SURFACES[key].sheer) thin.push(m);
      scene.add(m);
    }
  }

  /* ---- the line drawing over the outside, for the flight over the house ---- */
  const drawing = opts.outline
    ? lineDrawing([...kit.meshes].filter(([name]) => (name.startsWith("out|") && name !== "out|soil") || name === "plain|glass").map(([, m]) => m.geometry))
    : null;
  if (drawing) scene.add(drawing.lines);

  /* ---- a soft glow round the lamps ---- */
  const glows: THREE.Sprite[] = [];
  {
    const { c, g } = canvas(128, 128);
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      r.addColorStop(t, `rgba(255,255,255,${(Math.pow(1 - t, 3.2) * 0.9).toFixed(4)})`);
    }
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    const map = new THREE.CanvasTexture(c);
    const glow = (x: number, y: number, z: number, size: number, strength: number, colour = 0xffc98a) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: colour, opacity: strength, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.position.set(x, y, z);
      s.scale.setScalar(size);
      s.renderOrder = 4;
      scene.add(s);
      glows.push(s);
      return s;
    };
    /* the low posts stand left and right of the path in turn */
    for (let i = 0; i < 9; i++) glow(-2.4 + (i % 2 ? 1.5 : -1.5), 0.55, 8.6 + i * 3.6, 0.95, 0.3);
    glow(-7.62, 2.54, -2.42, 1.7, 0.2);
    glow(0.4, 2.6, -0.22, 1.5, 0.18);
    glow(4.59, 1.95, -3.6, 0.95, 0.17);
    glow(7.51, 1.95, -3.6, 0.95, 0.17);
    for (const x of [3.9, 8.3]) for (const s of [-1, 1]) glow(x, FLOOR + 1.85 + s * 0.12, 3.66, 0.7, 0.32);
  }

  /* ---- the big word, standing in the land behind the house ---- */
  const wordMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wordMat);
  word.visible = false;
  word.renderOrder = -1;
  scene.add(word);
  const wordBox = { width: 1, shape: 4 };
  const sizeWord = () => word.scale.set(wordBox.width, wordBox.width / wordBox.shape, 1);
  const family = opts.wideFont;
  void document.fonts
    .load(`900 100px ${family}`, "EKAM")
    .catch(() => {})
    .then(() => {
      if (gone) return;
      const drawn = wordTexture(family);
      wordMat.map = drawn.map;
      wordMat.needsUpdate = true;
      wordBox.shape = drawn.shape;
      sizeWord();
      changes++;
    });

  /* ---- pictures of the surroundings ---- */
  const hide = () => {
    const was = [...clear, ...glows, ...bulbs, word].map((o) => [o, o.visible] as const);
    for (const [o] of was) o.visible = false;
    return () => {
      for (const [o, v] of was) o.visible = v;
    };
  };
  const capture = (room: Room, size = 256) => {
    const probe = probes[room];
    const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType });
    const eye = new THREE.CubeCamera(0.05, 2000, target);
    eye.position.copy(probe.at);
    const show = hide();
    const all = [...made.values()];
    const strength = all.map((m) => m.envMapIntensity);
    for (const m of all) m.envMapIntensity = 0;
    eye.update(renderer, scene);
    all.forEach((m, i) => (m.envMapIntensity = strength[i]));
    show();
    const soft = softener.fromCubemap(target.texture);
    targets.push(target, soft);
    probe.sharp = target.texture;
    probe.soft = soft.texture;
    for (const m of users[room]) m.envMap = soft.texture;
    changes++;
  };
  /* the garden first: until the rooms have their own pictures, they borrow it */
  {
    const sky = new THREE.Scene();
    sky.add(far);
    const target = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const eye = new THREE.CubeCamera(1, 2000, target);
    eye.position.copy(probes.garden.at);
    eye.update(renderer, sky);
    scene.add(far);
    const soft = softener.fromCubemap(target.texture);
    targets.push(target, soft);
    for (const room of ["wing", "block", "garden"] as const) for (const m of users[room]) m.envMap = soft.texture;
  }
  const todo: (() => void)[] = [() => capture("garden"), () => capture("wing"), () => capture("block")];

  const inside = { was: null as Room | null };
  const setPanes = (eye: THREE.Vector3) => {
    const room: Room = eye.z < 3 && eye.x > -9 && eye.x < 9 ? indoors(eye.x) : "garden";
    if (inside.was !== room) {
      inside.was = room;
      for (const m of clear) m.renderOrder = room === "garden" ? 3 : 1;
      for (const m of thin) m.renderOrder = 2;
    }
    for (const { room: own, mat } of panes) {
      const probe = room === "garden" || own === "garden" ? probes.garden : probes[own];
      if (mat.uniforms.around.value === probe.sharp) continue;
      mat.uniforms.around.value = probe.sharp;
      mat.uniforms.strength.value = probe.sharp ? 1 : 0;
      mat.uniforms.fitted.value = probe.box ? 1 : 0;
      mat.uniforms.probeAt.value.copy(probe.at);
      if (probe.box) {
        mat.uniforms.boxLow.value.copy(probe.box.min);
        mat.uniforms.boxHigh.value.copy(probe.box.max);
      }
    }
  };

  /*
    Hand the graphics chip every picture and every drawing program now, while
    the loading screen is still up. Otherwise each is sent the first time it
    comes into view, and the walk stops for a third of a second as it enters
    each new part of the house.
  */
  const sent = new Set<THREE.Texture>();
  const keep = (v: unknown) => {
    if (v instanceof THREE.Texture && !(v as THREE.CubeTexture).isCubeTexture) sent.add(v);
  };
  scene.traverse((o) => {
    const mats = (o as THREE.Mesh).material;
    if (!mats) return;
    for (const m of Array.isArray(mats) ? mats : [mats]) {
      for (const v of Object.values(m)) keep(v);
      for (const u of Object.values((m as THREE.ShaderMaterial).uniforms ?? {})) keep(u.value);
    }
  });
  for (const t of sent) renderer.initTexture(t);
  await renderer.compileAsync(scene, new THREE.PerspectiveCamera());
  if (opts.stopped()) {
    gone = true;
    kit.dispose();
    throw new Error("stopped");
  }

  return {
    placeWord(at, facing, width) {
      word.position.copy(at);
      wordBox.width = width;
      word.quaternion.copy(facing);
      sizeWord();
    },
    changed: () => changes,
    outline(shown, width, height) {
      drawing?.show(shown, width, height);
    },
    piece: (name) => kit.meshes.get(name)?.geometry,
    settle() {
      todo.shift()?.();
      if (!todo.length) softener.dispose();
      return todo.length > 0;
    },
    tick(seconds, wordShown, eye) {
      wordMat.opacity = 0.97 * wordShown;
      word.visible = wordShown > 0.003 && wordMat.map !== null;
      fire.uniforms.time.value = seconds + 4;
      setPanes(eye);
    },
    dispose() {
      gone = true;
      softener.dispose();
      for (const t of targets) t.dispose();
      wordMat.map?.dispose();
      kit.dispose();
    },
  };
}
