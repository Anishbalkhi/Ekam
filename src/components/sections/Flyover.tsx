"use client";

import { useEffect, useRef } from "react";
import type { ViewId } from "@/components/three/flyPath";
import type { FlyStage } from "@/components/three/flyStage";
import { roomyDevice } from "@/lib/device";
import styles from "./Flyover.module.css";

/*
  Section 3: the flight over the house.

  After the rooms, the camera comes up out of low cloud and looks down on the
  roof, turns and sinks to the roof terrace, comes down, goes round the
  outside one side at a time, and comes to rest on the house's front corner
  (see three/flyStage.ts and three/flyPath.ts).
  Bottom left, two big words and a line for the view on screen.

  three.js and the house are fetched only as the section comes within a screen
  and a half, and put away again once it is further off than that, so the page
  never holds two 3D houses at once (section 1 puts its own away the same way).
  Until the first picture is drawn, a still of the view from above stands in.
  The words are a draft.
*/

const VIEW_WORDS: { id: ViewId; head: [string, string]; text: string }[] = [
  { id: "above", head: ["Roof", "Line"], text: "The house, its path and its garden, seen whole from above." },
  { id: "terrace", head: ["Roof", "Terrace"], text: "A teak deck with two chairs and a table, planters along a steel rail." },
  { id: "front", head: ["Glass", "Front"], text: "Timber and glass under one long roof, and a path straight to the door." },
  { id: "side", head: ["Tall", "Block"], text: "The suite has a block of its own, set apart from the living rooms." },
  { id: "back", head: ["Quiet", "Side"], text: "Timber walls and two windows: the calm side of the house." },
  { id: "glass", head: ["Open", "Corner"], text: "The lounge is glass on three sides, and the deck steps down to the garden." },
  { id: "dusk", head: ["Last", "Light"], text: "The front corner at dusk, every room lit and the terrace above." },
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
    let starting = false;
    const roomy = roomyDevice();

    const start = () => {
      starting = true;
      import("@/components/three/flyStage").then(
        ({ createFlyStage }) => {
          starting = false;
          if (cancelled || stage) return;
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

    /* draw the house when the section is within a screen and a half; on a device short of memory, put it away when it is further off */
    const near = new IntersectionObserver(
      (entries) => {
        const close = entries[entries.length - 1].isIntersecting;
        if (close && !stage && !starting && !el.hasAttribute("data-no3d")) start();
        else if (!close && stage && !roomy) {
          stage.dispose();
          stage = undefined;
          el.removeAttribute("data-ready");
        }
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
          aria-label="A 3D picture of the house seen from above, then its roof terrace, the front, the tall block's end, the back and the glass end, and last its front corner at dusk, as the page scrolls."
        />
        <div className={styles.veil} data-follow aria-hidden="true" />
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
