"use client";

import { useEffect, type RefObject } from "react";

/*
  Scroll scrubbing for the sections about the business: while the element is
  near the screen, writes how far it has been scrolled through as --p on it
  (0 when its top reaches the top of the screen, 1 when its bottom reaches the
  bottom; a sticky section holds the screen in between). CSS turns --p into
  the motion.

  --p does not jump with each notch of a mouse wheel: it glides after the
  scroll, closing most of the gap in about a fifth of a second, so the motion
  feels weighted and smooth on every kind of scrolling. A long jump (a link
  to another chapter) lands at once instead of playing the whole way.

  Also calls back with the same number, for anything CSS cannot do alone.
  Off screen it does nothing. Visitors who ask for less motion get --p = 1,
  everything in its finished place.
*/
const GLIDE = 11; // how quickly --p catches up with the scroll: higher is tighter

export function useScrub(
  ref: RefObject<HTMLElement | null>,
  on?: (p: number) => void,
  /** "pass": 0 as the top enters at the foot of the screen, 1 as the bottom leaves at the top, for a section that is not held */
  measure: "hold" | "pass" = "hold",
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      on?.(1);
      return;
    }
    let raf = 0;
    let near = false;
    let shown = -1; // what --p says now
    let then = 0;

    const target = () => {
      const r = el.getBoundingClientRect();
      const run = r.height - innerHeight;
      return run > 0 && measure === "hold"
        ? Math.min(1, Math.max(0, -r.top / run))
        : Math.min(
            1,
            Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)),
          );
    };

    const write = (p: number) => {
      shown = p;
      el.style.setProperty("--p", p.toFixed(4));
      on?.(p);
    };

    const tick = (now: number) => {
      raf = 0;
      const goal = target();
      const dt = then ? Math.min(0.1, (now - then) / 1000) : 1 / 60;
      then = now;
      const gap = goal - shown;
      if (shown < 0 || Math.abs(gap) > 0.5) {
        write(goal); // first sight, or a jump: land at once
      } else if (Math.abs(gap) < 0.0004) {
        if (gap !== 0) write(goal);
        then = 0;
        return; // caught up: rest until the next scroll
      } else {
        write(shown + gap * (1 - Math.exp(-GLIDE * dt)));
      }
      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (near && !raf) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting;
        if (near) wake();
      },
      { rootMargin: "50% 0px" },
    );
    io.observe(el);
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    return () => {
      io.disconnect();
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      cancelAnimationFrame(raf);
    };
    // the callback is read fresh on every frame through the closure it was given at mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, measure]);
}
