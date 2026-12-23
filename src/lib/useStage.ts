"use client";

import { useEffect, type RefObject } from "react";

/*
  For the sections after the walk-through. Writes how far the visitor has
  scrolled through a section on the section itself: --s, from 0 (its top has
  reached the top of the screen) to 1 (its end has reached the bottom). With
  steps, also data-step: which of that many equal parts the scroll is in.
  It only listens while the section is on screen, and writes at most once a
  frame.
*/
export function useStage(ref: RefObject<HTMLElement | null>, steps = 0) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const run = box.height - window.innerHeight;
      const s = run > 0 ? Math.min(1, Math.max(0, -box.top / run)) : 1;
      el.style.setProperty("--s", s.toFixed(4));
      if (steps) {
        const step = String(Math.min(steps - 1, Math.floor(s * steps)));
        if (el.dataset.step !== step) el.dataset.step = step;
      }
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const watch = new IntersectionObserver(([seen]) => {
      if (seen.isIntersecting) {
        window.addEventListener("scroll", ask, { passive: true });
        window.addEventListener("resize", ask);
        ask();
      } else {
        window.removeEventListener("scroll", ask);
        window.removeEventListener("resize", ask);
      }
    });
    watch.observe(el);

    /* a screen and a half before the section arrives, fetch and decode its pictures, so the first frame that shows one does not stop to do it */
    const early = new IntersectionObserver(
      ([near]) => {
        if (!near.isIntersecting) return;
        early.disconnect();
        for (const img of el.querySelectorAll("img")) {
          img.loading = "eager";
          img.decode().catch(() => {});
        }
      },
      { rootMargin: "150% 0px" },
    );
    early.observe(el);
    update();

    return () => {
      watch.disconnect();
      early.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, [ref, steps]);
}

/** Scrolls the page to the middle of one of a section's steps. */
export function goToStep(el: HTMLElement, step: number, steps: number) {
  const run = el.offsetHeight - window.innerHeight;
  const top = el.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: top + run * ((step + 0.5) / steps), behavior: "smooth" });
}
