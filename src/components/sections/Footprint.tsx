"use client";

import type React from "react";
import { useRef } from "react";
import { FOOTPRINT } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  Where Ekam builds, from their deck: the three places set large, one under the other between
  gold hairlines, each line drawing across and its name rising as the section comes up the
  screen; the four kinds of development in small capitals under them. No map: we have no
  site locations from Ekam, only the places. The words come from content/site.ts.
*/
export default function Footprint({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box, undefined, "pass");
  return (
    <section ref={box} id={id} className={styles.footprint} aria-labelledby={`${id}-title`}>
      <div className={styles.footprintHead}>
        <p className={styles.tag}>({FOOTPRINT.tag})</p>
        <h2 id={`${id}-title`}>{FOOTPRINT.title}</h2>
        <p className={styles.footprintLine}>{FOOTPRINT.line}</p>
      </div>
      <ul className={styles.places}>
        {FOOTPRINT.places.map((place, i) => (
          <li key={place} style={{ "--i": i } as React.CSSProperties}>
            <span>{place}</span>
          </li>
        ))}
      </ul>
      <ul className={styles.kinds} aria-label="What we develop">
        {FOOTPRINT.kinds.map((k) => (
          <li key={k}>{k}</li>
        ))}
      </ul>
    </section>
  );
}
