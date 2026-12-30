import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

/*
  The tower on the first screen (31 Dec 2026): the G+14 tower modelled by model/tower.py, at dusk with its rooms lit.
  As the visitor scrolls through the section the camera goes once round it, from every side, and stops at the
  points the side panels talk about (the floors, the elevation, the capsule lifts, the land). The two glass lift
  cars ride up and down the front. Light is worked out here in the browser (no bake): a low warm sun, a dusk sky,
  a soft room reflection for the glass, and a light glow on the lit windows where the device can afford it.
*/

export type TowerStage = { dispose(): void };

type Options = {
  section: HTMLElement;
  reduceMotion: boolean;
  roomy: boolean;
  onReady(): void;
  onFail(): void;
};

/* where the camera is at each point of the scroll: [scroll 0..1, angle round (0 = the front), distance, height, looking at height] */
const KEYS: [number, number, number, number, number][] = [
  [0.0, -0.62, 104, 15, 25],
  [0.22, -0.22, 108, 30, 29],
  [0.41, 0.78, 66, 54, 36],
  [0.59, 2.3, 84, 26, 28],
  [0.7, 4.1, 86, 30, 28],
  [0.8, 5.95, 74, 16, 24],
  [1.0, 6.95, 140, 104, 6],
];
/* where each side panel starts, as a share of the scroll (the first stretch is the tagline) */
export const STEPS = [0, 0.14, 0.32, 0.5, 0.68, 0.86];
const TOP = 49; // the roof, as model/tower.py builds it

const smooth = (t: number) => t * t * (3 - 2 * t);

function camAt(p: number) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))));
  return [1, 2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * t);
}

const SKY_VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAG = `
  varying vec3 vDir;
  uniform vec3 zenith, mid, horizon, ground, sunDir;
  void main(){
    float h = vDir.y;
    vec3 c = h > 0.0 ? mix(horizon, mid, smoothstep(0.0, 0.18, h)) : mix(horizon, ground, smoothstep(0.0, 0.06, -h));
    c = h > 0.18 ? mix(mid, zenith, smoothstep(0.18, 0.7, h)) : c;
    float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
    c += vec3(1.0, 0.62, 0.36) * pow(s, 8.0) * 0.35 * (1.0 - smoothstep(0.0, 0.4, h));
    gl_FragColor = vec4(c, 1.0);
  }`;

export function createTowerStage(host: HTMLElement, o: Options): TowerStage {
  const wide = () => host.clientWidth / Math.max(1, host.clientHeight);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, o.roomy ? 1.75 : 1.4));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const fogColor = new THREE.Color("#5e4f4c");
  scene.fog = new THREE.Fog(fogColor, 160, 560);

  const sunDir = new THREE.Vector3(-0.75, 0.32, 0.55).normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 16),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        zenith: { value: new THREE.Color("#121724") },
        mid: { value: new THREE.Color("#3a3646") },
        horizon: { value: new THREE.Color("#b4866a") },
        ground: { value: new THREE.Color("#2b2420") },
        sunDir: { value: sunDir },
      },
    }),
  );
  scene.add(sky);

  /* what the glass and bronze reflect: the same dusk sky, plus a soft studio room for a little shine */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  room.add(sky.clone());
  const env = pmrem.fromScene(room, 0.03).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.5;

  const ground = new THREE.Mesh(new THREE.CircleGeometry(700, 48), new THREE.MeshStandardMaterial({ color: "#232319", roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);

  scene.add(new THREE.HemisphereLight("#97a3c4", "#3a2e24", 0.7));
  const sun = new THREE.DirectionalLight("#ffc488", 2.1);
  sun.position.copy(sunDir).multiplyScalar(120);
  sun.castShadow = true;
  const size = o.roomy ? 2048 : 1024;
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 300 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(sun);
  const fill = new THREE.DirectionalLight("#8193c0", 0.45);
  fill.position.set(70, 50, -60);
  scene.add(fill);

  const glow = (r: number, g: number, b: number, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b).multiplyScalar(k) });
  const looks: Record<string, THREE.Material> = {
    stone: new THREE.MeshStandardMaterial({ color: "#d9d1c4", roughness: 0.72 }),
    stone_warm: new THREE.MeshStandardMaterial({ color: "#6e6056", roughness: 0.7 }),
    underside: new THREE.MeshStandardMaterial({ color: "#4a423b", roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: "#3a4654", metalness: 0.7, roughness: 0.12, envMapIntensity: 2.6 }),
    lit: glow(1.0, 0.56, 0.26, 0.95),
    rail_glass: new THREE.MeshStandardMaterial({ color: "#d3e2e6", metalness: 0.3, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }),
    bronze: new THREE.MeshStandardMaterial({ color: "#b89463", metalness: 1, roughness: 0.32, envMapIntensity: 1.6 }),
    strip: glow(1.0, 0.8, 0.55, 1.8),
    lamp: glow(1.0, 0.78, 0.5, 1.6),
    lawn: new THREE.MeshStandardMaterial({ color: "#2e3b1e", roughness: 1 }),
    paving: new THREE.MeshStandardMaterial({ color: "#8f877b", roughness: 0.9 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#26361b", roughness: 0.9, flatShading: true }),
    leaf_b: new THREE.MeshStandardMaterial({ color: "#36461e", roughness: 0.9, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: "#3a2c22", roughness: 0.9 }),
    hedge: new THREE.MeshStandardMaterial({ color: "#22301a", roughness: 0.9 }),
  };

  const camera = new THREE.PerspectiveCamera(32, 1, 1, 2000);
  let composer: EffectComposer | undefined;
  if (o.roomy) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.5, 0.95));
    composer.addPass(new OutputPass());
  }

  const capsules: THREE.Object3D[] = [];
  let ready = false;
  let alive = true;
  let raf = 0;
  let onScreen = true;

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    /* on a wide screen the tower stands right of centre, leaving the left for the words */
    if (w / h > 1.1) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.clearViewOffset();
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
  const target = new THREE.Vector3();
  let last = performance.now();
  const start = last;

  const frame = (now: number) => {
    raf = 0;
    if (!alive) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;
    const p = progress();
    mark(p);
    const want = camAt(p);
    const k = o.reduceMotion ? 1 : 1 - Math.exp(-dt * 3.2);
    for (let i = 0; i < 4; i++) cur[i] += (want[i] - cur[i]) * k;
    /* the camera keeps a little breath of movement even when the page is still */
    const sway = o.reduceMotion ? 0 : Math.sin(t * 0.12) * 0.025;
    const fit = wide() < 0.8 ? 1.55 : wide() < 1.2 ? 1.22 : 1;
    const [ang, dist, hgt, ty] = cur;
    camera.position.set(Math.sin(ang + sway) * dist * fit, hgt * (fit > 1 ? 1.08 : 1), Math.cos(ang + sway) * dist * fit);
    target.set(0, ty, 0);
    camera.lookAt(target);

    /* the lift cars: up, wait, down, wait; the two out of step */
    capsules.forEach((c, i) => {
      if (o.reduceMotion) return;
      const ph = ((t / 26 + i * 0.5) % 1) * 2;
      const leg = ph < 1 ? ph : 2 - ph;
      const e = smooth(Math.min(1, Math.max(0, (leg - 0.08) / 0.84)));
      c.position.y = 0.45 + e * (TOP + 1.2);
    });

    if (composer) composer.render();
    else renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      o.onReady();
    }
    if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (!raf && alive && ready && onScreen && !document.hidden) {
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

  const draco = new DRACOLoader().setDecoderPath("/draco/");
  new GLTFLoader().setDRACOLoader(draco).load(
    "/tower/tower.glb",
    (gltf) => {
      if (!alive) return;
      gltf.scene.traverse((n) => {
        const m = n as THREE.Mesh;
        if (!m.isMesh) return;
        const name = (m.material as THREE.Material).name;
        const look = looks[name];
        if (look) m.material = look;
        const solid = !["lit", "strip", "lamp", "rail_glass", "lawn", "paving"].includes(name);
        m.castShadow = solid;
        m.receiveShadow = name !== "lit" && name !== "strip" && name !== "lamp";
      });
      for (const id of ["capsule_a", "capsule_b"]) {
        const c = gltf.scene.getObjectByName(id);
        if (c) capsules.push(c);
      }
      scene.add(gltf.scene);
      raf = requestAnimationFrame(frame);
    },
    undefined,
    () => alive && o.onFail(),
  );

  return {
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      scene.traverse((n) => {
        const m = n as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      Object.values(looks).forEach((m) => m.dispose());
      env.dispose();
      pmrem.dispose();
      draco.dispose();
      composer?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
