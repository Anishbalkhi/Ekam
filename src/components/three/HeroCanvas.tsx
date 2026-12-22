"use client";

import { useEffect, useRef } from "react";
import { mark, when } from "@/lib/boot";
import type { GateStage } from "./gateStage";
import styles from "./canvas.module.css";

/*
  Mounts the 3D gate inside the hero. three.js is loaded on its own, after the
  page is interactive. If WebGL is not available the hero is marked data-no3d
  and shows a flat drawing of the gate instead.
*/
export default function HeroCanvas() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const section = el.closest<HTMLElement>("section");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let stage: GateStage | undefined;
    let stopWaiting = () => {};

    const fallBack = () => {
      if (cancelled) return;
      section?.setAttribute("data-no3d", "");
      mark("scene"); // let the intro finish anyway
    };

    import("./gateStage").then(({ createGateStage }) => {
      if (cancelled) return;
      if (!section) return fallBack();
      try {
        stage = createGateStage(el, { section, reduceMotion, onReady: () => mark("scene") });
        /* the doors open as the loading screen leaves */
        stopWaiting = when("reveal", () => stage?.open());
      } catch {
        fallBack();
      }
    }, fallBack);

    return () => {
      cancelled = true;
      stopWaiting();
      stage?.dispose();
    };
  }, []);

  return <div ref={host} className={styles.host} aria-hidden="true" />;
}
