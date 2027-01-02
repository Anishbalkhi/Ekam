"use client";

import { useEffect, useRef } from "react";
import { roomyDevice } from "@/lib/device";
import type { TowerStage } from "./towerStage";

/*
  Mounts the tower (three/towerStage.ts) in the first screen. three.js loads on its own after the page.
  The section gets data-ready once the first frame is drawn (the still under it then fades out), or
  data-no3d when the tower is not drawn: no WebGL, the model fails to load, the visitor asks for reduced motion or
  less data, or the connection is slow. Then the still of the tower stays and the section is one screen tall.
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
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const force = new URLSearchParams(location.search).has("3d"); // ?3d: draw the tower even on a slow connection (for testing)
    if (!force && (net?.saveData || /(^|-)2g|3g/.test(net?.effectiveType ?? ""))) return fail();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return fail();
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
