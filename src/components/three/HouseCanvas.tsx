"use client";

import { useEffect, useRef } from "react";
import { task, mark, when } from "@/lib/boot";
import { roomyDevice } from "@/lib/device";
import type { HouseStage } from "./houseStage";
import styles from "./canvas.module.css";

/*
  Mounts the 3D house inside the hero. three.js is loaded on its own, after the
  page is interactive. If WebGL is not available the hero is marked data-no3d
  and shows a flat still instead.

  On a device short of memory (see lib/device.ts), once the visitor is more
  than two screens past the hero, the house is put away (section 3 draws its
  own copy, and two at once would double what the graphics chip holds); the
  still stands in, and the house is drawn again, already settled where the
  page is scrolled to, as the visitor comes back within two screens.
  Elsewhere it stays, stopped while off screen, so coming back costs nothing.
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
    let builds = 0;
    const roomy = roomyDevice();
    const firstFrame = task(); // the walk-through drawn for the first time

    const fallBack = () => {
      if (cancelled) return;
      section?.setAttribute("data-no3d", "");
      firstFrame();
      mark("scene"); // let the intro finish anyway
    };

    let starting = false;
    const start = () => import("./houseStage").then(({ createHouseStage }) => {
      starting = false;
      if (cancelled || stage) return;
      if (!section) return fallBack();
      try {
        stage = createHouseStage(el, {
          section,
          reduceMotion,
          settled: builds++ > 0,
          onReady: () => {
            /* the loading screen or the rescue line in app/layout.tsx may have given up on a slow line */
            section.removeAttribute("data-no3d");
            section.removeAttribute("data-still");
            firstFrame();
            mark("scene");
          },
          onFail: fallBack,
        });
        /* the camera settles in as the loading screen leaves */
        stopWaiting();
        stopWaiting = when("reveal", () => stage?.open());
      } catch {
        fallBack();
      }
    }, fallBack);
    starting = true;
    void start();

    const near = new IntersectionObserver(
      (entries) => {
        const close = entries[entries.length - 1].isIntersecting;
        if (!close && stage && !roomy) {
          section?.setAttribute("data-still", "");
          stage.dispose();
          stage = undefined;
        } else if (close && !stage && !starting && !section?.hasAttribute("data-no3d")) {
          starting = true;
          void start();
        }
      },
      { rootMargin: "200% 0px" },
    );
    if (section) near.observe(section);

    return () => {
      cancelled = true;
      firstFrame();
      near.disconnect();
      stopWaiting();
      stage?.dispose();
    };
  }, []);

  return (
    <div
      ref={host}
      className={styles.host}
      role="img"
      aria-label="A 3D picture of a dark timber and glass house in morning light. Scrolling walks the view from the garden into the lounge, the kitchen and the suite."
    />
  );
}
