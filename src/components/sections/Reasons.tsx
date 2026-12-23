"use client";

import Image from "next/image";
import { useRef } from "react";
import { BRAND, REASONS } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  Reasons, after Era Residence: over a picture of the home a great paper dome
  rises from the foot of the screen with the title set along its curve, the
  words turning a little as you scroll; under the dome, the reasons. The
  picture is best the view the section before ends on, so the two meet
  without a cut. The words and picture come from content/site.ts.
*/
const NUMERALS = ["I", "II", "III", "IV", "V", "VI"];

export default function Reasons({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box);
  const arc = `${id}-arc`;
  return (
    <section
      ref={box}
      id={id}
      className={styles.reasons}
      aria-labelledby={`${id}-title`}
    >
      <div className={styles.reasonsPic}>
        <div className={styles.reasonsFill}>
          <Image src={REASONS.image} alt="" fill sizes="100vw" />
        </div>
      </div>
      <div className={styles.dome}>
        <svg className={styles.arc} viewBox="0 0 1000 300" aria-hidden="true">
          <path id={arc} d="M 120 290 A 420 420 0 0 1 880 290" fill="none" />
          <text>
            <textPath href={`#${arc}`} startOffset="50%" textAnchor="middle">
              {REASONS.title}
            </textPath>
          </text>
        </svg>
        <h2 id={`${id}-title`} className={styles.hide}>
          {REASONS.title}
        </h2>
        <div className={styles.seal}>
          <Image
            className={styles.domeMark}
            src={BRAND.mark}
            alt=""
            width={56}
            height={56}
          />
        </div>
        <ol className={styles.reasonList}>
          {REASONS.items.map((r, i) => (
            <li key={r.title}>
              <span>{NUMERALS[i]}</span>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
