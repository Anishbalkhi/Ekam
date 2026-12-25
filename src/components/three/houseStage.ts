import * as THREE from "three";
import { LEGS, headingFor, nearestStop, roomAt } from "@/lib/walk";
import { setFilmCurve } from "./houseLook";
import { addRoofDeck } from "./roofDeck";
import { FLOOR, FOG, HOUSE_BOX, buildHouse, warmUp, type House } from "./houseScene";

/*
  Draws the house and walks the camera through it.

  The first view is fitted to the screen: the camera stands off to the front
  left, far enough back that the house takes a set share of the screen's width,
  and the big word EKAM is stood in the land behind the house so that it lands
  in the top left of the picture (top middle on a phone).

  Scrolling the hero's tall section walks the camera: up the path, in through
  the open glass door to the lounge, round to the kitchen, then through to the
  suite. It moves along three legs and rests between them (see lib/walk.ts).

  The section is told where the walk has got to: --p (0 to 1, set only on the
  parts marked data-follow, which are all that use it), data-room (the
  room whose card should show, empty between rooms), data-at (the place the
  camera is in, for the tour control) and data-to (the stop it is heading for).

  Dragging the picture sideways looks around; walking on turns the view back.
  When nothing moves, only the flicker of the fire is redrawn, a few times a
  second; with reduced motion nothing is redrawn at all.
*/

/* run a piece of work once the browser is idle */
const later = (fn: () => void) => {
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 400 });
  else setTimeout(fn, 60);
};

export type HouseStageOptions = {
  /** The hero's tall section. How far it has been scrolled sets how far the camera has walked. */
  section: HTMLElement;
  /** True when the visitor asked for reduced motion: nothing moves by itself. */
  reduceMotion: boolean;
  /** The first frame is on screen. */
  onReady: () => void;
  /** The house could not be fetched or drawn. */
  onFail: () => void;
  /** Drawn again after being put away: no opening move, and the camera starts where the page is scrolled to. */
  settled?: boolean;
};

export type HouseStage = {
  /** The loading screen is leaving: let the camera settle in and the big word appear. */
  open: () => void;
  dispose: () => void;
};

/* a camera position: x, y, z, then heading, tilt and lens angle in degrees.
   Heading 0 looks at the house from the front; positive turns to the right. */
type Pose = [number, number, number, number, number, number];
type Key = { t: number; v: Pose };

const EYE = FLOOR + 1.6; // eye height indoors
const SETTLE_SECONDS = 3.4;
const STEP_BACK = 7; // metres the camera starts further off, before it settles
const WORD_BEHIND = 36; // metres the big word stands behind the house
const IDLE_GAP = 1 / 15; // seconds between redraws while nothing but the fire moves

const rad = THREE.MathUtils.degToRad;
const lerp = THREE.MathUtils.lerp;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/* a smooth curve through the keys; it comes to rest at both ends */
function sample(keys: Key[], t: number, out: Pose) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const h = b.t - a.t;
  const u = clamp01((t - a.t) / h);
  const u2 = u * u;
  const u3 = u2 * u;
  for (let c = 0; c < 6; c++) {
    const before = i === 0 ? 0 : (b.v[c] - keys[i - 1].v[c]) / (b.t - keys[i - 1].t);
    const after = i + 2 >= keys.length ? 0 : (keys[i + 2].v[c] - a.v[c]) / (keys[i + 2].t - a.t);
    out[c] =
      (2 * u3 - 3 * u2 + 1) * a.v[c] +
      (u3 - 2 * u2 + u) * h * before +
      (-2 * u3 + 3 * u2) * b.v[c] +
      (u3 - u2) * h * after;
  }
}

export function createHouseStage(host: HTMLElement, opts: HouseStageOptions): HouseStage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  /* phones draw at most 1.5 pixels per screen point: past that the eye cannot tell, and the graphics chip does twice the work */
  let sharpness = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  renderer.setPixelRatio(sharpness);
  /* checking each drawing program for mistakes makes the page wait for it; only worth it while building the site */
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.setClearColor(FOG, 1);
  setFilmCurve(renderer);
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.12, 3200);
  camera.rotation.order = "YXZ";
  /* the big word is drawn in the page's wide heavy face, which the page loads as --font-wide */
  const wideFont = getComputedStyle(host).getPropertyValue("--font-wide").trim() || "sans-serif";
  let house: House | null = null; // until it has been fetched
  let gone = false;
  let unsettled = true;

  let legs: Key[][] = [];
  const back = new THREE.Vector3(); // which way "further off" is, for the opening move
  let walked = 0; // 0 = outside, 1 = the end of the walk
  let shown = -1;
  let room = "";
  let at = "";
  let settleAt = opts.reduceMotion || opts.settled ? -SETTLE_SECONDS : Infinity; // time the camera starts to settle in
  let settle = opts.reduceMotion || opts.settled ? 1 : 0;
  let snap = !!opts.settled; // start where the page is scrolled to, without walking there
  /* the only parts of the page that follow the walk (see data-follow in HeroHouse.tsx): telling only them keeps the browser from re-checking the whole section's styles every frame */
  const follow = [...opts.section.querySelectorAll<HTMLElement>("[data-follow]")];
  let last = 0;
  let ready = false;
  let live = false; // set up and drawing
  let onScreen = true;
  let raf = 0;
  const mouse = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  const look = { x: 0, y: 0, toX: 0, toY: 0 }; // degrees turned and tilted by dragging: now, and wanted
  let drag: { id: number; x: number; y: number } | null = null;
  let to = "";
  let forward = true;
  let drawnAt = -1; // time of the last redraw
  let drawn = ""; // what the camera saw then
  let moving = 0; // pictures drawn one after the other while the camera moves
  let spent = 0; // and the seconds they took
  const pose: Pose = [0, 0, 0, 0, 0, 30];

  /* fits the first view to the screen, stands the big word behind the house and lays out the walk */
  function layout() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    const tall = aspect < 0.9;

    const lens = tall ? 46 : 30;
    const yaw = tall ? 14 : 22;
    const pitch = tall ? 3 : 2.5;
    const share = tall ? 0.94 : 0.64; // how much of the screen's width the house takes
    const cx = tall ? 0 : 0.3; // where its middle sits: -1 is the left edge, 1 the right
    const cy = tall ? -0.08 : -0.14; // -1 is the bottom edge, 1 the top

    const tanV = Math.tan(rad(lens) / 2);
    const tanH = tanV * aspect;
    const forward = new THREE.Vector3(
      Math.sin(rad(yaw)) * Math.cos(rad(pitch)),
      Math.sin(rad(pitch)),
      -Math.cos(rad(yaw)) * Math.cos(rad(pitch)),
    );
    const right = new THREE.Vector3(Math.cos(rad(yaw)), 0, Math.sin(rad(yaw)));
    const up = new THREE.Vector3().crossVectors(right, forward);

    const B = HOUSE_BOX;
    const corners: THREE.Vector3[] = [];
    for (const x of [B.x0, B.x1]) for (const y of [B.y0, B.y1]) for (const z of [B.z0, B.z1]) corners.push(new THREE.Vector3(x, y, z));
    const centre = new THREE.Vector3((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2, (B.z0 + B.z1) / 2);
    const v = new THREE.Vector3();
    /* where the house's box lands on screen, seen from "from" */
    const seen = (from: THREE.Vector3) => {
      let x0 = Infinity;
      let x1 = -Infinity;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const c of corners) {
        v.copy(c).sub(from);
        const depth = Math.max(0.1, v.dot(forward));
        const x = v.dot(right) / (depth * tanH);
        const y = v.dot(up) / (depth * tanV);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      return { x0, x1, y0, y1 };
    };

    /* step back until the house takes the wanted share of the width */
    const eye = new THREE.Vector3();
    let near = 8;
    let far = 260;
    for (let i = 0; i < 26; i++) {
      const d = (near + far) / 2;
      const s = seen(eye.copy(centre).addScaledVector(forward, -d));
      if ((s.x1 - s.x0) / 2 > share) near = d;
      else far = d;
    }
    const distance = (near + far) / 2;
    eye.copy(centre).addScaledVector(forward, -distance);
    /* then step sideways and up until it sits where the layout wants it */
    for (let i = 0; i < 3; i++) {
      const s = seen(eye);
      eye.addScaledVector(right, ((s.x0 + s.x1) / 2 - cx) * tanH * distance);
      eye.addScaledVector(up, ((s.y0 + s.y1) / 2 - cy) * tanV * distance);
    }
    eye.y = Math.max(1.5, eye.y);
    back.copy(forward).negate();

    /* the big word: top left of the picture on a wide screen, top middle on a tall one */
    const depth = distance + WORD_BEHIND;
    const wordShare = tall ? 0.86 : 0.62; // on a wide screen its last letter tucks in behind the tall block
    const wordX = tall ? 0 : -0.26;
    /* an upright tablet is short for its width, so the word goes higher, to leave "signature" room above the house
       (the same split is in HeroHouse.module.css) */
    const wordY = tall ? (aspect > 0.6 ? 0.52 : 0.37) : 0.36;
    const facing = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(pitch), -rad(yaw), 0, "YXZ"));
    house?.placeWord(
      eye
        .clone()
        .addScaledVector(forward, depth)
        .addScaledVector(right, wordX * tanH * depth)
        .addScaledVector(up, wordY * tanV * depth),
      facing,
      wordShare * 2 * tanH * depth,
    );

    /* indoors the lens opens up; a tall screen gets as wide a view as is comfortable */
    const inLens = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(rad(42)) / aspect)), 50, 76);
    const first: Pose = [eye.x, eye.y, eye.z, yaw, pitch, lens];
    /* a wide screen turns far enough back to take in the whole long sofa; a narrow one looks at the stove and the small sofa */
    const lounge: Pose = tall ? [-1.7, EYE, 0.9, -84, -3, inLens] : [-1.7, EYE, 1.3, -66, -4, inLens];
    const kitchen: Pose = [-2.75, EYE, 1.4, 56, -9, inLens];
    /* a narrow screen stands in the near corner instead, where the whole bed and the window both fit */
    const suite: Pose = tall ? [3.5, EYE, 3.1, 28, -7, inLens] : [4.15, EYE, 2.15, 40, -7, inLens];
    legs = [
      [
        { t: 0, v: first },
        { t: 0.5, v: [-2.7, 2.45, 10.5, 3, -1, lerp(lens, inLens, 0.3)] },
        { t: 0.8, v: [-2.1, EYE, 2.55, -34, -3, lerp(lens, inLens, 0.85)] }, // just through the open bay, clear of its posts,
        { t: 1, v: lounge },
      ],
      [
        { t: 0, v: lounge },
        { t: 0.5, v: [-2.3, EYE, 1.15, -12, -6, inLens] },
        { t: 1, v: kitchen },
      ],
      [
        { t: 0, v: kitchen },
        { t: 0.36, v: [-0.6, EYE, 1.9, 86, -4, inLens] },
        { t: 0.72, v: [2.7, EYE, 1.6, 80, -3, inLens] },
        ...(tall ? [{ t: 0.85, v: [3.7, EYE, 1.95, 54, -5, inLens] as Pose }] : []), // well clear of the doorway before it turns
        { t: 1, v: suite },
      ],
    ];
  }

  /* where the camera is once the walk has got as far as p */
  function poseAt(p: number) {
    for (let i = 0; i < LEGS.length; i++) {
      const leg = LEGS[i];
      if (p <= leg.to || i === LEGS.length - 1) {
        sample(legs[i], clamp01((p - leg.from) / (leg.to - leg.from)), pose);
        return;
      }
    }
  }

  /* tells the page where the walk has got to: the fades, the room card, the tour control and the line at the bottom */
  function tell() {
    shown = walked;
    for (const e of follow) e.style.setProperty("--p", walked.toFixed(4));
    const nowRoom = roomAt(walked);
    if (nowRoom !== room) opts.section.dataset.room = room = nowRoom;
    const nowAt = nearestStop(walked);
    if (nowAt !== at) {
      opts.section.dataset.at = at = nowAt;
      for (const step of opts.section.querySelectorAll("nav [data-stop]")) {
        if (step.getAttribute("data-stop") === at) step.setAttribute("aria-current", "step");
        else step.removeAttribute("aria-current");
      }
    }
    const nowTo = headingFor(walked, forward);
    if (nowTo !== to) opts.section.dataset.to = to = nowTo;
  }

  /* drawn again after being put away: the words match the scroll at once, while the house is still being set up */
  if (opts.settled) {
    const box = opts.section.getBoundingClientRect();
    const run = box.height - window.innerHeight;
    walked = run > 4 ? clamp01(-box.top / run) : 0;
    tell();
  }

  function frame(now: number) {
    /* off screen the loop stops altogether; the watcher below starts it again */
    if (!onScreen) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    if (!house) return;
    const t = now / 1000;
    /* a long gap (the tab was in the background) is caught up in a step or two, not replayed */
    const dt = Math.min(0.25, last ? t - last : 0.016);
    last = t;

    /* how far the section has been scrolled, eased so wheel steps do not jerk the camera */
    const box = opts.section.getBoundingClientRect();
    const run = box.height - window.innerHeight;
    const target = run > 4 ? clamp01(-box.top / run) : 0;
    const before = walked;
    if (opts.reduceMotion || snap) walked = target;
    else walked += (target - walked) * (1 - Math.exp(-dt * 7));
    snap = false;
    if (Math.abs(target - walked) < 0.0003) walked = target;
    if (Math.abs(walked - before) > 0.00002) forward = walked > before;
    if (Math.abs(walked - shown) > 0.0004) tell();

    if (settle < 1) settle = clamp01((t - settleAt) / SETTLE_SECONDS);
    if (!opts.reduceMotion) {
      lean.x += (mouse.x - lean.x) * 0.05;
      lean.y += (mouse.y - lean.y) * 0.05;
    }

    /* what a drag has turned, let go again once the walk goes on */
    if (!drag && Math.abs(target - walked) > 0.004) look.toX = look.toY = 0;
    const turn = opts.reduceMotion ? 1 : 1 - Math.exp(-dt * 9);
    look.x += (look.toX - look.x) * turn;
    look.y += (look.toY - look.y) * turn;

    poseAt(walked);
    const outside = 1 - smooth(0, 0.06, walked);
    camera.position.set(pose[0], pose[1], pose[2]).addScaledVector(back, (1 - easeOut(settle)) * STEP_BACK * outside);
    camera.rotation.set(rad(pose[4] + look.y - lean.y * 0.7), -rad(pose[3] + look.x + lean.x * 1.3), 0);

    /* draw again only if the view has changed, or it is time for the fire to flicker */
    const p = camera.position;
    const r = camera.rotation;
    const word = smooth(0.12, 0.62, settle) * (1 - smooth(0.002, 0.045, walked));
    const view = [p.x, p.y, p.z, r.x * 20, r.y * 20, pose[5], word, camera.aspect, house.changed()].map((n) => n.toFixed(3)).join();
    if (view === drawn && (opts.reduceMotion || t - drawnAt < IDLE_GAP)) return;
    /* a slow graphics chip gets a slightly softer picture rather than a jerky walk */
    if (view !== drawn && t - drawnAt < 0.2 && ready && !unsettled) {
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
    drawn = view;
    drawnAt = t;

    camera.fov = pose[5];
    camera.updateProjectionMatrix();
    house.tick(opts.reduceMotion ? 0 : t, word, camera.position);
    renderer.render(scene, camera);

    if (!ready) {
      ready = true;
      host.appendChild(renderer.domElement);
      opts.onReady();
      /* the reflections are worked out a step at a time while the browser is idle, not inside frames of the walk */
      const settleStep = () => {
        if (gone || !house) return;
        unsettled = house.settle();
        if (unsettled) later(settleStep);
        else drawn = "";
      };
      later(settleStep);
    }
  }

  function onPointerMove(ev: PointerEvent) {
    if (ev.pointerType !== "mouse") return;
    mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (ev.clientY / window.innerHeight) * 2 - 1;
  }

  /* dragging the picture turns the view: a little outside, most of the way round a room indoors */
  function onGrab(ev: PointerEvent) {
    if (ev.button !== 0) return;
    drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
    if (ev.pointerType === "mouse") host.setPointerCapture(ev.pointerId);
  }
  function onDrag(ev: PointerEvent) {
    if (!drag || ev.pointerId !== drag.id) return;
    const perPixel = camera.fov / (host.clientHeight || 1); // the picture stays under the finger
    const reach = lerp(7, 62, smooth(0.24, 0.36, walked));
    const tip = lerp(3, 16, smooth(0.24, 0.36, walked));
    look.toX = THREE.MathUtils.clamp(look.toX - (ev.clientX - drag.x) * perPixel, -reach, reach);
    look.toY = THREE.MathUtils.clamp(look.toY + (ev.clientY - drag.y) * perPixel, -tip, tip);
    drag.x = ev.clientX;
    drag.y = ev.clientY;
  }
  function onDrop(ev: PointerEvent) {
    if (drag && ev.pointerId === drag.id) drag = null;
  }

  const sizeWatcher = new ResizeObserver(() => {
    layout();
    drawn = ""; // setting the size clears the canvas
  });
  sizeWatcher.observe(host);
  const viewWatcher = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (onScreen && !raf && live && !gone) {
      snap = true; // back after being away: be where the page is, rather than walk there through the rooms
      raf = requestAnimationFrame(frame);
    }
  });
  viewWatcher.observe(host);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  host.addEventListener("pointerdown", onGrab);
  host.addEventListener("pointermove", onDrag, { passive: true });
  host.addEventListener("pointerup", onDrop);
  host.addEventListener("pointercancel", onDrop);

  buildHouse(renderer, scene, { wideFont, stopped: () => gone }).then(
    async (built) => {
      if (gone) return built.dispose();
      house = built;
      addRoofDeck(scene, built);
      layout();
      /* the roof terrace's pictures and drawing programs too, before the first frame */
      await warmUp(renderer, scene, camera);
      if (gone) return;
      live = true;
      raf = requestAnimationFrame(frame);
    },
    (why) => {
      if (gone) return;
      console.warn("The 3D house could not be shown.", why);
      opts.onFail();
    },
  );

  return {
    open() {
      if (settleAt === Infinity) settleAt = performance.now() / 1000;
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      sizeWatcher.disconnect();
      viewWatcher.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerdown", onGrab);
      host.removeEventListener("pointermove", onDrag);
      host.removeEventListener("pointerup", onDrop);
      host.removeEventListener("pointercancel", onDrop);
      house?.dispose();
      for (const e of follow) e.style.removeProperty("--p");
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        for (const m of mats) {
          if (seen.has(m)) continue;
          seen.add(m);
          (m as THREE.MeshStandardMaterial).map?.dispose();
          (m as THREE.MeshBasicMaterial).alphaMap?.dispose();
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
