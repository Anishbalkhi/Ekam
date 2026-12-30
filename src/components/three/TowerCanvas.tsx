"use client";

import { useEffect, useRef } from "react";
import { roomyDevice } from "@/lib/device";
import type { TowerStage } from "./towerStage";

/*
  Mounts the tower (three/towerStage.ts) in the first screen. three.js loads on its own after the page.
  The section gets data-ready once the first frame is drawn (the photograph under it then fades out), or
  data-no3d when WebGL is missing or the model fails to load (the photograph stays and the section is one
  screen tall).
*/
export default function TowerCanvas({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    const section = el?.closest<HTMLElement>("section");
    if (!el || !section) return;
    let stage: TowerStage | undefined;
    let cancelled = false;
    const fail = () => {
      if (cancelled) return;
      stage?.dispose();
      stage = undefined;
      section.setAttribute("data-no3d", "");
    };
    const probe = document.createElement("canvas");
    if (!(probe.getContext("webgl2") || probe.getContext("webgl"))) return fail();
    import("./towerStage").then(({ createTowerStage }) => {
      if (cancelled) return;
      try {
        stage = createTowerStage(el, {
          section,
          reduceMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          roomy: roomyDevice(),
          onReady: () => section.setAttribute("data-ready", ""),
          onFail: fail,
        });
      } catch {
        fail();
      }
    }, fail);
    return () => {
      cancelled = true;
      stage?.dispose();
    };
  }, []);

  return <div ref={host} className={className} aria-hidden="true" />;
}
