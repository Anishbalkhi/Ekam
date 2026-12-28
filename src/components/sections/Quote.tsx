"use client";

import type React from "react";
import Image from "next/image";
import { useRef } from "react";
import { BRAND, QUOTE, STRIP } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

const WORDS = `“${QUOTE.text}”`.split(" ");

/*
  After Realevate and Era Residence: a small photograph that opens from its middle,
  then one line set as a large centred quotation, then a strip of labelled photographs of homes, one even row sliding
  sideways with the scroll, each drifting a little inside its frame. The
  quotation lights up word by word as it comes up the screen. With no
  photographs in STRIP, only the quotation shows.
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
      <div className={styles.quotePic} aria-hidden="true">
        <Image src={QUOTE.image} alt="" fill sizes="140px" />
      </div>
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
      {STRIP.length > 0 && (
        <div className={styles.stripView} aria-hidden="true">
          <ul className={styles.strip}>
            {STRIP.map((s) => (
              <li
                key={s.image}
                className={
                  s.tall
                    ? `${styles.stripPic} ${styles.stripTall}`
                    : styles.stripPic
                }
              >
                <div className={styles.stripFrame}>
                  <Image
                    src={s.image}
                    alt=""
                    fill
                    sizes="(max-width: 860px) 80vw, 40vw"
                  />
                </div>
                <p>{s.label}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
