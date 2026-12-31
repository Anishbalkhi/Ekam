"use client";

import { useEffect, useRef, useState } from "react";
import { REST, STOPS } from "@/components/three/tour";
import styles from "./Landing.module.css";

/*
  The controls of the tower tour (31 Dec 2026): a labelled dot for each stop that jumps the camera there (the arrow
  keys move between them), a pause button for all the motion, a skip link past the tour, the hint that the tower can
  be dragged round, and a line, read out by screen readers, naming the stop on screen. The stops sit at the scroll
  points in three/tour.ts, which the camera rests on too.
*/
const SAY = ["Welcome", "Featured development: Vihighar", "Floors: G+14", "Distinctive architectural elevation", "Innovative capsule lifts", "Land: 1.5 acres"];

/* film: the hero shows the scroll-driven film (TowerFilm) instead of the 3D tower, so there is nothing to pause or drag */
export default function TourControls({ film = false }: { film?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const section = root.current?.closest("section");
    if (!section) return;
    const read = () => setStep(Number(section.dataset.step) || 0);
    const watch = new MutationObserver(read);
    watch.observe(section, { attributes: true, attributeFilter: ["data-step"] });
    read();
    /* when the visitor stops scrolling between two stops, the page settles softly on the nearer one */
    let timer = 0, touching = false;
    const settle = () => {
      if (touching || matchMedia("(prefers-reduced-motion: reduce)").matches || section.hasAttribute("data-no3d")) return;
      const r = section.getBoundingClientRect();
      const run = r.height - innerHeight;
      if (run <= 0 || r.top > 0 || r.bottom < innerHeight) return;
      const p = -r.top / run;
      if (p < REST[0] || p > REST[REST.length - 1]) return;
      const near = REST.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
      if (Math.abs(near - p) * run < 24) return;
      scrollTo({ top: r.top + scrollY + near * run, behavior: "smooth" });
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(settle, 260);
    };
    const t0 = () => (touching = true);
    const t1 = () => {
      touching = false;
      onScroll();
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("touchstart", t0, { passive: true });
    addEventListener("touchend", t1, { passive: true });
    return () => {
      watch.disconnect();
      clearTimeout(timer);
      removeEventListener("scroll", onScroll);
      removeEventListener("touchstart", t0);
      removeEventListener("touchend", t1);
    };
  }, []);

  const section = () => root.current?.closest("section") ?? null;
  const go = (i: number) => {
    const s = section();
    if (!s) return;
    const run = s.offsetHeight - innerHeight;
    const top = s.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + REST[i] * run, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const skip = () => {
    const s = section();
    const next = s?.nextElementSibling as HTMLElement | null;
    if (!s) return;
    scrollTo({ top: s.getBoundingClientRect().top + scrollY + s.offsetHeight, behavior: "smooth" });
    if (next) {
      if (!next.hasAttribute("tabindex")) next.setAttribute("tabindex", "-1");
      next.focus({ preventScroll: true });
    }
  };
  const toggle = () => {
    const s = section();
    if (!s) return;
    const now = !paused;
    setPaused(now);
    s.dispatchEvent(new CustomEvent("tour:pause", { detail: now }));
  };
  const keys = (e: React.KeyboardEvent, i: number) => {
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? i + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? i - 1 : -1;
    if (to < 0 || to >= STOPS.length) return;
    e.preventDefault();
    go(to);
    (root.current?.querySelectorAll<HTMLButtonElement>("[data-stop]")[to])?.focus();
  };

  return (
    <div ref={root} className={styles.controls}>
      {!film && (
        <nav className={styles.stops} aria-label="Tour of the tower">
          {STOPS.map((name, i) => (
            <button
              key={name}
              type="button"
              data-stop={i}
              aria-current={step === i ? "step" : undefined}
              onClick={() => go(i)}
              onKeyDown={(e) => keys(e, i)}
            >
              <span className={styles.stopName}>{name}</span>
              <span className={styles.dot} aria-hidden="true" />
            </button>
          ))}
        </nav>
      )}
      {!film && (
        <button type="button" className={styles.pause} onClick={toggle} aria-pressed={paused}>
          <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span>
          <span className={styles.pauseText}>{paused ? "Play" : "Pause"}</span>
        </button>
      )}
      <button type="button" className={styles.skip} onClick={skip}>
        Skip the tour <span aria-hidden="true">↓</span>
      </button>
      {!film && (
        <p className={styles.hint} aria-hidden="true">
          Drag to look around · double-click to zoom
        </p>
      )}
      <p className={styles.reader} aria-live="polite">
        {step > 0 ? `Tour stop ${step + 1} of ${STOPS.length}: ${SAY[step]}` : ""}
      </p>
    </div>
  );
}
