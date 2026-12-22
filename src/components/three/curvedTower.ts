import * as THREE from "three";

/*
  The dark, curved grid-façade building behind the hero, built from code because
  no photograph or render exists yet. Two round towers are seen from below:
  a tall one close on the left, and a wider one behind it whose roof line makes
  the dome under the text ring. A dark slope closes the bottom-right corner.

  Everything is placed for one fixed camera (REST_VIEW) looking at a 3:2 frame.
  One unit is one metre.
*/

export const REST_VIEW = {
  fov: 50,
  aspect: 1.5,
  position: new THREE.Vector3(0, 1.7, 0),
  pitch: THREE.MathUtils.degToRad(35.585),
  roll: THREE.MathUtils.degToRad(-4.38),
};

/** Points the camera the way the whole composition was worked out for. */
export function aimRestCamera(camera: THREE.PerspectiveCamera) {
  camera.fov = REST_VIEW.fov;
  camera.aspect = REST_VIEW.aspect;
  camera.position.copy(REST_VIEW.position);
  camera.rotation.order = "YXZ";
  camera.rotation.set(REST_VIEW.pitch, 0, REST_VIEW.roll);
}

const FLOOR = 4.07; // metres between floor slabs

type Tower = { x: number; z: number; radius: number; height: number; bays: number };

/* the wide tower behind: its roof line is the dome */
const DOME: Tower = { x: -8.36, z: -99.65, radius: 37.6, height: 61, bays: 96 };
/* the tall tower close on the left, running out of the top of the frame */
const NEAR: Tower = { x: -29.17, z: -25.54, radius: 15.16, height: 260, bays: 40 };

export function buildCurvedTower(scene: THREE.Scene) {
  /* seeded random, so the glass pattern is identical on every load */
  let seed = 7411;
  const R = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- light: a pale sky, and one soft lamp from the upper right ---------- */
  scene.add(new THREE.HemisphereLight(0xe6eaff, 0x04050a, 1.15));
  const sun = new THREE.DirectionalLight(0xe2e6ff, 1.5);
  sun.position.set(90, 140, 60);
  scene.add(sun);

  /* ---------- glass: a tile of window panes in slightly different dark tones ---------- */
  const TILE = 16; // panes across and up in one repeat of the texture
  const tile = document.createElement("canvas");
  tile.width = TILE * 32;
  tile.height = TILE * 64;
  const ctx = tile.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#07080f";
    ctx.fillRect(0, 0, tile.width, tile.height);
    for (let row = 0; row < TILE; row++) {
      for (let col = 0; col < TILE; col++) {
        const bright = R() < 0.12; // a few panes catch the sky
        const v = bright ? 34 + R() * 26 : 10 + R() * 14;
        const g = ctx.createLinearGradient(0, row * 64, 0, row * 64 + 64);
        g.addColorStop(0, `rgb(${v + 8},${v + 9},${v + 17})`);
        g.addColorStop(1, `rgb(${v * 0.55},${v * 0.58},${v * 0.75 + 5})`);
        ctx.fillStyle = g;
        ctx.fillRect(col * 32 + 2, row * 64 + 3, 28, 58);
      }
    }
  }
  const glassMap = new THREE.CanvasTexture(tile);
  glassMap.colorSpace = THREE.SRGBColorSpace;
  glassMap.wrapS = glassMap.wrapT = THREE.RepeatWrapping;
  glassMap.anisotropy = 8;

  const slabMat = new THREE.MeshStandardMaterial({ color: 0x474958, roughness: 0.85, metalness: 0 });
  const finMat = new THREE.MeshStandardMaterial({ color: 0x30323f, roughness: 0.85, metalness: 0 });

  function tower(t: Tower) {
    const floors = Math.round(t.height / FLOOR);
    const map = glassMap.clone();
    map.repeat.set(t.bays / TILE, floors / TILE);
    map.needsUpdate = true;
    const glass = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.1 });

    /* the glass drum */
    const body = new THREE.Mesh(new THREE.CylinderGeometry(t.radius, t.radius, t.height, 192, 1, true), glass);
    body.position.set(t.x, t.height / 2, t.z);
    scene.add(body);

    /* a floor slab standing proud of the glass at every level; from below its underside reads as a dark band */
    const slabGeo = new THREE.CylinderGeometry(t.radius + 1.3, t.radius + 1.3, 0.55, 192);
    const slabs = new THREE.InstancedMesh(slabGeo, slabMat, floors + 1);
    const d = new THREE.Object3D();
    for (let i = 0; i <= floors; i++) {
      d.position.set(t.x, (i * t.height) / floors, t.z);
      d.rotation.set(0, 0, 0);
      d.updateMatrix();
      slabs.setMatrixAt(i, d.matrix);
    }
    scene.add(slabs);

    /* thin vertical fins between the panes */
    const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, t.height, 1.1), finMat, t.bays);
    for (let i = 0; i < t.bays; i++) {
      const a = (i / t.bays) * Math.PI * 2;
      d.position.set(t.x + Math.cos(a) * (t.radius + 0.55), t.height / 2, t.z + Math.sin(a) * (t.radius + 0.55));
      d.rotation.set(0, Math.PI / 2 - a, 0);
      d.updateMatrix();
      fins.setMatrixAt(i, d.matrix);
    }
    scene.add(fins);
  }

  tower(DOME);
  tower(NEAR);

  /* ---------- the dark slope in the bottom-right corner ---------- */
  {
    /* drawn in frame coordinates (720 x 480) and pushed out to 130 m along each sight line */
    const rest = new THREE.PerspectiveCamera();
    aimRestCamera(rest);
    rest.updateProjectionMatrix();
    rest.updateMatrixWorld();
    const at = (x: number, y: number) => {
      const p = new THREE.Vector3((x / 720) * 2 - 1, 1 - (y / 480) * 2, 0.5).unproject(rest);
      return p.sub(rest.position).normalize().multiplyScalar(130).add(rest.position);
    };
    /* the visible edge runs from the right end of the dome to the bottom-right corner; the rest hides behind the dome tower */
    const corners = [at(494, 245), at(1100, 887), at(1100, 1100), at(470, 1100), at(470, 252)];
    const geo = new THREE.BufferGeometry().setFromPoints(corners);
    geo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]);
    const slope = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x0a0b17, side: THREE.DoubleSide }));
    scene.add(slope);
  }
}
