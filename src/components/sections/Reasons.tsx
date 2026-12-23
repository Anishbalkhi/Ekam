"use client";

import Image from "next/image";
import { useRef } from "react";
import { BRAND, REASONS } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  Reasons: the title top left with the reasons under it, lighting one after
  another as you scroll, while a photograph opens as a framed picture on the
  right. The words and picture come from content/site.ts.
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
          <Image
            src={REASONS.image}
            alt=""
            fill
            sizes="(max-width: 860px) 100vw, 50vw"
            loading="eager"
          />
        </div>
        <div className={styles.reasonsHead}>
          <p className={styles.reasonsTag}>
            <Image
              src={BRAND.mark}
              alt=""
              width={38}
              height={38}
              loading="eager"
            />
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
