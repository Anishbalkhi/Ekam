import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import MATERIALS from "../../../model/materials.json";
import { task } from "@/lib/boot";

/*
  Fetches what model/build.sh made: the model and its pictures, all in public/house.
*/

export type Surface = {
  tex?: string;
  tint?: string;
  gain?: number;
  color?: string;
  rough?: number;
  roughTex?: boolean;
  bump?: number;
  metal?: number;
  fit?: boolean;
  twoSided?: boolean;
  glow?: string;
  power?: number;
  vertex?: boolean;
  sheer?: boolean;
  glass?: boolean;
};
export const SURFACES = MATERIALS as Record<string, Surface>;

export type Kit = {
  meshes: Map<string, THREE.Mesh>;
  picture: (name: string) => THREE.Texture;
  dispose: () => void;
};

const AT = "/house/";
/* these hold numbers rather than colours */
const isData = (name: string) => /_(n|r)$/.test(name) || name.startsWith("light_");

function names() {
  const all = new Set(["light_in", "light_out", "light_goods", "light_ground", "strip_front", "strip_rest", "dome", "twigs", "grass", "ground_c", "gravel_c"]);
  for (const s of Object.values(SURFACES)) {
    if (!s.tex) continue;
    all.add(s.tex + "_c");
    if (s.bump) all.add(s.tex + "_n");
    if (s.roughTex) all.add(s.tex + "_r");
  }
  return [...all];
}

export async function loadHouse(renderer: THREE.WebGLRenderer): Promise<Kit> {
  const bitmaps = new THREE.ImageBitmapLoader();
  bitmaps.setOptions({ premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const draco = new DRACOLoader().setDecoderPath("/draco/").setDecoderConfig({ type: "wasm" });
  const gltf = new GLTFLoader().setDRACOLoader(draco);
  const sharpness = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const pictures = new Map<string, THREE.Texture>();
  const one = async (name: string) => {
    const over = task();
    const t = new THREE.Texture(await bitmaps.loadAsync(AT + name + ".webp").finally(over));
    t.flipY = false; // rows run from the top, the way the model's own layout does
    t.colorSpace = isData(name) ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    /* every picture keeps smaller copies for surfaces seen from afar: reading a big one at full size is slow on a laptop's graphics chip */
    if (name.startsWith("light_")) t.channel = name === "light_ground" ? 0 : 1;
    else if (!name.startsWith("strip_") && name !== "dome") {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = sharpness;
    }
    t.needsUpdate = true;
    pictures.set(name, t);
  };

  try {
    const modelDone = task();
    const [model] = await Promise.all([gltf.loadAsync(AT + "house.glb").finally(modelDone), ...names().map(one)]);
    const meshes = new Map<string, THREE.Mesh>();
    model.scene.updateMatrixWorld(true);
    model.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) meshes.set(m.name, m);
    });
    return {
      meshes,
      picture: (name) => {
        const t = pictures.get(name);
        if (!t) throw new Error("no picture called " + name);
        return t;
      },
      dispose() {
        for (const t of pictures.values()) {
          (t.image as ImageBitmap | undefined)?.close?.();
          t.dispose();
        }
        for (const m of meshes.values()) m.geometry.dispose();
      },
    };
  } finally {
    draco.dispose();
  }
}
