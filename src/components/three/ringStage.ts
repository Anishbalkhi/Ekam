import * as THREE from "three";
import { REST_VIEW, aimRestCamera, buildCurvedTower } from "./curvedTower";

/*
  Draws the building behind the hero. The picture is composed for a 3:2 frame
  (the "stage"). CSS decides where that frame sits and how big it is; this code
  reads the frame's box and shows whatever part of the picture falls inside the
  canvas, so the building and the text ring always line up.
*/

export type HeroStageOptions = {
  /** The 3:2 frame the picture is composed for. */
  stage: HTMLElement;
  /** True when the visitor asked for reduced motion: the building holds still. */
  reduceMotion: boolean;
  /** The first frame is on screen. */
  onReady: () => void;
};

export type HeroStage = {
  dispose: () => void;
};

export function createHeroStage(host: HTMLElement, opts: HeroStageOptions): HeroStage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(REST_VIEW.fov, REST_VIEW.aspect, 0.5, 2000);
  aimRestCamera(camera);
  buildCurvedTower(scene);

  const mouse = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  let ready = false;
  let onScreen = true;
  let raf = 0;

  function resize() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    const stage = opts.stage;
    camera.setViewOffset(
      stage.offsetWidth || w,
      stage.offsetHeight || h,
      host.offsetLeft - stage.offsetLeft,
      host.offsetTop - stage.offsetTop,
      w,
      h,
    );
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!onScreen) return;
    const t = now / 1000;

    if (!opts.reduceMotion) {
      /* the camera slides a little with the mouse, so the near tower moves against the far one */
      lean.x += (mouse.x - lean.x) * 0.05;
      lean.y += (mouse.y - lean.y) * 0.05;
      camera.position.set(
        REST_VIEW.position.x + lean.x * 0.8 + Math.sin(t * 0.35) * 0.1,
        REST_VIEW.position.y - lean.y * 0.5,
        REST_VIEW.position.z,
      );
    }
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

  const sizeWatcher = new ResizeObserver(resize);
  sizeWatcher.observe(host);
  sizeWatcher.observe(opts.stage);
  const viewWatcher = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
  });
  viewWatcher.observe(host);
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  resize();
  raf = requestAnimationFrame(frame);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      sizeWatcher.disconnect();
      viewWatcher.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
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
