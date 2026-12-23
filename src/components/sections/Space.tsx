"use client";

import type React from "react";
import Image from "next/image";
import { useRef } from "react";
import { CLOSING } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  The last word, after Era Residence's "The space to live in": a picture
  fills the screen, and as you scroll a great paper dome rises from below
  over it, the words standing inside it, the last of them in the script
  hand: the lines arrive one after another behind the dome, and the script
  words are written in from left to right as it settles. Then the footer. The words and picture come from content/site.ts.
*/
export default function Space({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box);
  return (
    <section
      ref={box}
      id={id}
      className={styles.space}
      aria-labelledby={`${id}-title`}
    >
      <div className={styles.stick}>
        <div className={styles.spacePic}>
          <Image src={CLOSING.image} alt={CLOSING.alt} fill sizes="100vw" />
        </div>
        <div className={styles.spaceDome}>
          <h2 id={`${id}-title`}>
            {CLOSING.lines.map((l, i) => (
              <span key={l} style={{ "--i": i + 1 } as React.CSSProperties}>
                {l}
              </span>
            ))}
            <em>{CLOSING.script}</em>
          </h2>
        </div>
      </div>
    </section>
  );
}
