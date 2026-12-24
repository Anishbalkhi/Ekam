"use client";

import { useEffect, useRef } from "react";
import type { ViewId } from "@/components/three/flyPath";
import type { FlyStage } from "@/components/three/flyStage";
import { roomyDevice } from "@/lib/device";
import { task, when } from "@/lib/boot";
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
  { id: "above", head: ["Roof", "Line"], text: "Every plot is studied from above first: the sun, the trees and the way to the door." },
  { id: "terrace", head: ["Roof", "Terrace"], text: "Outdoor rooms on the roof, so the sky becomes part of the home." },
  { id: "front", head: ["Glass", "Front"], text: "Clean lines of timber and glass that give each home a calm presence." },
  { id: "side", head: ["Private", "Wing"], text: "Private rooms set apart from living spaces, so the home works for every age." },
  { id: "back", head: ["Quiet", "Side"], text: "Closed where neighbours are near, open where the view is." },
  { id: "glass", head: ["Open", "Corner"], text: "Living spaces that open fully to the garden, so inside and out become one." },
  { id: "dusk", head: ["Last", "Light"], text: "Lit to welcome you home, with warm light inside and out after dark." },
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
    /* on a device with the memory to keep it, set the flight up while the loading screen is still showing,
       so its set-up never falls in the visitor's scroll; the loader waits for it */
    const warmed = roomy ? task() : () => {};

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
              onWarm: warmed,
              onFail: () => {
                warmed();
                el.setAttribute("data-no3d", "");
              },
            });
          } catch {
            warmed();
            el.setAttribute("data-no3d", "");
          }
        },
        () => {
          warmed();
          el.setAttribute("data-no3d", "");
        },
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
    const stopEarly = roomy
      ? when("scene", () => {
          if (!stage && !starting && !el.hasAttribute("data-no3d")) start();
        })
      : () => {};

    return () => {
      cancelled = true;
      warmed();
      stopEarly();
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
