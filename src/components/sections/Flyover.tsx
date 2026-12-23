"use client";

import { useEffect, useRef } from "react";
import type { FlyStage } from "@/components/three/flyStage";
import styles from "./Flyover.module.css";

/*
  Section 3: the flight over the house.

  After the rooms, the camera goes up over the roof and looks straight down
  through drifting mist, then tips forward while white lines draw along the
  house's edges, comes down, and goes round the outside one side at a time
  (see three/flyStage.ts). Bottom left, a few words for each view.

  three.js and the house are only fetched as the section comes near, so they
  never hold up the top of the page. The words are a draft.
*/

const VIEW_WORDS: { id: string; head: [string, string]; text: string }[] = [
  { id: "above", head: ["From", "above"], text: "The house and its land, seen whole." },
  { id: "front", head: ["The", "front"], text: "Timber and glass under one long roof, and a path straight to the door." },
  { id: "side", head: ["The", "far end"], text: "The tall block holds the suite, set apart from the living rooms." },
  { id: "back", head: ["The", "back"], text: "Timber walls and one high window: the quiet side of the house." },
  { id: "garden", head: ["The", "glass end"], text: "The lounge is glass on three sides, and the deck steps down to the garden." },
];

export default function Flyover() {
  const section = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = section.current;
    const mount = host.current;
    if (!el || !mount) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stage: FlyStage | undefined;
    let cancelled = false;

    const start = () => {
      import("@/components/three/flyStage").then(
        ({ createFlyStage }) => {
          if (cancelled) return;
          try {
            stage = createFlyStage(mount, {
              section: el,
              reduceMotion,
              onReady: () => el.setAttribute("data-ready", ""),
              onFail: () => el.setAttribute("data-no3d", ""),
            });
          } catch {
            el.setAttribute("data-no3d", "");
          }
        },
        () => el.setAttribute("data-no3d", ""),
      );
    };

    /* start fetching when the section is a screen and a half away */
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        start();
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(el);

    return () => {
      cancelled = true;
      near.disconnect();
      stage?.dispose();
    };
  }, []);

  return (
    <section ref={section} id="outside" className={styles.fly} aria-label="The house from outside" data-view="above">
      <div className={styles.pin}>
        <div
          ref={host}
          className={styles.canvas}
          role="img"
          aria-label="A 3D picture of the house seen from above, then from the front, the far end, the back and the glass end as the page scrolls."
        />
        <div className={styles.mist} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className={styles.shade} aria-hidden="true" />
        <div className={styles.words}>
          {VIEW_WORDS.map((v) => (
            <div key={v.id} className={styles.view} data-for={v.id}>
              <h2 className={styles.head}>
                <span>{v.head[0]}</span>
                <span>{v.head[1]}</span>
              </h2>
              <p className={styles.text}>{v.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
