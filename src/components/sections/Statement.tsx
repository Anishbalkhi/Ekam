"use client";

import type React from "react";
import Image from "next/image";
import { useRef } from "react";
import { ABOUT } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

const WORDS = ABOUT.text.split(" ");
const LEAD = ABOUT.lead.split(" ");
/** the small photo set in the sentence after a word, if any */
const chipAfter = (word: string) =>
  ABOUT.inline.find((c) => word.replace(/[^a-z]/gi, "").toLowerCase() === c.after)?.image;

/*
  About the developer, after BCG Building Design's studio page (with one touch of Made Good):
  Ekam's three words are held in the middle of the screen; as you scroll, a photograph slides
  in from the right across them, the words giving way to the left, and settles on the left
  half. Beside it Ekam's own sentence lights up word by word, as if read aloud, with two small
  photos set inside it (after Made Good's "Eight projects in eight parts of London"), then the
  link to the full story. The words and photos come from content/site.ts.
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
        <h2 className={styles.aboutLead} id={`${id}-title`}>
          {LEAD.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </h2>
        <div className={styles.aboutPic}>
          <Image src={ABOUT.image} alt={ABOUT.alt} fill sizes="(max-width: 860px) 92vw, 50vw" />
        </div>
        <div className={styles.aboutWords}>
          <p className={`${styles.tag} eyebrow`}>{ABOUT.tag}</p>
          <p
            className={styles.statementText}
            style={{ "--n": WORDS.length } as React.CSSProperties}
          >
            {WORDS.map((w, i) => {
              const chip = chipAfter(w);
              return (
                <span key={i}>
                  <span className={styles.word} style={{ "--i": i } as React.CSSProperties}>
                    {w}{" "}
                  </span>
                  {chip && (
                    <span
                      className={`${styles.word} ${styles.chip}`}
                      style={{ "--i": i } as React.CSSProperties}
                      aria-hidden="true"
                    >
                      <Image src={chip} alt="" fill sizes="96px" />
                    </span>
                  )}
                </span>
              );
            })}
          </p>
          <a className={`${styles.moreLink} ${styles.statementMore}`} href={ABOUT.more.href}>
            <span>{ABOUT.more.label}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
