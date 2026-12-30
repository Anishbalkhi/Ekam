"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { BRAND, REASONS } from "@/content/site";
import styles from "./Business.module.css";

/*
  Ekam's four values, after Realevate's Brand Premium / Elevated Lifestyle / Iconic
  Architecture: each value is a photograph with its name and its line beside it, stepping
  from one side of the page to the other as you go down. Each one opens as it comes up the
  screen: the photo uncovers from the bottom and settles, then the words rise in. The words
  and photos come from content/site.ts.
*/
export default function Reasons({ id }: { id: string }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = list.current?.querySelectorAll("li");
    if (!items) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            seen.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    items.forEach((li) => seen.observe(li));
    return () => seen.disconnect();
  }, []);
  return (
    <section id={id} className={styles.reasons} aria-labelledby={`${id}-title`}>
      <div className={styles.valuesHead} data-reveal>
        <p className={styles.reasonsTag}>
          <Image src={BRAND.mark} alt="" width={38} height={38} />
          {REASONS.tag}
        </p>
        <h2 id={`${id}-title`}>
          {REASONS.title} <em>{REASONS.titleAccent}</em>
        </h2>
      </div>
      <ol ref={list} className={styles.values}>
        {REASONS.items.map((r) => (
          <li key={r.title} className={styles.value}>
            <div className={styles.valuePic}>
              <Image src={r.image} alt="" fill sizes="(max-width: 860px) 45vw, 22vw" />
            </div>
            <div className={styles.valueWords}>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
