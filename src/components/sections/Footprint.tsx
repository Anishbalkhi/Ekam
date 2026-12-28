"use client";

import type React from "react";
import { useRef } from "react";
import { FOOTPRINT } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  Where Ekam builds, after Era Residence's "The coast you wanted": one hand-drawn gold line
  runs across the page and draws itself as you scroll, and each place appears as the line
  reaches it: Panvel, the Navi Mumbai periphery, Ahilyanagar. A route, not a map: we have
  no site locations from Ekam, only the places. On a phone the line runs down the screen
  instead. The four kinds of development sit under it. The words come from content/site.ts.

  Each stop is where a curve of the line ends, so the dots sit on it exactly:
  across, at x 150, 500, 850 of 1000; down, at y 150, 500, 850 of 1000.
*/
const ACROSS = "M0 140 C60 150 100 110 150 120 C260 140 380 70 500 110 C600 140 740 150 850 100 C910 75 960 90 1000 85";
const DOWN = "M70 0 C60 60 40 110 50 150 C70 270 110 380 80 500 C55 600 30 740 45 850 C55 920 60 960 58 1000";
const STOPS = [
  { x: 15, y: 60, vx: 25, vy: 15 },
  { x: 50, y: 55, vx: 40, vy: 50 },
  { x: 85, y: 50, vx: 22.5, vy: 85 },
];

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
      <div className={styles.route}>
        <svg className={styles.routeAcross} viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <path className={styles.routeGuide} d={ACROSS} />
          <path className={styles.routeLine} d={ACROSS} pathLength={1} />
        </svg>
        <svg className={styles.routeDown} viewBox="0 0 200 1000" preserveAspectRatio="none" aria-hidden="true">
          <path className={styles.routeGuide} d={DOWN} />
          <path className={styles.routeLine} d={DOWN} pathLength={1} />
        </svg>
        <ul className={styles.stops}>
          {FOOTPRINT.places.map((place, i) => {
            const s = STOPS[i % STOPS.length];
            return (
              <li
                key={place}
                style={
                  {
                    "--x": `${s.x}%`,
                    "--y": `${s.y}%`,
                    "--vx": `${s.vx}%`,
                    "--vy": `${s.vy}%`,
                    "--at": s.x / 100 - 0.03,
                  } as React.CSSProperties
                }
              >
                <span className={styles.stopName}>{place}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <ul className={styles.kinds} aria-label="What we develop">
        {FOOTPRINT.kinds.map((k) => (
          <li key={k}>{k}</li>
        ))}
      </ul>
    </section>
  );
}
