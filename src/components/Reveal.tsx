"use client";

import { useEffect } from "react";

/*
  The gentle reveal (stage 6 of the redesign, 30 Dec 2026): anything marked data-reveal fades in and
  rises a little the first time it comes into view; data-reveal-group staggers its children. The
  styles are in app/globals.css. Nothing is hidden until this has run (html[data-reveal-on]), so a
  page whose script never runs still shows everything; with reduced motion nothing moves.
*/
export default function Reveal() {
  useEffect(() => {
    const root = document.documentElement;
    const items = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-group] > *"));
    if (!("IntersectionObserver" in window) || !items.length) return;
    document.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((g) =>
      Array.from(g.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--reveal-i", String(i))),
    );
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.revealed = "";
          seen.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    /* what is already on screen when the page opens shows at once */
    for (const el of items) {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.92 && r.bottom > 0) el.dataset.revealed = "";
      else seen.observe(el);
    }
    root.dataset.revealOn = "";
    return () => seen.disconnect();
  }, []);
  return null;
}
