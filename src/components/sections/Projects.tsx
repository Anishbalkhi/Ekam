"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { PORTFOLIO, PROJECTS, type Project } from "@/content/site";
import { followScroll, scrollPos } from "@/lib/useScrub";
import styles from "./Projects.module.css";

/*
  Ekam's projects on the home page, after the selection cards on Realevate (one of the user's
  Awwwards references): a row of tall panels, one per project, each in its own colour (no emblem: removed 28 Dec 2026) with the name
  running up its side, the deck's line, and the project's photo at its foot (until Ekam sends photos,
  the project's first figure, such as its land). The panels rise in one after another.
  Choosing a panel opens it to fill the screen: the project's name runs past in huge type behind a
  small framed picture, with its figures under it and buttons to its page and back. On phones the
  row scrolls sideways. The words and figures come from content/site.ts, as the deck gives them.
*/

/* each panel's ground and words, in the deck's order; the site's charcoal, steel blues and white */
const TONES: { bg: string; ink: string }[] = [
  { bg: "#ffffff", ink: "#111111" },
  { bg: "#111111", ink: "#ffffff" },
  { bg: "#c99586", ink: "#111111" },
  { bg: "#9a5c52", ink: "#ffffff" },
  { bg: "#2a2626", ink: "#ffffff" },
  { bg: "#111111", ink: "#ffffff" },
];

const tone = (i: number) => TONES[i % TONES.length];

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/* the picture at a panel's foot or in the open view: the photo, or the project's first figure */
function Picture({ project, sizes }: { project: Project; sizes: string }) {
  const photo = project.photos[0];
  const lead = project.facts[0];
  if (photo)
    return (
      <>
        <Image src={photo.src} alt={photo.alt} fill sizes={sizes} />
        {project.illustration && <span className={styles.illus}>Illustration</span>}
      </>
    );
  return (
    <span className={styles.figure}>
      <small>{lead.label}</small>
      {lead.value}
    </span>
  );
}

export default function Projects({ id }: { id: string }) {
  const row = useRef<HTMLUListElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const runway = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const [from, setFrom] = useState("inset(0)");

  // the panels rise in one after another as the row comes up
  useEffect(() => {
    const list = row.current;
    if (!list) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        list.setAttribute("data-in", "");
        seen.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    seen.observe(list);
    return () => seen.disconnect();
  }, []);

  // too narrow for the whole row (phones, tablets): the page scroll slides the panels sideways, from the first to the last
  useEffect(() => {
    const list = row.current;
    const box = track.current;
    const way = runway.current;
    const section = box?.parentElement;
    if (!list || !box || !way || !section) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    followScroll();
    let run = 0;
    let raf = 0;
    let start = 0; // measured when the page changes size, not per frame (31 Dec 2026: per-frame measuring forced a layout each frame)
    const place = () => {
      raf = 0;
      if (!run) return;
      const p = Math.min(1, Math.max(0, (scrollPos() - start) / run));
      list.style.setProperty("--x", (p * run).toFixed(1));
    };
    const measure = () => {
      raf = 0;
      section.removeAttribute("data-slide");
      list.style.setProperty("--x", "0");
      const over = list.scrollWidth - list.clientWidth;
      run = over > 8 ? over : 0;
      if (run) {
        section.setAttribute("data-slide", "");
        section.style.setProperty("--run", `${run}px`);
        section.style.setProperty("--top", `${Math.max(12, (innerHeight - box.offsetHeight) / 2)}px`);
        const top = Math.max(12, (innerHeight - box.offsetHeight) / 2);
        start = way.getBoundingClientRect().top + window.scrollY - box.offsetHeight - top;
      }
      place();
    };
    const sizes = new ResizeObserver(() => {
      if (!raf) raf = requestAnimationFrame(measure);
    });
    sizes.observe(document.body);
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", measure);
      sizes.disconnect();
    };
  }, []);

  // the open view grows out of the chosen panel: a clip from the panel's place to the whole screen
  const choose = (i: number, el: HTMLButtonElement) => {
    const r = el.getBoundingClientRect();
    setFrom(`inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)`);
    opener.current = el;
    setOpen(i);
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
  };

  const close = useCallback(() => {
    const el = opener.current;
    if (el) {
      const r = el.getBoundingClientRect();
      setFrom(`inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)`);
    }
    setShown(false);
  }, []);

  // while open: no page scroll, Escape closes, focus on the close button; after closing, back to the panel
  useEffect(() => {
    if (open === null) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    addEventListener("keydown", key);
    closer.current?.focus({ preventScroll: true });
    return () => {
      root.style.overflow = before;
      removeEventListener("keydown", key);
    };
  }, [open, close]);

  const ended = () => {
    if (shown) return;
    setOpen(null);
    opener.current?.focus({ preventScroll: true });
  };

  const p = open === null ? null : PROJECTS[open];
  const t = open === null ? null : tone(open);

  return (
    <section id={id} className={styles.projects} aria-labelledby={`${id}-title`}>
      <div className={styles.head} data-reveal>
        <p className={`${styles.tag} eyebrow`}>{PORTFOLIO.tag}</p>
        <h2 id={`${id}-title`} className={styles.title}>
          {PORTFOLIO.title} <em>{PORTFOLIO.titleAccent}</em>
        </h2>
        <p className={styles.line}>{PORTFOLIO.line}</p>
      </div>

      {/* on screens too narrow for the whole row, the track holds still in the middle of the screen while the page
          scroll slides the panels sideways; the runway under it is the scroll that takes */}
      <div ref={track} className={styles.track}>
      <ul ref={row} className={styles.row}>
        {PROJECTS.map((pr, i) => (
          <li key={pr.slug} style={{ "--i": i, "--bg": tone(i).bg, "--ink": tone(i).ink } as CSSProperties}>
            <button
              type="button"
              className={styles.panel}
              aria-haspopup="dialog"
              data-cursor="Open"
              onClick={(e) => choose(i, e.currentTarget)}
            >
              <span className={styles.body}>
                <span className={styles.name}>{pr.name}</span>
                <span className={styles.blurb}>
                  {pr.place && <b>{pr.place}</b>}
                  {pr.line}
                </span>
              </span>
              <span className={styles.foot}>
                <Picture project={pr} sizes="(max-width: 760px) 90vw, 40vw" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      </div>
      <div ref={runway} className={styles.runway} aria-hidden="true" />

      {p && t && (
        <div
          ref={sheet}
          className={styles.sheet}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-sheet-name"
          data-shown={shown ? "" : undefined}
          style={{ "--bg": t.bg, "--ink": t.ink, clipPath: shown ? "inset(0px 0px 0px 0px)" : from } as CSSProperties}
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget && e.propertyName === "clip-path") ended();
          }}
        >
          <div className={styles.sheetBar}>
            <span>{p.flagship ? `Flagship · ${p.kind}` : p.kind}</span>
            <button ref={closer} type="button" className={styles.close} onClick={close} aria-label="Close and go back to the projects">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className={styles.stage}>
            <h3 id="project-sheet-name" className={styles.reader}>
              {p.name}
            </h3>
            <div className={styles.marquee} aria-hidden="true">
              <span>
                {p.name}&nbsp;&nbsp;{p.name}&nbsp;&nbsp;{p.name}&nbsp;&nbsp;
              </span>
              <span>
                {p.name}&nbsp;&nbsp;{p.name}&nbsp;&nbsp;{p.name}&nbsp;&nbsp;
              </span>
            </div>
            <div className={styles.frame}>
              <Picture project={p} sizes="30vw" />
            </div>
          </div>

          <div className={styles.sheetWords}>
            <p>
              {p.place && <>{p.place}. </>}
              {p.quote ?? p.line}
            </p>
            <p className={styles.facts}>{p.facts.map((f) => f.value).join("  ·  ")}</p>
            <Link href={`/projects/${p.slug}`} className={styles.view}>
              View project
              <Arrow />
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
