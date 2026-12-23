"use client";

import Image from "next/image";
import { useRef } from "react";
import { useStage } from "@/lib/useStage";
import styles from "./After.module.css";

/*
  Section 5: an arch, after the one in the Ekam logo, drawn as one line while
  the visitor scrolls. Once it is drawn, the house appears inside it.
*/
/* the arch, stroke by stroke in the order it is drawn: steps, the two pillars and their caps, the arch, the keystone, the star above */
const STROKES = [
  "M20 505 H380",
  "M40 490 H360",
  "M60 475 H340",
  "M80 475 V230 M120 475 V230",
  "M280 475 V230 M320 475 V230",
  "M72 230 H128 M72 216 H128 M272 230 H328 M272 216 H328",
  "M100 216 A100 100 0 0 1 300 216",
  "M120 230 A80 80 0 0 1 280 230",
  "M186 112 L200 98 L214 112 L208 132 H192 Z",
  "M200 40 L204 54 L218 58 L204 62 L200 76 L196 62 L182 58 L196 54 Z",
];

export default function Line() {
  const ref = useRef<HTMLElement>(null);
  useStage(ref);

  return (
    <section ref={ref} className={styles.line} aria-labelledby="line-title">
      <div className={styles.stick}>
        <div className={styles.lineText}>
          <p className={styles.eyebrow}>
            <span>04</span> How it begins
          </p>
          <h2 id="line-title">
            It starts with <i>one line.</i>
          </h2>
          <p className={styles.lineAfter}>And it ends at a door you can open.</p>
        </div>

        <div className={styles.arch}>
          <div className={styles.archPic}>
            <Image src="/rooms/doors.webp" alt="Through an arch: the glass doors of the house, open onto the lounge and the kitchen." fill sizes="(max-width: 760px) 80vw, 36vw" />
          </div>
          <svg viewBox="0 0 400 520" aria-hidden="true">
            {STROKES.map((d, k) => (
              <path key={k} d={d} pathLength={1} style={{ "--k": k } as React.CSSProperties} />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
