"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { STOPS, scrollFor, type Stop } from "@/lib/walk";

/* keys that scroll the page: pressing one hands the walk back to the visitor */
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Escape"]);

/*
  A button that walks the camera to one of the stops in section 1. It scrolls
  the section to that stop at walking pace, and the 3D stage follows the scroll.
  The visitor takes over at once by scrolling: wheel, touch, a scroll key or the
  scrollbar. A visitor who asked for less motion is taken there in one step.
  While it walks, the section carries data-walk (the stop it is going to), so the
  cards of rooms passed on the way stay down.

  With "href" it is drawn as a link instead (the logo), so it still goes
  somewhere if the scripts have not loaded.
*/
export default function WalkButton({
  to,
  href,
  label,
  className,
  children,
}: {
  to: Stop;
  href?: string;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const stop = useRef<() => void>(() => {});

  useEffect(() => () => stop.current(), []);

  function walk(ev: React.MouseEvent<HTMLElement>) {
    const section = ev.currentTarget.closest("section");
    if (!section) return;
    ev.preventDefault();
    stop.current();

    const run = section.offsetHeight - window.innerHeight;
    const from = window.scrollY;
    const goal = section.offsetTop + run * scrollFor(STOPS[to]);
    if (run < 8 || Math.abs(goal - from) < 4) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo(0, goal);
      return;
    }

    /* a longer walk takes longer, within reason */
    const ms = Math.min(4200, Math.max(1500, 900 + (Math.abs(goal - from) / run) * 7000));
    const started = performance.now();
    let raf = 0;
    let put = from; // where this walk last put the page
    const cancel = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", onKey);
      delete section.dataset.walk;
    };
    const onKey = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.has(e.key)) cancel();
    };
    const step = (now: number) => {
      /* the page is not where this walk left it: the visitor moved it (the scrollbar, say) */
      if (Math.abs(window.scrollY - put) > 3) return cancel();
      const k = Math.min(1, (now - started) / ms);
      const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      window.scrollTo(0, from + (goal - from) * eased);
      put = window.scrollY;
      if (k < 1) raf = requestAnimationFrame(step);
      else cancel();
    };
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", onKey);
    stop.current = cancel;
    section.dataset.walk = to;
    raf = requestAnimationFrame(step);
  }

  if (href) {
    return (
      <a href={href} className={className} aria-label={label} data-stop={to} onClick={walk}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={className} aria-label={label} data-stop={to} onClick={walk}>
      {children}
    </button>
  );
}
