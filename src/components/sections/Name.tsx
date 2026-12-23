"use client";

import Image from "next/image";
import { useRef } from "react";
import { useStage } from "@/lib/useStage";
import styles from "./After.module.css";

/*
  Section 2, after the walk-through: the name. "One" and "home" stand apart on
  a dark ground; scrolling opens a picture of the house between them until it
  fills the screen, and the two words slide off its edges.
*/
export default function Name() {
  const ref = useRef<HTMLElement>(null);
  useStage(ref);

  return (
    <section ref={ref} className={styles.name} aria-labelledby="name-title">
      <div className={styles.stick}>
        <p className={styles.eyebrow}>
          <span>Ekam</span> Sanskrit for one
        </p>

        <div className={styles.opening}>
          <Image src="/rooms/house-dusk.webp" alt="The house at dusk, lit from inside, with the hills behind it." fill sizes="100vw" />
        </div>

        <h2 id="name-title" className={styles.pair}>
          <span>One</span>
          <span>home</span>
        </h2>

        <p className={styles.caption}>
          Every room you just walked through, <br />
          made as one house.
        </p>
      </div>
    </section>
  );
}
