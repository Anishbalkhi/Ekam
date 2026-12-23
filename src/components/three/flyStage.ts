import * as THREE from "three";
import { setFilmCurve } from "./houseLook";
import { FOG, buildHouse, type House } from "./houseScene";

/*
  Section 3: the flight over the house.

  The same house as section 1, drawn again in a canvas of its own. The section
  starts looking straight down on the roof through drifting mist. Scrolling
  tips the camera forward until the house is seen from high up at the front,
  while white lines draw themselves along its edges; then the lines fade and
  the camera comes down and goes round the outside, resting at each side in
  turn: the front, the tall block's end, the back and the glass end (see VIEWS).

  The section is told where the flight has got to: --p (0 to 1) and data-view
  (the view whose words should show, empty between views).
*/

export type FlyStageOptions = {
  /** The tall section. How far it has been scrolled sets where the camera is. */
  section: HTMLElement;
  reduceMotion: boolean;
  onReady: () => void;
  onFail: () => void;
};

export type FlyStage = { dispose: () => void };

/* where the camera is, as a place on a circle round the house that it always looks at:
   angle round the house in degrees (0 = in front, 90 = the right-hand end, 180 = behind),
   distance out, height, lens angle, and the height it looks at */
type Orbit = [angle: number, out: number, up: number, lens: number, aim: number];
type Key = { t: number; v: Orbit };

/** The views the camera rests at, as shares of the section's scroll. */
export const VIEWS = [
  { id: "above", at: 0 },
  { id: "front", at: 0.4 },
  { id: "side", at: 0.6 },
  { id: "back", at: 0.8 },
  { id: "garden", at: 1 },
] as const;

const CENTRE = new THREE.Vector3(-0.25, 0, 0.65); // the middle of the house, on the ground
const rad = THREE.MathUtils.degToRad;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* a smooth curve through the keys that comes to rest at every key */
function sample(keys: Key[], t: number, out: Orbit) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const u = clamp01((t - a.t) / (b.t - a.t));
  const e = u * u * (3 - 2 * u);
  for (let c = 0; c < 5; c++) out[c] = a.v[c] + (b.v[c] - a.v[c]) * e;
}

export function createFlyStage(host: HTMLElement, opts: FlyStageOptions): FlyStage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  let sharpness = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(sharpness);
  renderer.setClearColor(FOG, 1);
  setFilmCurve(renderer);
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 3200);
  camera.rotation.order = "YXZ";
  const wideFont = getComputedStyle(host).getPropertyValue("--font-wide").trim() || "sans-serif";

  let house: House | null = null;
  let gone = false;
  let unsettled = true;
  let ready = false;
  let onScreen = false;
  let raf = 0;
  let last = 0;
  let flown = 0;
  let shown = -1;
  let view = "";
  let drawn = "";
  let drawnAt = -1;
  let moving = 0;
  let spent = 0;
  let keys: Key[] = [];
  const orbit: Orbit = [0, 0, 0, 34, 0];
  const mouse = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };

  /* the path is fitted to the screen: a tall screen stands further off, so the house still fits across it */
  function layout() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tall = camera.aspect < 0.9;
    const lens = tall ? 44 : 32;
    /* nearly straight down: high enough that the house's 21 m length takes under half the screen's width (80% on a phone) */
    const tanH = Math.tan(rad(lens) / 2) * camera.aspect;
    const high = 21 / (tall ? 0.74 : 0.46) / (2 * tanH);
    /* the side views stand about 27 m off on a wide screen; a narrow one stands back until some 26 m of width fits across it */
    const far = Math.max(1, 26 / (2 * tanH) / 27);
    keys = [
      { t: VIEWS[0].at, v: [0, high * 0.16, high, lens, 0] }, // tipped a little forward, so the front walls just show
      { t: 0.24, v: [0, 30 * far, 24 * far, lens, 1.5] }, // high up in front, as the lines draw on
      { t: VIEWS[1].at, v: [0, 27 * far, 5.5, lens, 3] },
      { t: VIEWS[2].at, v: [62, 25 * far, 5, lens, 3] },
      { t: VIEWS[3].at, v: [205, 26 * far, 13, lens, 3] }, // from behind and a little to the right, over the trees
      { t: VIEWS[4].at, v: [292, 25 * far, 5, lens, 3] },
    ];
  }

  const eye = new THREE.Vector3();
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!onScreen || !house) return;
    const t = now / 1000;
    const dt = Math.min(0.25, last ? t - last : 0.016);
    last = t;

    const box = opts.section.getBoundingClientRect();
    const run = box.height - window.innerHeight;
    const target = run > 4 ? clamp01(-box.top / run) : 0;
    if (opts.reduceMotion) flown = target;
    else flown += (target - flown) * (1 - Math.exp(-dt * 6));
    if (Math.abs(target - flown) < 0.0003) flown = target;
    if (Math.abs(flown - shown) > 0.0004) {
      shown = flown;
      opts.section.style.setProperty("--p", flown.toFixed(4));
      const near = VIEWS.find((v) => Math.abs(v.at - flown) < (v.at === 0 ? 0.05 : 0.045));
      const now = near ? near.id : "";
      if (now !== view) opts.section.dataset.view = view = now;
    }
    if (!opts.reduceMotion) {
      lean.x += (mouse.x - lean.x) * 0.05;
      lean.y += (mouse.y - lean.y) * 0.05;
    }

    sample(keys, flown, orbit);
    const [angle, out, up, lens, aim] = orbit;
    eye.set(CENTRE.x + Math.sin(rad(angle)) * out, up, CENTRE.z + Math.cos(rad(angle)) * out);
    const level = Math.hypot(eye.x - CENTRE.x, eye.z - CENTRE.z);
    const pitch = Math.atan2(aim - up, level); // looks down at the house
    camera.position.copy(eye);
    camera.rotation.set(pitch - rad(lean.y * 0.6), rad(angle) - rad(lean.x * 1.2), 0);

    const lines = smooth(0.06, 0.24, flown) * (1 - smooth(0.3, 0.38, flown));
    const key = [eye.x, eye.y, eye.z, camera.rotation.x * 20, camera.rotation.y * 20, lens, lines, camera.aspect, house.changed()].map((n) => n.toFixed(3)).join();
    if (key === drawn && (opts.reduceMotion || t - drawnAt < 1 / 15)) return;
    if (key !== drawn && t - drawnAt < 0.2 && ready && !unsettled) {
      moving++;
      spent += t - drawnAt;
      if (moving === 30) {
        if (spent / moving > 0.027 && sharpness > 0.8) {
          sharpness = Math.max(0.8, sharpness * 0.8);
          renderer.setPixelRatio(sharpness);
        }
        moving = spent = 0;
      }
    } else moving = spent = 0;
    drawn = key;
    drawnAt = t;

    camera.fov = lens;
    camera.updateProjectionMatrix();
    house.outline(lines);
    house.tick(opts.reduceMotion ? 0 : t, 0, camera.position);
    renderer.render(scene, camera);

    if (!ready) {
      ready = true;
      host.appendChild(renderer.domElement);
      opts.onReady();
    } else if (unsettled) unsettled = house.settle();
  }

  function onPointerMove(ev: PointerEvent) {
    if (ev.pointerType !== "mouse") return;
    mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (ev.clientY / window.innerHeight) * 2 - 1;
  }

  const sizeWatcher = new ResizeObserver(() => {
    layout();
    drawn = "";
  });
  sizeWatcher.observe(host);
  const viewWatcher = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
  });
  viewWatcher.observe(host);
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  buildHouse(renderer, scene, { wideFont, stopped: () => gone, outline: true }).then(
    (built) => {
      if (gone) return built.dispose();
      house = built;
      /* seen from high up the whole meadow fills the screen, and smoothing every blade's edge costs a laptop
         a quarter of its frames; from this far off the plain cut-out edge looks the same */
      scene.traverse((o) => {
        const m = o as THREE.InstancedMesh;
        if (m.isInstancedMesh && (m.material as THREE.Material).alphaToCoverage) (m.material as THREE.Material).alphaToCoverage = false;
      });
      layout();
      raf = requestAnimationFrame(frame);
    },
    (why) => {
      if (gone) return;
      console.warn("The flight over the house could not be shown.", why);
      opts.onFail();
    },
  );

  return {
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      sizeWatcher.disconnect();
      viewWatcher.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      house?.dispose();
      opts.section.style.removeProperty("--p");
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) {
          if (seen.has(m)) continue;
          seen.add(m);
          (m as THREE.MeshStandardMaterial).map?.dispose();
          m.dispose();
        }
      });
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
