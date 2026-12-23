"use client";

import Image from "next/image";
import { useRef } from "react";
import { useStage } from "@/lib/useStage";
import styles from "./After.module.css";

/*
  Section 3: what the name means to the house. One paragraph, set large, whose
  words light up one after another as the visitor scrolls, with two small
  pictures drifting past on either side.
*/
const WORDS =
  "Ekam means one. We think a home should feel like one thing: the light, the timber, the glass and the view, worked out together, so nothing in it feels added on. Walk in at dusk and it should simply feel like yours.".split(
    " ",
  );

export default function Story() {
  const ref = useRef<HTMLElement>(null);
  useStage(ref);

  return (
    <section ref={ref} className={styles.story} aria-labelledby="story-title" style={{ "--n": WORDS.length } as React.CSSProperties}>
      <div className={styles.stick}>
        <div className={`${styles.drift} ${styles.driftA}`}>
          <Image src="/rooms/lounge.webp" alt="" fill sizes="(max-width: 760px) 40vw, 22vw" />
        </div>
        <div className={`${styles.drift} ${styles.driftB}`}>
          <Image src="/rooms/suite-bath.webp" alt="" fill sizes="(max-width: 760px) 40vw, 18vw" />
        </div>

        <div className={styles.storyText}>
          <p className={styles.eyebrow}>
            <span>02</span> The idea
          </p>
          <h2 id="story-title">
            {WORDS.map((w, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties}>
                {w}{" "}
              </span>
            ))}
          </h2>
        </div>
      </div>
    </section>
  );
}
