"use client";

import { useEffect, useRef } from "react";
import { mark } from "@/lib/boot";
import type { HeroStage } from "./ringStage";
import styles from "./canvas.module.css";

/*
  Mounts the 3D building inside the hero. three.js is loaded on its own, after
  the page is interactive. The hero marks its 3:2 frame with data-stage-frame;
  if WebGL is not available the hero falls back to a flat dark shape.
*/
export default function RingCanvas() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const section = el.closest<HTMLElement>("section");
    const frame = section?.querySelector<HTMLElement>("[data-stage-frame]");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let stage: HeroStage | undefined;

    const fallBack = () => {
      if (cancelled) return;
      section?.setAttribute("data-no3d", "");
      mark("scene"); // let the intro finish anyway
    };

    import("./ringStage").then(({ createHeroStage }) => {
      if (cancelled) return;
      if (!frame) return fallBack();
      try {
        stage = createHeroStage(el, { stage: frame, reduceMotion, onReady: () => mark("scene") });
      } catch {
        fallBack();
      }
    }, fallBack);

    return () => {
      cancelled = true;
      stage?.dispose();
    };
  }, []);

  return <div ref={host} className={styles.host} aria-hidden="true" />;
}
