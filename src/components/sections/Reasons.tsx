"use client";

import Image from "next/image";
import { useRef } from "react";
import { REASONS } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Values.module.css";

/*
  Ekam's four values as one pinned panel (after Elyse's "Exclusive features", one of the user's Awwwards
  references; replaced the side-to-side rows on 29 Dec 2026, which left half the screen empty on wide
  screens). The section holds the screen while the page scrolls through it: on the left the heading and
  the four names, on the right one large photo. Each value takes its turn: its name darkens with a steel
  line beside it and its line opens under it, while its photo wipes up over the last one. Four short
  segments under the list show how far through the four the visitor is.

  Phones, and visitors who ask for less motion, get four full-width cards instead (photo, then name and
  line), with no holding. The words and photos come from content/site.ts.
*/
export default function Reasons({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  const at = useRef(-1);

  useScrub(box, (p) => {
    const el = box.current;
    if (!el) return;
    const i = Math.min(REASONS.items.length - 1, Math.floor(p * REASONS.items.length * 0.999));
    if (i === at.current) return;
    at.current = i;
    el.querySelectorAll<HTMLElement>("[data-step]").forEach((n) => {
      const k = Number(n.dataset.step);
      n.toggleAttribute("data-on", k === i);
      n.toggleAttribute("data-past", k <= i);
    });
  });

  return (
    <section ref={box} id={id} className={styles.values} aria-labelledby={`${id}-title`}>
      <div className={styles.pin}>
        <div className={styles.side}>
          <p className={styles.tag}>{REASONS.tag}</p>
          <h2 id={`${id}-title`} className={styles.title}>
            {REASONS.title} <em>{REASONS.titleAccent}</em>
          </h2>

          <ol className={styles.list}>
            {REASONS.items.map((r, k) => (
              <li key={r.title} className={styles.item} data-step={k}>
                <div className={styles.cardPic}>
                  <Image src={r.image} alt="" fill sizes="100vw" />
                </div>
                <h3>{r.title}</h3>
                <div className={styles.more}>
                  <p>{r.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className={styles.steps} aria-hidden="true">
            {REASONS.items.map((r, k) => (
              <i key={r.title} data-step={k} />
            ))}
          </div>
        </div>

        <div className={styles.pics} aria-hidden="true">
          {REASONS.items.map((r, k) => (
            <div key={r.title} className={styles.pic} data-step={k} style={{ zIndex: k + 1 }}>
              <Image src={r.image} alt="" fill sizes="(max-width: 1100px) 50vw, 46vw" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
