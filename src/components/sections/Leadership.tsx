"use client";

import type React from "react";
import Image from "next/image";
import { useRef } from "react";
import { LEADERS, LEADERSHIP } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  The two co-founders, in Ekam's own words: a portrait, the name, the role, the first line of
  their profile, and a link to the full profiles on the About page. Until Ekam sends the
  portraits, each frame shows the person's initials in the logo's lettering (never a stock
  face). The cards rise in one after the other. The words come from content/site.ts.
*/
export default function Leadership({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box, undefined, "pass");
  return (
    <section ref={box} id={id} className={styles.leadership} aria-labelledby={`${id}-title`}>
      <div className={styles.leadershipHead} data-reveal>
        <p className={`${styles.tag} eyebrow`}>{LEADERSHIP.tag}</p>
        <h2 id={`${id}-title`}>{LEADERSHIP.title}</h2>
      </div>
      <ul className={styles.leaders}>
        {LEADERS.map((p, i) => (
          <li key={p.name} className={styles.leader} style={{ "--i": i } as React.CSSProperties}>
            <div className={styles.portrait}>
              {p.photo ? (
                <Image src={p.photo} alt={`${p.name}, ${p.role}`} fill sizes="(max-width: 860px) 90vw, 40vw" />
              ) : (
                <span className={styles.initials} aria-hidden="true">
                  {p.initials}
                </span>
              )}
            </div>
            <div className={styles.leaderWords}>
              <h3>{p.name}</h3>
              <p className={styles.leaderRole}>
                {p.role} <span>{p.focus}</span>
              </p>
              <p className={styles.leaderShort}>{p.short}</p>
            </div>
          </li>
        ))}
      </ul>
      <a className={styles.moreLink} href={LEADERSHIP.more.href}>
        <span>{LEADERSHIP.more.label}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </a>
    </section>
  );
}
