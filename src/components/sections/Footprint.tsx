"use client";

import type React from "react";
import { useRef } from "react";
import { FOOTPRINT } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  Where Ekam builds, as a list of big names (after BCG and Halcyon): each place is a
  full-width row in large type between thin gold rules. The rows slide in one after
  another as the section comes up, and the row nearest the middle of the screen turns
  gold. The four kinds of development run past underneath as a slow ticker.
  Only the places and kinds Ekam gave us: no sites, sizes or dates. All four places
  are in Maharashtra. The words come from content/site.ts.
*/
export default function Footprint({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  const rows = useRef<HTMLOListElement>(null);

  // the row whose middle is closest to the middle of the screen is the lit one
  useScrub(
    box,
    () => {
      const list = rows.current;
      if (!list) return;
      const mid = innerHeight / 2;
      let best: Element | null = null;
      let gap = Infinity;
      for (const row of Array.from(list.children)) {
        const r = row.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - mid);
        if (d < gap) {
          gap = d;
          best = row;
        }
      }
      for (const row of Array.from(list.children)) row.toggleAttribute("data-on", row === best);
    },
    "pass",
  );

  return (
    <section ref={box} id={id} className={styles.footprint} aria-labelledby={`${id}-title`}>
      <div className={styles.footprintHead} data-reveal>
        <p className={`${styles.tag} eyebrow`}>{FOOTPRINT.tag}</p>
        <h2 id={`${id}-title`}>{FOOTPRINT.title}</h2>
        <p className={styles.footprintLine}>{FOOTPRINT.line}</p>
      </div>
      <ol ref={rows} className={styles.placeRows}>
        {FOOTPRINT.places.map((place, i) => (
          <li key={place} className={styles.placeRow} style={{ "--i": i } as React.CSSProperties}>
            <span className={styles.placeName}>{place}</span>
            <span className={styles.placeState}>Maharashtra</span>
          </li>
        ))}
      </ol>
      <div className={styles.kindsTicker} aria-label="What we develop">
        {[0, 1].map((copy) => (
          <ul key={copy} className={styles.kindsRun} aria-hidden={copy === 1 || undefined}>
            {[...FOOTPRINT.kinds, ...FOOTPRINT.kinds].map((k, j) => (
              <li key={j}>{k}</li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
