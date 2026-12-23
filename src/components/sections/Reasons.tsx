"use client";

import Image from "next/image";
import { useRef } from "react";
import { BRAND, REASONS } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  Reasons: a photograph held on screen while a straight title sits on its dark
  side and the reasons light up one after another as you scroll. The words and
  picture come from content/site.ts.
*/
export default function Reasons({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box);
  return (
    <section
      ref={box}
      id={id}
      className={styles.reasons}
      aria-labelledby={`${id}-title`}
    >
      <div className={styles.reasonsStage}>
        <div className={styles.reasonsFill}>
          <Image src={REASONS.image} alt="" fill sizes="100vw" />
        </div>
        <div className={styles.reasonsHead}>
          <p className={styles.reasonsTag}>
            <Image src={BRAND.mark} alt="" width={38} height={38} />
            {REASONS.tag}
          </p>
          <h2 id={`${id}-title`}>
            {REASONS.title} <em>{REASONS.titleAccent}</em>
          </h2>
        </div>
        <ol className={styles.reasonList}>
          {REASONS.items.map((r, i) => (
            <li key={r.title}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
