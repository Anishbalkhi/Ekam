import * as THREE from "three";
import { GATE, GATE_OUTER, PAGE, STARS_TOP, WORD_Z, buildGate } from "./gateScene";

/*
  Draws the gate and walks the camera through it.

  The canvas fills the screen and the ivory wall in the scene is the page
  itself, so the gate can be placed anywhere on screen: the lens is shifted
  sideways and down (like a view camera) until the gate stands where the layout
  wants it, standing on a strip of floor along the bottom edge, pillars dead upright.

  The camera always starts the same distance from the wall, so the view through
  the arch is the same on every screen; a tall screen gets a wider lens instead.

  Scrolling the hero's tall section moves the camera forward: through the
  doorway, past the open doors, to the head of the pool. The section is told
  how far the walk has got: --p (0 to 1), data-deep once the walk has started
  and data-inside once the visitor is through, so the page's words can follow.
*/

export type GateStageOptions = {
  /** The hero's tall section. How far it has been scrolled sets how far the camera has walked. */
  section: HTMLElement;
  /** True when the visitor asked for reduced motion: doors start open, nothing moves by itself. */
  reduceMotion: boolean;
  /** The first frame is on screen. */
  onReady: () => void;
};

export type GateStage = {
  /** Swing the doors open. */
  open: () => void;
  dispose: () => void;
};

const START_Z = 15; // camera distance from the wall before any scrolling
const WIDEN_INSIDE = 7; // degrees the lens opens up once through the gate
const END_Z = -5.2; // where the walk stops: just through the gate, at the head of the pool
const END_EYE = 2.4;
const END_HORIZON = 0.66; // how far down the screen the horizon sits once inside
const DOOR_SWING = THREE.MathUtils.degToRad(104);
const DOOR_SECONDS = 2.6;
const DOOR_DELAY = 0.45;
const STEP_BACK = 2.2; // the camera starts this much further off and glides in while the doors open

const rad = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function createGateStage(host: HTMLElement, opts: GateStageOptions): GateStage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(PAGE, 1);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.4, 4200);
  /* the word EKAM in the sky is drawn in the logo's lettering, which the page loads as --font-brand */
  const brandFont = getComputedStyle(host).getPropertyValue("--font-brand").trim() || "serif";
  const gate = buildGate(scene, { brandFont });

  let w = 1;
  let h = 1;
  let fovOutside = 40; // lens angle that fits the gate to this screen
  let centreX = 0.7; // where across the screen the gate stands
  let floorLine = 0.93; // how far down the screen the wall meets the floor
  let walked = 0; // 0 = outside, 1 = through the gate
  let shown = -1;
  let doorsAt = opts.reduceMotion ? 0 : Infinity; // time the doors start to move
  let door = opts.reduceMotion ? 1 : 0; // 0 = shut, 1 = open
  let last = 0;
  let ready = false;
  let onScreen = true;
  let raf = 0;
  const mouse = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };

  function layout() {
    w = host.clientWidth || 1;
    h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    const tall = w / h <= 1;
    centreX = tall ? 0.5 : 0.7;
    floorLine = tall ? 0.94 : 0.93;
    /* the stars above the gate must stay clear of the top bar (wide screens) or of the headline (tall ones) */
    const clearAbove = tall ? 0.4 : 0.105;
    /* metres of wall that fit the screen's height; on narrow screens the gate must also fit the width */
    const visible = Math.max(STARS_TOP / (floorLine - clearAbove), GATE_OUTER.width / (0.84 * (w / h)));
    fovOutside = THREE.MathUtils.radToDeg(2 * Math.atan(visible / (2 * START_Z)));

    /* the big word in the sky is sized to the screen as it will be seen from the end of the walk */
    const high = 2 * (END_Z - WORD_Z) * Math.tan(rad(fovOutside + WIDEN_INSIDE) / 2);
    const wide = high * (w / h);
    const middleOnScreen = tall ? 0.36 : 0.33;
    gate.placeWord(wide * (tall ? 0.86 : 0.74), END_EYE + (END_HORIZON - middleOnScreen) * high);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!onScreen) return;
    const t = now / 1000;
    const dt = Math.min(0.05, last ? t - last : 0.016);
    last = t;

    /* how far the section has been scrolled, eased so wheel steps do not jerk the camera */
    const box = opts.section.getBoundingClientRect();
    const run = box.height - window.innerHeight;
    const target = run > 4 ? clamp01(-box.top / run) : 0;
    walked += (target - walked) * (1 - Math.exp(-dt * 8));
    if (Math.abs(target - walked) < 0.0003) walked = target;
    if (Math.abs(walked - shown) > 0.0004) {
      shown = walked;
      opts.section.style.setProperty("--p", walked.toFixed(4));
      opts.section.toggleAttribute("data-deep", walked > 0.15);
      opts.section.toggleAttribute("data-inside", walked > 0.8);
    }

    if (door < 1 && t >= doorsAt) door = Math.min(1, door + dt / DOOR_SECONDS);
    const swing = easeInOut(door) * DOOR_SWING;
    gate.leftDoor.rotation.y = swing;
    gate.rightDoor.rotation.y = -swing;

    if (!opts.reduceMotion) {
      lean.x += (mouse.x - lean.x) * 0.05;
      lean.y += (mouse.y - lean.y) * 0.05;
    }

    const restZ = START_Z + (1 - easeOut(door)) * STEP_BACK;
    const go = smooth(0, 1, walked);
    const inside = smooth(0.35, 1, walked);
    const eye = lerp(GATE.eye, END_EYE, inside);
    camera.position.set(lean.x * 0.45, eye - lean.y * 0.16, lerp(restZ, END_Z, go));
    camera.fov = fovOutside + WIDEN_INSIDE * smooth(0.45, 1, walked);

    /* the lens shift: where on screen the point straight ahead of the camera lands */
    const horizon = floorLine - GATE.eye / (2 * restZ * Math.tan(rad(fovOutside) / 2));
    const turn = smooth(0.06, 0.72, walked);
    const px = lerp(centreX, 0.5, turn);
    const py = lerp(horizon, END_HORIZON, turn);
    camera.setViewOffset(w, h, (0.5 - px) * w, (0.5 - py) * h, w, h);

    gate.tick(t, smooth(0.6, 0.97, walked));
    renderer.render(scene, camera);

    if (!ready) {
      ready = true;
      opts.onReady();
    }
  }

  function onPointerMove(ev: PointerEvent) {
    if (ev.pointerType !== "mouse") return;
    mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (ev.clientY / window.innerHeight) * 2 - 1;
  }

  const sizeWatcher = new ResizeObserver(layout);
  sizeWatcher.observe(host);
  const viewWatcher = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
  });
  viewWatcher.observe(host);
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  layout();
  raf = requestAnimationFrame(frame);

  return {
    open() {
      if (doorsAt === Infinity) doorsAt = performance.now() / 1000 + DOOR_DELAY;
    },
    dispose() {
      cancelAnimationFrame(raf);
      sizeWatcher.disconnect();
      viewWatcher.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      opts.section.style.removeProperty("--p");
      opts.section.removeAttribute("data-deep");
      opts.section.removeAttribute("data-inside");
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) {
          if (seen.has(m)) continue;
          seen.add(m);
          (m as THREE.MeshStandardMaterial).map?.dispose();
          (m as THREE.MeshStandardMaterial).emissiveMap?.dispose();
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
