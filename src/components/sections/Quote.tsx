"use client";

import type React from "react";
import Image from "next/image";
import { useRef } from "react";
import { BRAND, QUOTE, STRIP } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

const WORDS = `“${QUOTE.text}”`.split(" ");

/*
  After Realevate and Era Residence: one line set as a large centred
  quotation, then a strip of photographs of homes sliding sideways with the
  scroll, each drifting a little inside its frame. The
  quotation lights up word by word as it comes up the screen.
  The words and photographs come from content/site.ts.
*/
export default function Quote({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box, undefined, "pass");
  return (
    <section
      ref={box}
      id={id}
      className={styles.quote}
      aria-label={`What ${BRAND.short} believes`}
    >
      <blockquote className={styles.quoteText}>
        <p style={{ "--n": WORDS.length } as React.CSSProperties}>
          {WORDS.map((w, i) => (
            <span
              key={i}
              className={styles.word}
              style={{ "--i": i } as React.CSSProperties}
            >
              {w}{" "}
            </span>
          ))}
        </p>
        <footer>{BRAND.full}</footer>
      </blockquote>
      <div className={styles.strip} aria-hidden="true">
        {STRIP.map((s) => (
          <div
            key={s.image}
            className={
              s.wide
                ? `${styles.stripPic} ${styles.stripWide}`
                : styles.stripPic
            }
          >
            <Image
              src={s.image}
              alt=""
              fill
              sizes="(max-width: 860px) 70vw, 30vw"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
