"use client";

import { useEffect, useRef, useState } from "react";
import { FLOW, VISIT_CHAPTER } from "@/content/site";
import styles from "./FlowMarker.module.css";

/*
  The chapter marker, after the scroll indicator Era Residence keeps on the
  right edge: a thin line that fills as the page goes by, with the number and
  name of the chapter on screen (03 Inside). It stays out of the way on the
  walk-through, which has its own controls, and shows from the second
  chapter on. The chapters come from FLOW in content/site.ts.
*/
const CHAPTERS = [
  ...FLOW.map(({ id, chapter }) => ({ id, chapter })),
  VISIT_CHAPTER,
];
const TOTAL = String(CHAPTERS.length).padStart(2, "0");

export default function FlowMarker() {
  const [at, setAt] = useState(0);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const mid = innerHeight * 0.5;
      let now = 0;
      CHAPTERS.forEach((c, i) => {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top <= mid) now = i;
      });
      setAt(now);
      const room = document.documentElement.scrollHeight - innerHeight;
      line.current?.style.setProperty(
        "--done",
        String(room > 0 ? Math.min(1, scrollY / room) : 0),
      );
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    ask();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <nav
      className={styles.marker}
      data-on={at > 0 ? "" : undefined}
      aria-label="Chapters"
    >
      <a
        href={`#${CHAPTERS[at].id}`}
        className={styles.now}
        aria-current="true"
      >
        <span className={styles.num}>{String(at + 1).padStart(2, "0")}</span>
        <span className={styles.name}>{CHAPTERS[at].chapter}</span>
      </a>
      <span ref={line} className={styles.line} aria-hidden="true" />
      <span className={styles.total} aria-hidden="true">
        {TOTAL}
      </span>
    </nav>
  );
}
