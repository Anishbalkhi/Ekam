"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useRef } from "react";
import ProjectCard from "@/components/ProjectCard";
import { PORTFOLIO, PROJECTS } from "@/content/site";
import styles from "./Projects.module.css";

/*
  Ekam's projects on the home page: the deck's heading ("Six projects. Multiple development
  opportunities.") over a grid of the six project cards, each linking to its own page, and a link
  to /projects. The cards rise in one after another as the grid comes up. The words and figures
  come from content/site.ts, as the deck gives them.
*/
export default function Projects({ id }: { id: string }) {
  const grid = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = grid.current;
    if (!list) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "");
          seen.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    for (const card of Array.from(list.children)) seen.observe(card);
    return () => seen.disconnect();
  }, []);

  return (
    <section id={id} className={styles.projects} aria-labelledby={`${id}-title`}>
      <div className={styles.head}>
        <p className={styles.tag}>{PORTFOLIO.tag}</p>
        <h2 id={`${id}-title`} className={styles.title}>
          {PORTFOLIO.title} <em>{PORTFOLIO.titleAccent}</em>
        </h2>
        <p className={styles.line}>{PORTFOLIO.line}</p>
      </div>

      <ul ref={grid} className={styles.grid}>
        {PROJECTS.map((p, i) => (
          <li key={p.slug} style={{ "--i": i % 3 } as CSSProperties}>
            <ProjectCard project={p} />
          </li>
        ))}
      </ul>

      <Link href="/projects" className={styles.all}>
        All projects
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </Link>
    </section>
  );
}
