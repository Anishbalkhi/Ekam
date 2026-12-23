"use client";

import Image from "next/image";
import { useRef } from "react";
import { useStage } from "@/lib/useStage";
import styles from "./After.module.css";

/*
  Section 6, the last before the footer: a small framed picture of the house
  grows until it fills the screen, and the invitation to visit appears on it.
*/
export default function Visit() {
  const ref = useRef<HTMLElement>(null);
  useStage(ref, 5);

  return (
    <section ref={ref} className={styles.visit} aria-labelledby="visit-title">
      <div className={styles.stick}>
        <div className={styles.grow}>
          <Image src="/rooms/house-near.webp" alt="" fill sizes="100vw" />
        </div>
        <div className={styles.visitText}>
          <p className={styles.eyebrow}>
            <span>05</span> See it for yourself
          </p>
          <h2 id="visit-title">
            Come and <i>stand in it.</i>
          </h2>
          <p>See the house in person, at the hour it was made for.</p>
          <a className={styles.visitGo} href="#contact">
            Book a visit
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
