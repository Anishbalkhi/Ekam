"use client";

import { useEffect, useRef } from "react";
import { mark, when } from "@/lib/boot";
import type { HouseStage } from "./houseStage";
import styles from "./canvas.module.css";

/*
  Mounts the 3D house inside the hero. three.js is loaded on its own, after the
  page is interactive. If WebGL is not available the hero is marked data-no3d
  and shows a flat still instead.
*/
export default function HouseCanvas() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const section = el.closest<HTMLElement>("section");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let stage: HouseStage | undefined;
    let stopWaiting = () => {};

    const fallBack = () => {
      if (cancelled) return;
      section?.setAttribute("data-no3d", "");
      mark("scene"); // let the intro finish anyway
    };

    import("./houseStage").then(({ createHouseStage }) => {
      if (cancelled) return;
      if (!section) return fallBack();
      try {
        stage = createHouseStage(el, {
          section,
          reduceMotion,
          onReady: () => {
            /* the loading screen or the rescue line in app/layout.tsx may have given up on a slow line */
            section.removeAttribute("data-no3d");
            section.removeAttribute("data-still");
            mark("scene");
          },
          onFail: fallBack,
        });
        /* the camera settles in as the loading screen leaves */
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

  return (
    <div
      ref={host}
      className={styles.host}
      role="img"
      aria-label="A 3D picture of a dark timber and glass house at dusk. Scrolling walks the view from the garden into the lounge, the kitchen and the suite."
    />
  );
}
