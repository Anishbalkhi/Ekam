"use client";

import type React from "react";
import { Fragment, useRef } from "react";
import { BRAND, QUOTE } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

const WORDS = `“${QUOTE.text}”`.split(" ");

/*
  After Realevate: one line set as a large centred quotation, then the name
  in very large letters running across the screen, moved by the scroll. The
  quotation lights up word by word as it comes up the screen.
  The words come from content/site.ts.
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
      <p className={styles.giant} aria-hidden="true">
        {[0, 1, 2].map((n) => (
          <Fragment key={n}>
            {n > 0 && <i />}
            <span>{BRAND.short}</span>
          </Fragment>
        ))}
      </p>
    </section>
  );
}
