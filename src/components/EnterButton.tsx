"use client";

import { useEffect, useRef, type ReactNode } from "react";

const WALK_MS = 3800; // how long the walk through the gate takes when the button does it

/*
  "Step inside": scrolls the hero to its end at walking pace, which carries the
  camera through the gate. Any scroll, touch or key press from the visitor
  takes over at once.
*/
export default function EnterButton({ className, children }: { className?: string; children: ReactNode }) {
  const stop = useRef<() => void>(() => {});

  useEffect(() => () => stop.current(), []);

  function enter(ev: React.MouseEvent<HTMLButtonElement>) {
    const section = ev.currentTarget.closest("section");
    if (!section) return;
    stop.current();

    const from = window.scrollY;
    const to = section.offsetTop + section.offsetHeight - window.innerHeight;
    if (to - from < 8) return;

    const started = performance.now();
    let raf = 0;
    const cancel = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", cancel);
    };
    const step = (now: number) => {
      const k = Math.min(1, (now - started) / WALK_MS);
      const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo(0, from + (to - from) * eased);
      if (k < 1) raf = requestAnimationFrame(step);
      else cancel();
    };
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", cancel);
    stop.current = cancel;
    raf = requestAnimationFrame(step);
  }

  return (
    <button type="button" className={className} onClick={enter}>
      {children}
    </button>
  );
}
