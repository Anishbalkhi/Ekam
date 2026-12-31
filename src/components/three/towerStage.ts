import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { REST } from "./tour";

/*
  The tower on the first screen (31 Dec 2026, made to look real the same day): the G+14 tower, its plot and the town
  round it, modelled by model/tower.py, on a clear morning (31 Dec 2026, was dusk). The morning light on the tower, the plot and the cars was worked out in Blender
  (model/towerbake.py) and comes in as pictures, so walls carry sun, soft shade and contact shadows. Behind every
  window pane the page draws a room in depth (walls, floor, ceiling, a sofa, curtains) in daylight, a few with a lamp
  still on, with the bright sky reflected on the glass. Trees sway; the two glass lift cars ride the front.
  As the visitor scrolls the camera goes once round the tower and stops where the side panels talk; it stays level,
  so the walls stand straight, and shifts the picture instead of tilting (only the last, high view looks down).
*/

export type TowerStage = { dispose(): void };

type Options = {
  section: HTMLElement;
  reduceMotion: boolean;
  roomy: boolean;
  onReady(): void;
  onFail(): void;
};

/* the camera keeps the tower filling the frame, top included, with only a strip of ground below (31 Dec 2026).
   Each stop is a view [angle round (0 = the front), distance, height, looking at height]; the camera holds it for a
   stretch of scroll round its rest point (tour.ts), so a panel can be read, and goes round between them. */
const VIEWS: [number, number, number, number][] = [
  [-0.55, 122, 10, 30], // the tagline
  [-0.2, 124, 18, 30], // Vihighar
  [0.72, 84, 44, 38], // floors: close, beside the floor numbers
  [2.3, 112, 16, 30], // elevation
  [6.1, 128, 8, 30], // lifts: low at the front, looking up past the lobby, as a person would
  [6.95, 140, 70, 27], // land: high, the plot outlined
];
const HOLD = 0.035;
const KEYS: [number, number, number, number, number][] = [];
VIEWS.forEach((v, i) => {
  KEYS.push([Math.max(0, REST[i] - HOLD), ...v], [Math.min(1, REST[i] + HOLD), ...v]);
  if (i === 3) KEYS.push([0.68, 4.1, 114, 20, 30]); // round the back on the way to the lifts
});
KEYS[0][0] = 0;
KEYS[KEYS.length - 1][0] = 1;
/* where each side panel starts, half way between two stops */
export const STEPS = REST.map((r, i) => (i ? (r + REST[i - 1]) / 2 : 0));
const TOP = 49.1; // the roof, as model/tower.py builds it
const FOV = 30;
const TRY_BOKEH = false; // depth blur: turned off, it blackened the far ground

const smooth = (t: number) => t * t * (3 - 2 * t);

function camAt(p: number) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  if (KEYS[i + 1][0] <= KEYS[i][0]) return KEYS[i + 1].slice(1);
  const a = KEYS[i], b = KEYS[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))));
  return [1, 2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * t);
}

/* the morning sky, shared by the sky dome and the reflections in the window glass */
const SKY_FN = `
  uniform vec3 zenith, mid, horizon, ground, sunDir;
  vec3 skyCol(vec3 d){
    float h = d.y;
    vec3 c = h > 0.0 ? mix(horizon, mid, smoothstep(0.0, 0.2, h)) : mix(horizon, ground, smoothstep(0.0, 0.05, -h));
    c = h > 0.2 ? mix(mid, zenith, smoothstep(0.2, 0.75, h)) : c;
    float s = max(dot(d, sunDir), 0.0);
    c += vec3(1.0, 0.92, 0.8) * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.6) + vec3(1.0, 0.97, 0.9) * smoothstep(0.99965, 0.99985, s) * 30.0;
    c = mix(c, horizon * 1.05, (1.0 - smoothstep(-0.02, 0.06, h)) * 0.5);   // morning haze over the land
    return c;
  }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }`;

const SKY_VERT = `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FRAG = `
  varying vec3 vDir;
  uniform float time;
  ${SKY_FN}
  void main(){
    vec3 d = normalize(vDir);
    vec3 c = skyCol(d);
    float h = d.y;
    if (h > 0.0) {
      /* a few soft morning clouds, brighter on the sun's side, drifting */
      vec2 q = d.xz / (h + 0.08) * vec2(0.7, 1.3) + vec2(time * 0.014, 0.0);
      float k = smoothstep(0.5, 0.7, fbm(q)) * smoothstep(0.02, 0.12, h) * (1.0 - smoothstep(0.55, 0.95, h));
      float s = max(dot(d, sunDir), 0.0);
      vec3 cloud = mix(vec3(0.66, 0.71, 0.8), vec3(1.15, 1.1, 1.02), clamp(pow(s, 2.0) * 0.6 + 0.5 * fbm(q * 2.3 + 3.0), 0.0, 1.0));
      c = mix(c, cloud, k * 0.92);
    }
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/* a window pane: a room in depth behind the glass (interior mapping), lit or dark, with curtains and the sky on the glass */
const PANE_VERT = `
  attribute vec2 uv1;
  attribute vec4 color;
  varying vec2 vUv; varying vec2 vSize; varying vec4 vData; varying vec3 vWorld; varying vec3 vN;
  #include <fog_pars_vertex>
  void main(){
    vUv = uv; vSize = uv1; vData = color;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const PANE_FRAG = `
  varying vec2 vUv; varying vec2 vSize; varying vec4 vData; varying vec3 vWorld; varying vec3 vN;
  uniform float time;
  ${SKY_FN}
  #include <fog_pars_fragment>
  float h1(float n){ return fract(sin(n * 91.7) * 43758.5453); }
  float box(vec2 p, vec2 a, vec2 b){ return step(a.x, p.x) * step(p.x, b.x) * step(a.y, p.y) * step(p.y, b.y); }
  void main(){
    vec3 n = normalize(vN);
    vec3 up = vec3(0.0, 1.0, 0.0);
    vec3 U = normalize(cross(up, n));
    vec3 Vw = normalize(vWorld - cameraPosition);
    vec3 v = vec3(dot(Vw, U), dot(Vw, up), min(dot(Vw, n), -0.002));
    float W = vSize.x, H = 1.0 - vSize.y;     // the model file stores every second coordinate as 1 - v
    float seed = vData.x, litv = vData.y, curtain = vData.z, kind = vData.w;
    bool lobby = kind > 0.6, door = kind > 0.35 && !lobby, small = kind < 0.1;
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    vec2 p = uv * vec2(W, H);

    /* what the room's lamp is like */
    float on = step(0.01, litv);
    float tone = clamp((litv - 0.25) / 0.75, 0.0, 1.0);
    vec3 lamp = tone < 0.3 ? vec3(1.0, 0.6, 0.3) : tone < 0.6 ? vec3(1.0, 0.78, 0.55) : tone < 0.9 ? vec3(0.82, 0.88, 1.0) : vec3(0.7, 0.55, 0.4);
    if (lobby) lamp = vec3(1.0, 0.8, 0.6);
    /* by day only a few rooms still have a lamp on */
    lamp *= on * (lobby ? 1.0 : step(h1(seed * 5.7), 0.14)) * (0.75 + 0.5 * h1(seed * 3.3));
    vec3 day = vec3(0.05, 0.052, 0.055);     // seen from out in the sun, rooms read dark

    vec3 col;
    if (small) {
      /* frosted bathroom glass */
      col = lamp * (0.35 + 0.15 * uv.y) + day * (0.7 + 0.2 * uv.y);
    } else {
      float floorY = (door || lobby) ? -0.02 : -0.88;
      float ceilY = H + (lobby ? 0.2 : door ? 0.35 : 0.42);
      float D = lobby ? 6.5 : 3.4 + h1(seed * 7.0) * 1.6;
      float x0 = -0.5 - h1(seed * 3.0) * 1.2, x1 = W + 0.5 + h1(seed * 5.0) * 1.2;
      vec3 o = vec3(p, 0.0);
      vec3 sv = vec3(abs(v.x) < 1e-4 ? 1e-4 : v.x, abs(v.y) < 1e-4 ? 1e-4 : v.y, v.z);
      float tx = ((sv.x > 0.0 ? x1 : x0) - o.x) / sv.x;
      float ty = ((sv.y > 0.0 ? ceilY : floorY) - o.y) / sv.y;
      float tz = (-D - o.z) / sv.z;
      float t = min(tx, min(ty, tz));
      vec3 hp = o + v * t;
      vec3 nrm; vec3 alb;
      float pk = h1(seed * 11.0);
      vec3 wall = pk < 0.3 ? vec3(0.7, 0.68, 0.64) : pk < 0.55 ? vec3(0.66, 0.58, 0.46) : pk < 0.75 ? vec3(0.5, 0.58, 0.62) : pk < 0.9 ? vec3(0.52, 0.58, 0.46) : vec3(0.62, 0.42, 0.36);
      if (lobby) wall = vec3(0.32, 0.22, 0.15);
      if (t == tz) {
        nrm = vec3(0.0, 0.0, 1.0); alb = wall;
        float sx0 = mix(x0, x1, 0.18 + 0.2 * h1(seed * 19.0)), sx1 = sx0 + 2.0 + h1(seed * 23.0);
        float sofa = box(hp.xy, vec2(sx0, floorY), vec2(sx1, floorY + 0.85));
        alb = mix(alb, mix(vec3(0.12, 0.1, 0.09), vec3(0.42, 0.36, 0.3), h1(seed * 29.0)), sofa);
        float art = box(hp.xy, vec2(sx0 + 0.4, floorY + 1.35), vec2(sx1 - 0.4, floorY + 1.95));
        alb = mix(alb, vec3(h1(seed * 31.0), h1(seed * 37.0), h1(seed * 41.0)) * 0.5 + 0.1, art * step(0.4, h1(seed * 43.0)));
        if (lobby) alb = mix(alb, vec3(0.75, 0.62, 0.42), box(hp.xy, vec2(W * 0.3, floorY), vec2(W * 0.7, floorY + 1.1)));
      } else if (t == tx) {
        nrm = vec3(-sign(sv.x), 0.0, 0.0); alb = wall * 0.92;
        alb = mix(alb, vec3(0.2, 0.13, 0.08), box(vec2(-hp.z, hp.y), vec2(D - 1.5, floorY), vec2(D - 0.6, floorY + 2.1)));
      } else if (sv.y < 0.0) {
        nrm = up;
        alb = lobby ? vec3(0.55, 0.5, 0.45) : h1(seed * 13.0) > 0.5 ? vec3(0.3, 0.19, 0.11) : vec3(0.55, 0.52, 0.47);
        alb = mix(alb, vec3(0.25, 0.08, 0.06), box(hp.xz, vec2(mix(x0, x1, 0.3), -D * 0.75), vec2(mix(x0, x1, 0.7), -D * 0.3)) * step(0.5, h1(seed * 47.0)));
      } else {
        nrm = -up; alb = vec3(0.72, 0.7, 0.66);
      }
      vec3 L = vec3((x0 + x1) * 0.5, ceilY - 0.25, -D * 0.5);
      vec3 dl = L - hp;
      float fall = 2.4 / (1.0 + 0.32 * dot(dl, dl));
      vec3 light = lamp * fall * (0.45 + 0.55 * max(dot(nrm, normalize(dl)), 0.0));
      light += lamp * 0.12 + day * mix(1.3, 0.3, clamp(-hp.z / D, 0.0, 1.0)) * (nrm.y < -0.5 ? 0.6 : 1.0);
      if (tone > 0.9 && on > 0.5) light += vec3(0.25, 0.4, 0.9) * (0.5 + 0.5 * sin(time * 6.0 + seed * 40.0) * sin(time * 2.3)) * 0.6;
      col = alb * light;
      /* the lamp itself, on the ceiling */
      if (t == ty && sv.y > 0.0) col += lamp * 5.0 * smoothstep(0.32, 0.18, length(hp.xz - L.xz));
      col *= mix(1.0, 0.55, clamp(-hp.z / D, 0.0, 1.0));
      /* curtains just behind the glass */
      float c = curtain;
      float cover = c > 0.9 ? 1.0 : step(p.x, c * 0.5 * W) + step(W - c * 0.5 * W, p.x);
      if (h1(seed * 61.0) < 0.18) {            // venetian blinds instead of curtains
        float down = H * (0.35 + 0.6 * h1(seed * 67.0));
        if (p.y > H - down) col = vec3(0.62, 0.6, 0.56) * (day * 3.0 + lamp * 0.5) * (0.7 + 0.3 * step(0.5, fract(p.y * 14.0)));
      } else if (cover > 0.5 && c > 0.01) {
        vec3 fab = mix(vec3(0.75, 0.68, 0.55), vec3(0.42, 0.32, 0.28), h1(seed * 17.0)) * (0.82 + 0.18 * sin(p.x * 21.0 + seed * 9.0));
        col = fab * (day * 2.6 + lamp * 0.6);
      }
    }
    /* the glass: a little of the sky reflected, more at a glancing angle */
    float F = 0.16 + 0.84 * pow(1.0 - max(dot(-Vw, n), 0.0), 5.0);
    vec3 r = reflect(Vw, n);
    vec3 refl = skyCol(r);
    /* below the horizon the glass mirrors the ground and the treetops, not more sky */
    refl = mix(refl, vec3(0.1, 0.12, 0.08), smoothstep(0.02, -0.06, r.y));
    refl *= 0.92 + 0.16 * h1(floor(vWorld.y / 3.15) * 3.7 + seed);   // panes are never perfectly flat
    col = col * (1.0 - F) * 0.75 + refl * F;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/* film grain and a soft vignette, last of all */
const GRAIN = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
    float r(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 q = vUv - 0.5;
      vec3 g = c.rgb;
      g = mix(g, g * g * (3.0 - 2.0 * g), 0.22);                                 // a gentle S-curve
      float l = dot(g, vec3(0.299, 0.587, 0.114));
      g *= mix(vec3(0.97, 0.99, 1.03), vec3(1.03, 1.0, 0.95), smoothstep(0.2, 0.8, l));   // cool shade, warm light
      g *= 1.0 - dot(q, q) * 0.22;
      g += (r(vUv * 913.0 + fract(time)) - 0.5) * 0.04;
      c.rgb = g;
      gl_FragColor = c;
    }`,
};

const OBJECTS = new Set(["tower", "site", "cars", "windows", "clear", "glow", "trees", "context", "capsule_a", "capsule_b"]);
const BAKED = new Set(["tower", "site", "cars"]);

/* the look of each material: [picture, colour over it]; plain colours where there is no picture */
const SURFACE: Record<string, [string | null, string]> = {
  plaster: ["plaster", "#ffffff"], band: ["plaster", "#e2ddd5"], soffit: ["plaster", "#ece7df"], inner: ["plaster", "#cbc3b8"], tank: ["plaster", "#bdb7ae"],
  stone: ["stone", "#ffffff"], roof: ["roof", "#ffffff"], paver: ["paver", "#ffffff"], asphalt: ["asphalt", "#ffffff"], lawn: ["lawn", "#ffffff"],
  scrub: ["scrub", "#f6ecd0"], solar: ["solar", "#ffffff"],
  pvc: [null, "#9c9b96"], ac: [null, "#d2d2ce"], grille: [null, "#1c1c1c"], black: [null, "#0b0b0b"], soil: [null, "#33261b"], kerb: [null, "#a6a49e"],
  paint: [null, "#dcdcd6"], paint_y: [null, "#d9ae2a"], red: [null, "#8c1410"], wood: [null, "#5a3a22"], pot: [null, "#7a4228"],
  cloth_a: [null, "#b03228"], cloth_b: [null, "#2c5290"], cloth_c: [null, "#dcd2a8"], cloth_d: [null, "#3a7a52"],
  car_white: [null, "#d8d8d4"], car_silver: [null, "#9a9c9e"], car_grey: [null, "#4a4c4e"], car_black: [null, "#0c0c0c"], car_red: [null, "#6e0d10"], car_blue: [null, "#142446"],
  car_glass: [null, "#08090b"], tyre: [null, "#0a0a0a"], tail: [null, "#7a0a08"], head: [null, "#dcdcd6"],
};
const METAL: Record<string, [string, number, number]> = {
  alu: ["#2a2826", 0.6, 0.4], bronze: ["#9a7a55", 0.9, 0.26], steel: ["#a6a8aa", 0.8, 0.38], door: ["#8a8c8e", 0.8, 0.28],
};
/* by day the lamps are off: their glass reads pale; only the lift cars and the light line keep a soft glow */
const GLOW: Record<string, [number, number, number, number]> = {
  glow: [1.0, 0.82, 0.62, 0.9], strip: [1.0, 0.9, 0.75, 0.75], lamp: [0.86, 0.84, 0.8, 0.55], cool: [0.86, 0.88, 0.9, 0.5],
};

export function createTowerStage(host: HTMLElement, o: Options): TowerStage {
  const wide = () => host.clientWidth / Math.max(1, host.clientHeight);
  const renderer = new THREE.WebGLRenderer({ antialias: !o.roomy, powerPreference: "high-performance" });
  const phone = matchMedia("(pointer: coarse)").matches;
  /* ?still leaves out the stops' marks (floor numbers, plot outline, pointer line), for clean reference pictures */
  const clean = new URLSearchParams(location.search).has("still");
  renderer.setPixelRatio(Math.min(devicePixelRatio, o.roomy ? 1.75 : phone ? 1.25 : 1.4));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const haze = new THREE.Color("#d6dee6");
  scene.fog = new THREE.Fog(haze, 150, 1400);

  const sunDir = new THREE.Vector3(-0.55, 0.48, 0.68).normalize(); // the same sun model/towerbake.py lit the walls with
  const skyUniforms = {
    zenith: { value: new THREE.Color("#3f80d8") },
    mid: { value: new THREE.Color("#93bdea") },
    horizon: { value: new THREE.Color("#e8eef3") },
    ground: { value: new THREE.Color("#7a7062") },
    sunDir: { value: sunDir },
    time: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(3000, 48, 24),
    new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyUniforms }),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  /* what bronze, steel and glass reflect: the morning sky */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, uniforms: skyUniforms })));
  const env = pmrem.fromScene(envScene, 0.02).texture;

  /* trees, the town and the lift cars are lit here; the rest carries its light in pictures */
  scene.add(new THREE.HemisphereLight("#b8cdec", "#6b5d4c", 1.3));
  const sun = new THREE.DirectionalLight("#fff0dc", 2.6);
  sun.position.copy(sunDir).multiplyScalar(200);
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.8, 5000);
  let composer: EffectComposer | undefined;
  let grain: ShaderPass | undefined;
  let bokeh: BokehPass | undefined;
  if (o.roomy) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    if (TRY_BOKEH) {
      bokeh = new BokehPass(scene, camera, { focus: 150, aperture: 0.000012, maxblur: 0.004 });
      composer.addPass(bokeh);
    }
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.5, 0.97));
    composer.addPass(new OutputPass());
    grain = new ShaderPass(GRAIN);
    composer.addPass(grain);
  }

  const capsules: THREE.Object3D[] = [];
  const timed: { value: number }[] = [skyUniforms.time];
  const owned: { dispose(): void }[] = [];
  let ready = false;
  let alive = true;
  let raf = 0;
  let onScreen = true;

  /* the visitor's own hand: pause, drag to look round, double-click to go closer */
  let paused = false;
  const onPause = (e: Event) => {
    paused = (e as CustomEvent<boolean>).detail;
  };
  o.section.addEventListener("tour:pause", onPause);
  let look = 0, lookWant = 0, lift = 0, liftWant = 0, zoom = 1, zoomWant = 1, held = false, let_go = 0, px = 0, py = 0;
  const cv = renderer.domElement;
  cv.style.touchAction = "pan-y";
  cv.style.cursor = "grab";
  const down = (e: PointerEvent) => {
    held = true;
    px = e.clientX;
    py = e.clientY;
    cv.style.cursor = "grabbing";
    cv.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!held) return;
    lookWant = THREE.MathUtils.clamp(lookWant - ((e.clientX - px) / host.clientWidth) * 2.4, -1.4, 1.4);
    if (e.pointerType === "mouse") liftWant = THREE.MathUtils.clamp(liftWant + ((e.clientY - py) / host.clientHeight) * 60, -8, 40);
    px = e.clientX;
    py = e.clientY;
    o.section.setAttribute("data-dragged", "");
  };
  const up = () => {
    held = false;
    let_go = performance.now();
    cv.style.cursor = "grab";
  };
  const dbl = () => {
    zoomWant = zoomWant < 1 ? 1 : 0.55;
  };
  cv.addEventListener("pointerdown", down);
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener("dblclick", dbl);
  let scrolled = 0, lastP = -1;

  /* what each stop points at: the floor numbers, the glowing lift cars, the outline of the plot */
  const marks = new THREE.Group();
  scene.add(marks);
  const tag = (text: string) => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const g = c.getContext("2d")!;
    g.font = "600 34px system-ui, sans-serif";
    g.textAlign = "right";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(20,18,16,.55)";
    g.fillRect(44, 12, 80, 40);
    g.fillStyle = "#fff";
    g.fillText(text, 116, 33);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true, opacity: 0, fog: false });
    owned.push(tx, m);
    const sp = new THREE.Sprite(m);
    sp.scale.set(5.2, 2.6, 1);
    sp.renderOrder = 5;
    return sp;
  };
  const floorTags: THREE.Sprite[] = [];
  for (let f = 0; f <= 14; f++) {
    const sp = tag(f ? String(f) : "G");
    sp.position.set(18.5, f ? 5 + (f - 1) * 3.15 + 1.6 : 2.2, 10);
    marks.add(sp);
    floorTags.push(sp);
  }
  const lineMat = new THREE.LineBasicMaterial({ color: "#d9b36c", transparent: true, opacity: 0, depthTest: false, fog: false });
  owned.push(lineMat);
  /* the plot's edge: a gold band just above the boundary wall */
  const P = 39.6;
  const bandMat = new THREE.MeshBasicMaterial({ color: "#e0b866", transparent: true, opacity: 0, fog: false, side: THREE.DoubleSide, depthWrite: false });
  owned.push(bandMat);
  for (const [x, z, w, d] of [[0, -P, 2 * P + 1.8, 1.8], [0, P, 2 * P + 1.8, 1.8], [-P, 0, 1.8, 2 * P], [P, 0, 1.8, 2 * P]]) {
    const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    owned.push(g);
    const band = new THREE.Mesh(g, bandMat);
    band.position.set(x, 2.3, z);
    band.renderOrder = 5;
    marks.add(band);
  }
  const liftGlow: THREE.PointLight[] = [];
  let stepAt = 0;

  /* a thin line from the panel on screen to the part of the tower it talks about (wide screens) */
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("style", "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible");
  const lead = document.createElementNS(NS, "path");
  lead.setAttribute("fill", "none");
  lead.setAttribute("stroke", "#d9b36c");
  lead.setAttribute("stroke-width", "1");
  lead.style.transition = "opacity .5s ease";
  const tip = document.createElementNS(NS, "circle");
  tip.setAttribute("r", "4");
  tip.setAttribute("fill", "#d9b36c");
  tip.style.transition = "opacity .5s ease";
  svg.append(lead, tip);
  host.appendChild(svg);
  const aim = new THREE.Vector3();
  const pointAt = (st: number) => {
    if (st === 2) return aim.set(16.5, 5 + 8 * 3.15, 9);
    if (st === 4) return aim.set(0, 3 + (capsules[0]?.position.y ?? 0), 9.4);
    if (st === 5) return aim.set(P, 2.3, 0);
    return null;
  };

  /* a few birds now and then, crossing the sky far off */
  const birdMat = new THREE.LineBasicMaterial({ color: "#3a3c40", transparent: true, opacity: 0.7 });
  owned.push(birdMat);
  const birdGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.9, 0.25, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.9, 0.25, 0)]);
  owned.push(birdGeo);
  const birds = Array.from({ length: 5 }, (_, i) => {
    const b = new THREE.Line(birdGeo, birdMat);
    b.userData = { o: i * 1.7, y: 70 + i * 4, z: -60 + i * 9 };
    scene.add(b);
    return b;
  });

  /* a soft glare when the camera turns towards the sun */
  const glareTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,246,228,1)");
    r.addColorStop(0.25, "rgba(255,236,205,.35)");
    r.addColorStop(1, "rgba(255,236,205,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const glareMat = new THREE.SpriteMaterial({ map: glareTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false });
  owned.push(glareTex, glareMat);
  const glare = new THREE.Sprite(glareMat);
  glare.scale.setScalar(900);
  glare.position.copy(sunDir).multiplyScalar(2500);
  glare.renderOrder = 1;
  scene.add(glare);
  const view = new THREE.Vector3();

  /* the camera stays level; a vertical lens shift puts the point it looks at where it belongs in the frame */
  let shiftX = 0;
  const frameCam = (pitch: number, height: number) => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const tilt = THREE.MathUtils.clamp((height - 50) / 45, 0.12, 1); // views near the ground keep 12% of the tilt; the high view keeps all of it
    camera.rotation.x = pitch * tilt;
    const rest = pitch - camera.rotation.x;
    const shiftY = (Math.tan(-rest) / Math.tan(THREE.MathUtils.degToRad(FOV / 2))) * (h / 2);
    camera.setViewOffset(w, h, shiftX, shiftY, w, h);
  };

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    /* on a wide screen the tower stands right of centre, leaving the left for the words */
    shiftX = w / h > 1.1 ? -w * 0.17 : 0;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  /* how far through the section the visitor is */
  const progress = () => {
    const r = o.section.getBoundingClientRect();
    const run = r.height - innerHeight;
    return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
  };
  let step = -1;
  const mark = (p: number) => {
    o.section.style.setProperty("--p", p.toFixed(4));
    let s = 0;
    while (s < STEPS.length - 1 && p >= STEPS[s + 1]) s++;
    if (s !== step) {
      step = s;
      o.section.dataset.step = String(s);
    }
  };

  const cur = camAt(progress());
  let last = performance.now();
  let t = 0, drawn = 0, liftT = 0;

  const frame = (now: number) => {
    raf = 0;
    if (!alive) return;
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
    /* phones draw at most thirty frames a second, to spare the battery */
    if (phone && ready && now - drawn < 32) return;
    drawn = now;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const still = o.reduceMotion || paused;
    if (!still) t += dt;
    for (const u of timed) u.value = t;
    if (grain) grain.uniforms.time.value = now / 1000;
    const p = progress();
    mark(p);
    if (p !== lastP) {
      if (lastP >= 0) scrolled = now;
      lastP = p;
      zoomWant = 1; // scrolling on goes back to the full view
    }
    if (step !== stepAt) {
      stepAt = step;
      liftT = now;
    }
    const want = camAt(p);
    const k = o.reduceMotion ? 1 : 1 - Math.exp(-dt * 2.4);
    for (let i = 0; i < 4; i++) cur[i] += (want[i] - cur[i]) * k;
    /* a drag turns the view; let go and it drifts back after a few seconds */
    if (!held && now - let_go > 4000) {
      lookWant *= 1 - Math.min(1, dt * 1.2);
      liftWant *= 1 - Math.min(1, dt * 1.2);
    }
    const kh = 1 - Math.exp(-dt * 6);
    look += (lookWant - look) * kh;
    lift += (liftWant - lift) * kh;
    zoom += (zoomWant - zoom) * (1 - Math.exp(-dt * 3));
    /* the camera keeps a little breath of movement when the page is still, and holds steady while it scrolls */
    const calm = Math.min(1, Math.max(0, (now - scrolled - 600) / 1200));
    const sway = still ? 0 : Math.sin(t * 0.12) * 0.025 * calm;
    const fit = wide() < 0.6 ? 1.5 : wide() < 0.8 ? 1.32 : wide() < 1.2 ? 1.15 : 1;
    const [ang, dist, hgt, ty0] = cur;
    const ty = ty0 + (zoom < 1 ? (1 - zoom) * 18 : 0);
    const a = ang + sway + look, d = dist * fit * zoom, y = Math.max(1.7, hgt + lift);
    const bob = still ? 0 : (Math.sin(t * 0.7) * 0.18 + Math.sin(t * 1.9) * 0.05) * calm;
    camera.position.set(Math.sin(a) * d, y + bob, Math.cos(a) * d);
    if (bokeh) (bokeh.uniforms as Record<string, { value: number }>).focus.value = Math.hypot(d, ty - y);
    camera.rotation.set(0, a, 0, "YXZ");
    frameCam(Math.atan2(ty - y, d), y);
    camera.updateMatrixWorld();

    /* the lift cars: up, wait, down, wait; the two out of step; quicker while their panel shows */
    capsules.forEach((c, i) => {
      if (o.reduceMotion) return;
      const ph = ((t / (step === 4 ? 14 : 26) + i * 0.5) % 1) * 2;
      const leg = ph < 1 ? ph : 2 - ph;
      const e = smooth(Math.min(1, Math.max(0, (leg - 0.08) / 0.84)));
      c.position.y = 0.45 + e * (TOP + 0.8);
    });

    /* the marks of each stop fade in with their panel */
    const fade = (cur: number, on: boolean) => cur + ((on ? 1 : 0) - cur) * (1 - Math.exp(-dt * 4));
    const since = (now - liftT) / 1000;
    floorTags.forEach((sp, i) => {
      const m = sp.material;
      m.opacity = fade(m.opacity, step === 2 && (o.reduceMotion || since * 7 > i));
    });
    lineMat.opacity = fade(lineMat.opacity, step === 5);
    bandMat.opacity = lineMat.opacity * 0.9;
    liftGlow.forEach((l) => (l.intensity = fade(l.intensity / 40, step === 4) * 40));
    marks.visible = !clean && (lineMat.opacity > 0.01 || floorTags[0].material.opacity > 0.01 || step === 2);

    const st = pointAt(step);
    const panel = o.section.querySelector<HTMLElement>(`[data-i="${step}"] h2`);
    let showLead = false;
    if (st && panel && wide() > 1.1 && !o.reduceMotion && !clean) {
      const v = st.clone().project(camera);
      if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) {
        const r = panel.getBoundingClientRect(), hr = host.getBoundingClientRect();
        const x0 = Math.min(r.right, r.left + panel.scrollWidth) - hr.left + 24, y0 = r.top - hr.top + r.height / 2;
        const x1 = ((v.x + 1) / 2) * hr.width, y1 = ((1 - v.y) / 2) * hr.height;
        if (x1 > x0 + 60) {
          const xm = x1 - Math.min(80, (x1 - x0) / 3);
          lead.setAttribute("d", `M${x0},${y0} H${xm} L${x1},${y1}`);
          tip.setAttribute("cx", String(x1));
          tip.setAttribute("cy", String(y1));
          showLead = true;
        }
      }
    }
    lead.style.opacity = tip.style.opacity = showLead ? "0.9" : "0";

    birds.forEach((b) => {
      const u = b.userData as { o: number; y: number; z: number };
      const q = ((t * 0.018 + u.o * 0.13) % 1) * 2 - 1;
      b.position.set(q * 420, u.y + Math.sin(t * 0.6 + u.o) * 2, u.z - 160);
      b.scale.setScalar(1 + 0.18 * Math.sin(t * 7 + u.o * 3));
      b.scale.y = 0.6 + 0.4 * Math.abs(Math.sin(t * 6 + u.o));
      b.visible = !o.reduceMotion;
    });
    camera.getWorldDirection(view);
    glareMat.opacity = Math.pow(Math.max(0, view.dot(sunDir)), 6) * 0.55;

    if (composer) composer.render();
    else renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      o.onReady();
    }
  };
  const wake = () => {
    if (!raf && alive && ready && onScreen && !document.hidden) {
      drawn = 0;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  const io = new IntersectionObserver((e) => {
    onScreen = e[e.length - 1].isIntersecting;
    wake();
  });
  io.observe(o.section);
  document.addEventListener("visibilitychange", wake);

  /* ---------- loading: the model, its pictures and the light's strength ---------- */
  const manager = new THREE.LoadingManager();
  let picShare = 0, glbShare = 0;
  const shown = () => o.section.style.setProperty("--load", (picShare * 0.4 + glbShare * 0.6).toFixed(3));
  manager.onProgress = (_u, n, total) => {
    picShare = n / Math.max(1, total);
    shown();
  };
  const loader = new THREE.TextureLoader(manager);
  const pics: Record<string, THREE.Texture> = {};
  const pic = (name: string, srgb = true, repeat = true) => {
    if (pics[name]) return pics[name];
    const tx = loader.load(`/tower/${name}.webp`);
    tx.flipY = false;
    tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    owned.push(tx);
    return (pics[name] = tx);
  };
  const light: Record<string, THREE.Texture> = {};
  for (const n of BAKED) {
    const tx = pic("light_" + n + (o.roomy || n === "cars" ? "" : "_2k"), true, false);
    tx.channel = 1;
    tx.anisotropy = 1;
    light[n] = tx;
  }
  /* every picture starts loading at once, so the tower appears whole */
  for (const n of ["plaster", "stone", "roof", "paver", "asphalt", "lawn", "scrub", "solar", "city"]) pic(n);
  pic("twigs", true, false);
  pic("frond", true, false);
  let scales: Record<string, number> = { tower: 1, site: 1, cars: 1 };
  let gltf: THREE.Group | undefined;
  let failed = false;
  const fail = () => {
    if (!failed && alive) {
      failed = true;
      o.onFail();
    }
  };
  manager.onError = fail;

  const mats = new Map<string, THREE.Material>();
  const made = (key: string, f: () => THREE.Material) => {
    let m = mats.get(key);
    if (!m) {
      m = f();
      mats.set(key, m);
      owned.push(m);
    }
    return m;
  };

  /* a tree's leaves: the leaf picture, shaded deeper inside the crown, some flowering, swaying in the wind */
  const leafy = (map: THREE.Texture, tint: string) => {
    const m = new THREE.MeshLambertMaterial({ map, color: tint, alphaTest: 0.45, side: THREE.DoubleSide, alphaToCoverage: !!composer });
    const time = { value: 0 };
    timed.push(time);
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 color;\nuniform float uTime;\nvarying vec2 vLeaf;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vLeaf = color.rg;
          float sw = color.b * color.b;
          transformed.x += sin(uTime * 1.3 + position.x * 0.31 + position.z * 0.17) * 0.09 * sw;
          transformed.z += cos(uTime * 1.05 + position.z * 0.27 + position.x * 0.11) * 0.07 * sw;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vLeaf;")
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.2, 0.06) * lum * 3.2, step(0.5, vLeaf.y)) * (0.35 + 0.65 * vLeaf.x);`,
        );
    };
    return m;
  };

  const paneMat = () =>
    new THREE.ShaderMaterial({
      vertexShader: PANE_VERT,
      fragmentShader: PANE_FRAG,
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]),
    });

  const lookFor = (obj: string, name: string): THREE.Material => {
    if (name === "pane") {
      return made("pane", () => {
        const m = paneMat();
        Object.assign(m.uniforms, skyUniforms, { time: skyUniforms.time });
        return m;
      });
    }
    if (GLOW[name]) {
      const [r, g, b, k] = GLOW[name];
      return made("glow:" + name, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b).multiplyScalar(k), fog: true }));
    }
    if (name === "rail_glass" || name === "cap_glass") {
      return made(name, () => new THREE.MeshStandardMaterial({ color: "#b8d2ce", metalness: 0.2, roughness: 0.05, envMap: env, envMapIntensity: 1.8, transparent: true, opacity: name === "cap_glass" ? 0.32 : 0.3, depthWrite: false }));
    }
    const lm = BAKED.has(obj) ? light[obj] : null;
    if (METAL[name]) {
      const [c, metal, rough] = METAL[name];
      return made(obj + ":" + name, () => new THREE.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, envMap: env, envMapIntensity: 1.5, lightMap: lm, lightMapIntensity: lm ? scales[obj] * Math.PI : 1 }));
    }
    if (obj === "trees") {
      if (name === "leaf") return made("leaf", () => leafy(pic("twigs", true, false), "#8fc07a"));
      if (name === "frond") return made("frond", () => leafy(pic("frond", true, false), "#9cc684"));
      if (name === "flower") return made("flower", () => new THREE.MeshLambertMaterial({ color: "#c8401c" }));
      return made("bark:" + name, () => new THREE.MeshLambertMaterial({ color: name === "palmbark" ? "#6a5a48" : "#3e3026" }));
    }
    if (obj === "context") {
      if (name === "city") return made("city", () => new THREE.MeshLambertMaterial({ map: pic("city"), color: "#bdb4aa", emissive: "#000000" }));
      if (name === "hill") return made("hill", () => new THREE.MeshBasicMaterial({ color: "#8e9cad", fog: false }));
      if (name === "farland") return made("farland", () => new THREE.MeshLambertMaterial({ map: pic("scrub"), color: new THREE.Color("#f0dfbc").multiplyScalar(2.4) }));
      if (name === "leaf") return made("cleaf", () => new THREE.MeshLambertMaterial({ color: "#233019", flatShading: true }));
      if (name === "bark") return made("cbark", () => new THREE.MeshLambertMaterial({ color: "#3e3026" }));
      return made("c:" + name, () => new THREE.MeshLambertMaterial({ color: "#6c665e" }));
    }
    const [p, c] = SURFACE[name] ?? [null, "#8a8580"];
    if (!lm) return made("lit:" + name, () => new THREE.MeshLambertMaterial({ map: p ? pic(p) : null, color: c }));
    /* the open land round the plot: dry, sunlit tan rather than the picture's dark olive */
    const tint = name === "scrub" ? new THREE.Color("#f2e2c0").multiplyScalar(2.3) : c;
    return made(obj + ":" + name, () => aged(new THREE.MeshBasicMaterial({ map: p ? pic(p) : null, color: tint, lightMap: lm, lightMapIntensity: scales[obj] * Math.PI }), WEATHER[name] ?? 0));
  };

  /* age on the surfaces: rain streaks, floor-to-floor tone changes and grime at the foot of walls; patchy grass and
     worn paving on the ground; and the sky's blue in the baked shade warmed a little */
  const WEATHER: Record<string, number> = { plaster: 1, band: 1, soffit: 1, inner: 1, tank: 1, stone: 1, kerb: 1, paint: 1, lawn: 2, scrub: 2, paver: 3, asphalt: 3 };
  function aged(m: THREE.MeshBasicMaterial, kind: number) {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vW;
          float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }
          vec3 warmLM(vec3 c){ float l = dot(c, vec3(0.3, 0.59, 0.11)); return mix(c, l * vec3(1.04, 1.0, 0.93), 0.4); }`,
        )
        .replace("lightMapTexel.rgb * lightMapIntensity", "warmLM(lightMapTexel.rgb) * lightMapIntensity")
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float side = vW.x + vW.z;
          if (${kind} == 1) {
            float fl = floor((vW.y - 5.0) / 3.15);
            float tone = 0.95 + 0.05 * wh(vec2(fl, floor(side / 7.0)));
            float streak = smoothstep(0.58, 0.92, wn(vec2(side * 2.4, vW.y * 0.07))) * 0.13 * smoothstep(0.3, 0.7, wn(vec2(side * 0.3, vW.y * 0.2)));
            float foot = (1.0 - smoothstep(0.0, 2.2, vW.y)) * 0.2;
            float blot = (wn(vec2(side, vW.y) * 0.15) - 0.5) * 0.1 + (wn(vec2(side, vW.y) * 1.3) - 0.5) * 0.05;
            diffuseColor.rgb *= tone * (1.0 - streak - foot + blot);
          } else if (${kind} == 2) {
            float dry = smoothstep(0.45, 0.8, wn(vW.xz * 0.06) * 0.7 + wn(vW.xz * 0.4) * 0.3);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.25, 0.75), dry * 0.7) * (0.9 + 0.2 * wn(vW.xz * 0.9));
          } else if (${kind} == 3) {
            diffuseColor.rgb *= 0.86 + 0.2 * wn(vW.xz * 0.12) + 0.08 * wn(vW.xz * 1.7) - 0.1 * smoothstep(0.75, 0.95, wn(vW.xz * 0.5));
          }`,
        );
    };
    m.customProgramCacheKey = () => "aged" + kind;
    return m;
  }

  const owner = (n: THREE.Object3D) => {
    for (let a: THREE.Object3D | null = n; a; a = a.parent) if (OBJECTS.has(a.name)) return a.name;
    return "";
  };

  const finish = () => {
    if (!alive || failed || !gltf) return;
    gltf.traverse((n) => {
      const m = n as THREE.Mesh;
      if (!m.isMesh) return;
      const obj = owner(m);
      /* the model file carries a plain white colour set first; the leaves' and panes' own numbers are the second */
      const own = m.geometry.getAttribute("color_1");
      if (own) {
        m.geometry.setAttribute("color", own);
        m.geometry.deleteAttribute("color_1");
      }
      const name = (m.material as THREE.Material).name;
      /* only the one tower: the town's buildings are left out (asked for 31 Dec 2026) */
      if (obj === "context" && (name === "city" || name === "cityroof")) {
        m.visible = false;
        return;
      }
      (m.material as THREE.Material).dispose();
      m.material = lookFor(obj, name);
      if (name === "rail_glass" || name === "cap_glass") m.renderOrder = 2;
    });
    for (const id of ["capsule_a", "capsule_b"]) {
      const c = gltf.getObjectByName(id);
      if (c) {
        capsules.push(c);
        const l = new THREE.PointLight("#ffd9a0", 0, 9, 1.6);
        l.position.set(0, 1.5, 0);
        c.add(l);
        liftGlow.push(l);
      }
    }
    scene.add(gltf);
    raf = requestAnimationFrame(frame);
  };

  let pending = 3;
  const done = () => --pending === 0 && finish();
  manager.onLoad = done;
  fetch("/tower/light.json")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((j) => {
      scales = j;
      done();
    })
    .catch(fail);
  const draco = new DRACOLoader().setDecoderPath("/draco/");
  new GLTFLoader().setDRACOLoader(draco).load(
    "/tower/tower.glb",
    (g) => {
      glbShare = 1;
      shown();
      gltf = g.scene;
      done();
    },
    (e) => {
      if (e.total) {
        glbShare = e.loaded / e.total;
        shown();
      }
    },
    fail,
  );

  return {
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      o.section.removeEventListener("tour:pause", onPause);
      svg.remove();
      scene.traverse((n) => {
        const m = n as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      sky.material.dispose();
      owned.forEach((x) => x.dispose());
      env.dispose();
      pmrem.dispose();
      draco.dispose();
      composer?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
