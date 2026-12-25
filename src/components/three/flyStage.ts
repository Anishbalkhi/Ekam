import * as THREE from "three";
import { LEGS, cameraFor, flightFor, orbitAt, viewAt, type Orbit } from "./flyPath";
import { groundAt, seeded } from "./houseLand";
import { setFilmCurve } from "./houseLook";
import { addRoofDeck } from "./roofDeck";
import { breathe, buildHouse, warmUp, type House } from "./houseScene";

/*
  Section 3: the flight over the house.

  The same house as section 1, drawn again in a canvas of its own (section 1's
  is put away while this one is up; see Flyover.tsx). The camera comes up out
  of low cloud to look straight down on the roof, turns and sinks towards the
  roof terrace, then comes down and goes round the outside, resting at each
  side in turn, and comes to rest on the house's front corner, lit for the
  evening. The path itself is in flyPath.ts.

  Only for this flight, the scene is given what a view from above needs: a
  standing-seam roof, a soft shadow where the house meets the ground, a few
  more shrubs and trees, broader light and dark patches across the meadow,
  and drifting cloud.

  The section is told where the flight has got to: data-view (the view whose
  words show); and its veil (the part marked data-follow) --in, 0 as the
  section's top comes in at the bottom of the screen, 1 once it fills it.
*/

export type FlyStageOptions = {
  /** The tall section. How far it has been scrolled sets where the camera is. */
  section: HTMLElement;
  reduceMotion: boolean;
  onReady: () => void;
  /** set up and its drawing programs prepared, before it is first on screen */
  onWarm?: () => void;
  onFail: () => void;
};

export type FlyStage = { dispose: () => void };

const GROUND = 0x323a2c; // shown past the far edge of the meadow, where a very high camera can see
const rad = THREE.MathUtils.degToRad;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/* broad patches across the land, 0 to 1, some tens of metres across */
const patch = (x: number, z: number) =>
  0.5 + 0.32 * Math.sin(x * 0.071 + 1.9 * Math.sin(z * 0.053)) * Math.sin(z * 0.083 + 1.4 * Math.sin(x * 0.047 + 1)) + 0.18 * Math.sin(x * 0.19 + z * 0.13 + 2);

const later = (fn: () => void) => {
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 400 });
  else setTimeout(fn, 60);
};

/* ---------- pictures drawn here ---------- */
function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, colour = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* a soft, uneven puff of cloud */
function cloudPicture() {
  const n = 128;
  const rand = seeded(7);
  const grid = Array.from({ length: 17 * 17 }, rand);
  const at = (x: number, y: number) => grid[(y % 16) * 17 + (x % 16)];
  const noise = (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const u = x - i;
    const v = y - j;
    const s = (t: number) => t * t * (3 - 2 * t);
    return (at(i, j) * (1 - s(u)) + at(i + 1, j) * s(u)) * (1 - s(v)) + (at(i, j + 1) * (1 - s(u)) + at(i + 1, j + 1) * s(u)) * s(v);
  };
  return picture(n, n, (g) => {
    const img = g.createImageData(n, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const fx = x / n;
        const fy = y / n;
        let f = 0;
        for (let o = 0, k = 4, a = 0.55; o < 4; o++, k *= 2, a *= 0.5) f += a * noise(fx * k + o * 3, fy * k + o * 5);
        const r = Math.hypot(fx - 0.5, fy - 0.5) * 2;
        const alpha = Math.max(0, Math.min(1, (f - 0.28) * 1.9)) * Math.max(0, 1 - r * r);
        const i = (y * n + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(alpha * 255);
      }
    g.putImageData(img, 0, 0);
  });
}

/* zinc in standing seams, half a metre apart; it is laid across the roofs in metres */
function roofPicture() {
  const t = picture(256, 64, (g) => {
    g.fillStyle = "#5d6166";
    g.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 4) {
      g.fillStyle = `rgba(${x % 12 ? 255 : 0},${x % 12 ? 255 : 0},${x % 12 ? 255 : 0},${0.012 + ((x * 7) % 5) * 0.004})`;
      g.fillRect(x, 0, 4, 64);
    }
    /* each seam: a thin light ridge with a shadow beside it */
    for (let x = 0; x < 256; x += 64) {
      g.fillStyle = "rgba(255,255,255,0.22)";
      g.fillRect(x, 0, 3, 64);
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.fillRect(x + 3, 0, 5, 64);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/* a soft shadow, darkest under the middle of a rectangle and fading past its edges */
function shadowPicture() {
  return picture(
    256,
    128,
    (g) => {
      g.filter = "blur(14px)";
      g.fillStyle = "#000";
      g.fillRect(34, 30, 188, 68);
    },
    false,
  );
}

export function createFlyStage(host: HTMLElement, opts: FlyStageOptions): FlyStage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  /* phones draw at most 1.5 pixels per screen point: past that the eye cannot tell, and the graphics chip does twice the work */
  let sharpness = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
  renderer.setPixelRatio(sharpness);
  /* checking each drawing program for mistakes makes the page wait for it; only worth it while building the site */
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.setClearColor(GROUND, 1);
  setFilmCurve(renderer);
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 3200);
  camera.rotation.order = "YXZ";
  const wideFont = getComputedStyle(host).getPropertyValue("--font-wide").trim() || "sans-serif";

  let house: House | null = null;
  let gone = false;
  let ready = false;
  let live = false; // set up and drawing
  let onScreen = false;
  const veil = opts.section.querySelector<HTMLElement>("[data-follow]");
  const words = [...opts.section.querySelectorAll<HTMLElement>("[data-for]")];
  let raf = 0;
  let last = 0;
  let flown = 0;
  let snap = true; // start where the page is scrolled to, and again after being off screen, rather than fly there
  let shownP = -1;
  let shownIn = -1;
  let view = "";
  let drawn = "";
  let drawnAt = -1;
  let moving = 0;
  let spent = 0;
  let flight: Orbit[][] = [];
  const orbit: Orbit = [0, 0, 0, 32, 0, 0];
  const mouse = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  const clouds: { sprite: THREE.Sprite; x: number; z: number; drift: number; strength: number }[] = [];

  function layout() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    flight = flightFor(camera.aspect);
  }

  /* ---------- what only this flight adds to the scene ---------- */
  async function dressUp(h: House) {
    /* a standing-seam roof over every flat roof, which from above was a plain dark slab */
    const roofTris: number[] = [];
    const flue: number[] = [];
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const n = new THREE.Vector3();
    for (const name of ["out|steel", "out|black", "out|clad", "out|plaster", "out|oak", "out|concrete", "out|slate"]) {
      const g = h.piece(name);
      if (!g) continue;
      const p = g.attributes.position;
      const index = g.index;
      const count = index ? index.count : p.count;
      const vi = (k: number) => (index ? index.getX(k) : k);
      for (let k = 0; k < count; k += 3) {
        a.fromBufferAttribute(p, vi(k));
        b.fromBufferAttribute(p, vi(k + 1));
        c.fromBufferAttribute(p, vi(k + 2));
        n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
        if (n.y > 0.97 && Math.min(a.y, b.y, c.y) > 3.2) roofTris.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        if (name === "out|steel" && Math.max(a.x, b.x, c.x) < 2.9) flue.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
    }
    if (roofTris.length) {
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(roofTris.length);
      const uv = new Float32Array((roofTris.length / 3) * 2);
      for (let i = 0; i < roofTris.length / 3; i++) {
        pos[i * 3] = roofTris[i * 3];
        pos[i * 3 + 1] = roofTris[i * 3 + 1] + 0.012;
        pos[i * 3 + 2] = roofTris[i * 3 + 2];
        uv[i * 2] = roofTris[i * 3] / 2; // the picture is two metres across: four seams
        uv[i * 2 + 1] = roofTris[i * 3 + 2] / 2;
      }
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      const roof = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: roofPicture(), color: 0x8a8f96, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      scene.add(roof);
    }
    /* the stove's flue, made tall enough to read from above, with a cap. It is the only steel standing
       above the lounge's roof, whose height is where most of the roof's flat top is */
    const lounge = roofTris.filter((_, i) => i % 3 === 1 && roofTris[i - 1] < 2.9).sort((m, k) => m - k);
    const roofTop = lounge.length ? lounge[Math.floor(lounge.length / 2)] : Infinity;
    const above: number[] = [];
    for (let i = 0; i < flue.length; i += 9) if (Math.min(flue[i + 1], flue[i + 4], flue[i + 7]) > roofTop + 0.12) above.push(...flue.slice(i, i + 9));
    const box = new THREE.Box3().setFromArray(above);
    if (above.length && box.max.x - box.min.x < 0.8 && box.max.z - box.min.z < 0.8) {
      const r = Math.max(0.09, Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2);
      const metal = new THREE.MeshBasicMaterial({ color: 0x2c2e31 });
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.75, 20), metal);
      pipe.position.set((box.min.x + box.max.x) / 2, box.max.y + 0.37, (box.min.z + box.max.z) / 2);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.1, r * 2.1, 0.06, 24), new THREE.MeshBasicMaterial({ color: 0x45484c }));
      cap.position.copy(pipe.position).setY(box.max.y + 0.86);
      scene.add(pipe, cap);
    }

    await breathe();

    /* a soft shadow where the house meets the ground */
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ alphaMap: shadowPicture(), color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    shade.scale.set(27.5, 1, 16.4);
    shade.position.set(-0.5, 0.03, 0.9);
    shade.renderOrder = -4;
    scene.add(shade);

    /* broad light and dark patches across the meadow and its grass, so from above it is not one even carpet */
    const leafModels = new Set([h.piece("tall|leaf"), h.piece("round|leaf")]);
    const m4 = new THREE.Matrix4();
    const at = new THREE.Vector3();
    const tone = new THREE.Color();
    const mix = new THREE.Color(); // reused for every blade and leaf, rather than a new colour each
    const rand = seeded(23);
    scene.traverse((o) => {
      const mesh = o as THREE.InstancedMesh;
      if (mesh.isInstancedMesh && mesh.instanceColor) {
        const leaves = leafModels.has(mesh.geometry);
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m4);
          at.setFromMatrixPosition(m4);
          mesh.getColorAt(i, tone);
          if (leaves) tone.multiply(mix.setRGB(0.8 + 0.35 * rand(), 0.86 + 0.24 * rand(), 0.72 + 0.3 * rand()));
          else {
            const f = patch(at.x, at.z);
            tone.multiply(mix.setRGB(0.74 + 0.5 * f, 0.8 + 0.36 * f, 0.78 + 0.22 * f));
          }
          mesh.setColorAt(i, tone);
        }
        mesh.instanceColor.needsUpdate = true;
        /* seen from high up the whole meadow fills the screen, and smoothing every blade's edge costs a laptop
           a quarter of its frames; from this far off the plain cut-out edge looks the same */
        (mesh.material as THREE.Material).alphaToCoverage = false;
      }
      const plain = o as THREE.Mesh;
      const colour = plain.isMesh && !mesh.isInstancedMesh ? plain.geometry.attributes.color : undefined;
      if (colour && colour.itemSize === 4 && plain.renderOrder === -5) {
        const p = plain.geometry.attributes.position;
        for (let i = 0; i < colour.count; i++) {
          const f = patch(p.getX(i), p.getZ(i));
          colour.setXYZ(i, colour.getX(i) * (0.78 + 0.42 * f), colour.getY(i) * (0.82 + 0.32 * f), colour.getZ(i) * (0.8 + 0.2 * f));
        }
        colour.needsUpdate = true;
      }
    });

    await breathe();

    /* a planted garden: low shrubs along the path and round the house, and a few more trees out in the land
       (all placed clear of the camera's path; see flyPath.ts) */
    const plant = (kind: "tall" | "round", spots: [number, number, number][]) => {
      for (const part of ["wood", "leaf"] as const) {
        const model = h.piece(`${kind}|${part}`);
        let like: THREE.InstancedMesh | undefined;
        scene.traverse((o) => {
          if ((o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.Mesh).geometry === model) like = o as THREE.InstancedMesh;
        });
        if (!model || !like) continue;
        const m = new THREE.InstancedMesh(model, like.material, spots.length);
        const turn = new THREE.Quaternion();
        spots.forEach(([x, z, size], i) => {
          turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.3);
          const sink = kind === "round" ? size * 1.6 : 0;
          m.setMatrixAt(i, m4.compose(new THREE.Vector3(x, groundAt(x, z) - sink, z), turn, new THREE.Vector3(size, size * (0.8 + 0.3 * rand()), size)));
          if (part === "leaf") m.setColorAt(i, tone.setRGB(0.8 + 0.3 * rand(), 0.88 + 0.2 * rand(), 0.7 + 0.3 * rand()));
        });
        m.computeBoundingSphere();
        scene.add(m);
      }
    };
    const shrubs: [number, number, number][] = [];
    for (let z = 9.4; z < 24; z += 1.55) for (const side of [-1, 1]) shrubs.push([-2.4 + side * (2.7 + 0.4 * rand()), z + 0.5 * rand(), 0.13 + 0.06 * rand()]);
    for (const [x, z] of [[-11.4, 7.6], [-12.6, 6.2], [-11.0, 3.4], [10.6, 7.8], [12.2, 8.8], [-6.8, -5.6], [-3.6, -5.9], [4.6, -5.4], [8.6, -5.2]])
      shrubs.push([x, z, 0.16 + 0.08 * rand()]);
    plant("round", shrubs);
    plant("tall", [[-30, 27, 0.7], [-24, -7, 0.62], [-12, 30, 0.66], [31, 13, 0.7], [27, -6, 0.6]]);

    /* low cloud, which the camera comes up out of and looks down through */
    const map = cloudPicture();
    const rand2 = seeded(5);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rand2();
      const r = 6 + 26 * rand2();
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: 0xc9d0d6, transparent: true, depthWrite: false, opacity: 0 }));
      const size = 20 + 22 * rand2();
      sprite.scale.set(size, size * 0.7, 1);
      sprite.position.y = 11 + 20 * rand2();
      sprite.renderOrder = 8;
      scene.add(sprite);
      clouds.push({ sprite, x: Math.cos(a) * r - 0.25, z: Math.sin(a) * r + 0.65, drift: rand2() * 6.3, strength: 0.26 + 0.26 * rand2() });
    }
  }

  const eye = new THREE.Vector3();
  function frame(now: number) {
    /* off screen the loop stops altogether; the watcher below starts it again */
    if (!onScreen) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    if (!house) return;
    const t = now / 1000;
    const dt = Math.min(0.25, last ? t - last : 0.016);
    last = t;

    const box = opts.section.getBoundingClientRect();
    const run = box.height - window.innerHeight;
    const target = run > 4 ? clamp01(-box.top / run) : 0;
    const coming = clamp01(1 - box.top / window.innerHeight); // the section coming in from below
    if (opts.reduceMotion || snap) flown = target;
    else flown += (target - flown) * (1 - Math.exp(-dt * 6));
    snap = false;
    if (Math.abs(target - flown) < 0.0003) flown = target;
    if (Math.abs(flown - shownP) > 0.0004) {
      shownP = flown;
      const now = viewAt(flown);
      if (now !== view) {
        opts.section.dataset.view = view = now;
        /* a screen reader is given only the words that show, not all seven views at once */
        for (const w of words) w.toggleAttribute("aria-hidden", w.dataset.for !== now);
      }
    }
    if (Math.abs(coming - shownIn) > 0.002) {
      shownIn = coming;
      veil?.style.setProperty("--in", coming.toFixed(3)); // only the veil uses it: see Flyover.module.css
    }

    /* the mouse leans the view a little, but not while it looks straight down, where it would slide the ground */
    const steady = smooth(LEGS[0].from, 0.16, flown);
    if (!opts.reduceMotion) {
      lean.x += (mouse.x * steady - lean.x) * 0.05;
      lean.y += (mouse.y * steady - lean.y) * 0.05;
    }

    orbitAt(flight, flown, orbit);
    const rise = (1 - smooth(0, 1, coming)) * 22; // still coming up through the cloud
    const cam = cameraFor(orbit);
    eye.set(cam.x, cam.y + rise, cam.z);
    camera.position.copy(eye);
    camera.rotation.set(cam.tilt - rad(lean.y * 0.6), cam.heading - rad(lean.x * 1.2), 0);

    const mist = (1 - smooth(0.03, 0.2, flown)) * (0.75 + 0.25 * (1 - coming)) + (1 - coming) * 0.6;
    const key = [eye.x, eye.y, eye.z, camera.rotation.x * 20, camera.rotation.y * 20, orbit[3], mist, camera.aspect, house.changed()].map((n) => n.toFixed(3)).join();
    const drifting = mist > 0.01 && !opts.reduceMotion;
    if (key === drawn && !drifting && (opts.reduceMotion || t - drawnAt < 1 / 15)) return;
    if (key !== drawn && t - drawnAt < 0.2 && ready) {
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

    for (const c of clouds) {
      const s = opts.reduceMotion ? 0 : t * 0.05 + c.drift;
      c.sprite.position.x = c.x + Math.sin(s) * 5;
      c.sprite.position.z = c.z + Math.cos(s * 0.8) * 3;
      (c.sprite.material as THREE.SpriteMaterial).opacity = Math.min(1, c.strength * mist);
      c.sprite.visible = mist > 0.01;
    }
    camera.fov = orbit[3];
    camera.updateProjectionMatrix();
    house.tick(opts.reduceMotion ? 0 : t, 0, camera.position);
    renderer.render(scene, camera);

    if (!ready) {
      ready = true;
      host.appendChild(renderer.domElement);
      opts.onReady();
    }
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
    if (onScreen && !raf && live && !gone) {
      snap = true;
      raf = requestAnimationFrame(frame);
    }
  });
  viewWatcher.observe(host);
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  buildHouse(renderer, scene, { wideFont, stopped: () => gone }).then(
    async (built) => {
      if (gone) return built.dispose();
      house = built;
      /* each step gives the browser a moment, so the page keeps scrolling smoothly while this is set up */
      await dressUp(built);
      if (gone) return;
      await breathe();
      addRoofDeck(scene, built);
      layout();
      await warmUp(renderer, scene, camera);
      if (gone) return;
      /* the reflections are worked out a step at a time while the browser is idle, before the section is reached,
         rather than in the first frames of the flight, where each step would be a visible stall */
      const settle = () => {
        if (gone || !house) return;
        if (house.settle()) later(settle);
        else drawn = "";
      };
      later(settle);
      live = true;
      opts.onWarm?.();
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
      veil?.style.removeProperty("--in");
      for (const w of words) w.removeAttribute("aria-hidden");
      opts.section.style.removeProperty("--in");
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
