"use client";

import type React from "react";
import Image from "next/image";
import { useRef } from "react";
import { ABOUT } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

const WORDS = ABOUT.text.split(" ");

/*
  About the developer, after Realevate's About page: a few lines set large on
  the paper, and under them a small picture that grows, as you scroll, until
  it fills the screen. As the section rises in, the words light up one by
  one, as if read aloud; then they lift away and the picture opens, its
  rounded corners squaring as it reaches the edges. The words and picture
  come from content/site.ts.
*/
export default function Statement({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box);
  return (
    <section
      ref={box}
      id={id}
      className={`${styles.statement} ${styles.rise}`}
      aria-labelledby={`${id}-title`}
    >
      <div className={styles.stick}>
        <div className={styles.statementWords}>
          <p className={styles.tag} id={`${id}-title`}>
            ({ABOUT.tag})
          </p>
          <p
            className={styles.statementText}
            style={{ "--n": WORDS.length } as React.CSSProperties}
          >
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
          <a
            className={`${styles.moreLink} ${styles.statementMore}`}
            href={ABOUT.more.href}
          >
            {ABOUT.more.label}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
        <div className={styles.grow}>
          <Image src={ABOUT.image} alt={ABOUT.alt} fill sizes="100vw" />
        </div>
      </div>
    </section>
  );
}
