"use client";

import Image from "next/image";
import { useRef } from "react";
import { goToStep, useStage } from "@/lib/useStage";
import styles from "./After.module.css";

/*
  Section 4: five things in the house, one at a time. A list on one side, a
  framed picture on the other; scrolling moves down the list and the picture
  changes with it. Picking a line scrolls to it.
*/
const THINGS = [
  { name: "Timber overhead", text: "Warm oak boards run across every ceiling, with small lights set into them.", pic: "/rooms/doors.webp", alt: "Looking in through the glass doors at the oak ceiling, the lounge and the kitchen beyond." },
  { name: "Glass on two sides", text: "The lounge opens to the garden on two sides, so the evening comes inside.", pic: "/rooms/lounge.webp", alt: "The lounge, with tall windows onto the garden and the hills." },
  { name: "A fire to gather round", text: "A wood stove in the corner, and the sofas drawn up to it.", pic: "/rooms/fire.webp", at: "12% 50%", alt: "A wood stove burning in the corner of the lounge, sofas around a low table." },
  { name: "A window along the worktop", text: "The kitchen window runs the length of the counter, so you cook facing the trees.", pic: "/rooms/kitchen-window.webp", alt: "The kitchen, with a long low window over the worktop and a table for six." },
  { name: "The hills from your bed", text: "In the suite, one wide window frames the hills, with the bath beside it.", pic: "/rooms/suite.webp", alt: "The suite: a low bed and a wide window onto the hills at dusk." },
];

export default function Details() {
  const ref = useRef<HTMLElement>(null);
  useStage(ref, THINGS.length);

  return (
    <section ref={ref} className={styles.details} data-step="0" aria-labelledby="details-title">
      <div className={styles.stick}>
        <div className={styles.detailsHead}>
          <p className={styles.eyebrow}>
            <span>03</span> In the house
          </p>
          <h2 id="details-title">
            Five things <i>you notice first</i>
          </h2>
        </div>

        <ol className={styles.things}>
          {THINGS.map((t, i) => (
            <li key={t.name} data-i={i}>
              <button type="button" onClick={() => ref.current && goToStep(ref.current, i, THINGS.length)}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <b>{t.name}</b>
              </button>
              <p>{t.text}</p>
            </li>
          ))}
        </ol>

        <div className={styles.frame}>
          {THINGS.map((t, i) => (
            <div key={t.pic} className={styles.framePic} data-i={i}>
              <Image src={t.pic} alt={t.alt} fill sizes="(max-width: 760px) 92vw, 46vw" style={{ objectPosition: (t as { at?: string }).at }} />
            </div>
          ))}
          <p className={styles.frameCount} aria-hidden="true">
            {THINGS.map((t, i) => (
              <span key={t.name} data-i={i}>
                {String(i + 1).padStart(2, "0")}
              </span>
            ))}
            <i>/ {String(THINGS.length).padStart(2, "0")}</i>
          </p>
        </div>
      </div>
    </section>
  );
}
