"use client";

import { useEffect, useRef } from "react";
import { levels, soundOn } from "@/lib/sound";
import styles from "./Cursor.module.css";

/*
  A small companion to the mouse pointer (the pointer itself stays): a white dot that inverts
  whatever it passes over, with five thin bars beside it that move with the music when it plays
  and breathe quietly when it is off. Over links and buttons the dot and bars grow; over a few
  things it turns into a steel-blue word ("Enquire", "Tour", "Read", "Music"), or the word in an
  element's data-cursor attribute. Over photos and the 3D view it stops inverting and takes a soft
  shadow, so it stays clear on busy pictures. Only for a mouse: phones and tablets never see it.
*/
const WORDS: [string, string][] = [
  ['a[href="#contact"]', "Enquire"],
  ['a[href="#top"]', "Tour"],
  ['a[href*="about"]', "Read"],
  ['button[aria-label*="music" i], button[aria-label*="sound" i]', "Music"],
];
const PICTURE = "img, picture, canvas, figure";
const LIVE = 'a[href], button, [role="button"], label, summary';

export default function Cursor() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)");
    const el = box.current;
    if (!mouse.matches || !el) return;
    const word = el.querySelector("span")!;
    const bars = [...el.querySelectorAll("b")] as HTMLElement[];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let goalX = 0;
    let goalY = 0;
    let x = 0;
    let y = 0;
    let shown = false;
    let raf = 0;
    let label = "";
    const shown5 = [0.2, 0.2, 0.2, 0.2, 0.2];
    const heard = [0, 0, 0, 0, 0];

    function frame(ms: number) {
      raf = 0;
      const ease = still ? 1 : 0.22;
      x += (goalX - x) * ease;
      y += (goalY - y) * ease;
      el!.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

      const playing = soundOn() && levels(heard);
      const t = ms / 1000;
      bars.forEach((bar, i) => {
        const breath = 0.5 + 0.26 * Math.sin(t * (1.6 + i * 0.57) + i * 2.1) + 0.16 * Math.sin(t * (3.7 + i * 1.1) + i * 0.7);
        const goal = still ? [0.35, 0.6, 0.8, 0.5, 0.3][i] : playing ? Math.max(0.16, Math.min(1, heard[i] * 1.2)) : 0.16 + 0.3 * breath;
        shown5[i] += (goal - shown5[i]) * (still ? 1 : 0.2);
        bar.style.transform = `scaleY(${shown5[i].toFixed(3)})`;
      });

      if (shown && !still && !document.hidden) raf = requestAnimationFrame(frame);
    }
    const wake = () => {
      if (!raf && shown) raf = requestAnimationFrame(frame);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      goalX = e.clientX;
      goalY = e.clientY;
      if (!shown) {
        x = goalX;
        y = goalY;
        shown = true;
        el.dataset.on = "";
      }
      el.toggleAttribute("data-flip", goalX > window.innerWidth - 170);
      const at = e.target instanceof Element ? e.target : document.body;
      let next = at.closest("[data-cursor]")?.getAttribute("data-cursor") ?? "";
      if (!next) for (const [sel, w] of WORDS) if (at.closest(sel)) {
        next = w;
        break;
      }
      if (next !== label) {
        label = next;
        word.textContent = next;
        el.toggleAttribute("data-word", !!next);
      }
      el.toggleAttribute("data-live", !next && !!at.closest(LIVE));
      el.toggleAttribute("data-picture", !next && !!at.closest(PICTURE) && !at.closest("a, button, h1, h2, h3, p"));
      wake();
    };
    const leave = () => {
      shown = false;
      delete el.dataset.on;
    };

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  return (
    <div ref={box} className={styles.cursor} aria-hidden="true">
      <span />
      <i>
        <b />
        <b />
        <b />
        <b />
        <b />
      </i>
    </div>
  );
}
