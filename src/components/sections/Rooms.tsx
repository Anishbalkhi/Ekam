"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./Rooms.module.css";

/*
  Section 2: the house, one place at a time, on two boxes that roll.

  The section is several screens tall and stays pinned. On the left a box of
  four pictures (each with its name in big letters), on the right a box of four
  faces of words (a framed picture, a title and a line about the place).
  Scrolling picks a place; both boxes then roll all the way to it, the left one
  down and the right one up, and settle with a small spring. They never stop
  half-way.

  The pictures are free stock photos from Unsplash (public/rooms/photo-*), stand-ins
  until Ekam's own photos arrive. The words are a draft until Ekam approves them;
  they say nothing about prices, sizes or places.
*/

type Face = {
  pic: string;
  alt: string;
  at?: string; // which part of the picture to keep
  name: string;
  arch: string;
  archAt?: string;
  title: string;
  text: string;
};

const FACES: Face[] = [
  {
    pic: "/rooms/photo-house.webp",
    alt: "A timber-clad house on a hillside among trees and rocks",
    name: "The house",
    arch: "/rooms/photo-house-arch.webp",
    archAt: "50% 50%",
    title: "Master-planned",
    text: "Every Ekam project is planned whole before construction begins: the site, the light, the access and every home in it.",
  },
  {
    pic: "/rooms/photo-living.webp",
    alt: "A living room with a wall of glass looking out onto trees",
    name: "Living",
    arch: "/rooms/photo-living-arch.webp",
    archAt: "50% 50%",
    title: "Designed for daylight",
    text: "We lay out living spaces around the sun and the view, so each home feels open from morning to night.",
  },
  {
    pic: "/rooms/photo-kitchen.webp",
    alt: "A pale wooden kitchen island beside tall glass doors",
    name: "Kitchen",
    arch: "/rooms/photo-kitchen-arch.webp",
    archAt: "50% 50%",
    title: "Made for every day",
    text: "Practical plans for real families: storage, kitchens and spaces that work as hard as you do.",
  },
  {
    pic: "/rooms/photo-bedroom.webp",
    alt: "A bedroom with a large bed beside a window onto the garden",
    name: "Suite",
    arch: "/rooms/photo-bedroom-arch.webp",
    archAt: "50% 50%",
    title: "Quiet where it matters",
    text: "In every plan, bedrooms sit apart from the busy rooms, for rest and privacy.",
  },
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export default function Rooms() {
  const section = useRef<HTMLElement>(null);
  const pics = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = section.current;
    const a = pics.current;
    const b = words.current;
    if (!el || !a || !b) return;
    const facesA = [...a.children] as HTMLElement[];
    const facesB = [...b.children] as HTMLElement[];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const last = FACES.length - 1;

    let raf = 0;
    let before = 0; // time of the last frame, 0 before the first
    let t = 0; // which face is showing (0 to last, in between while it rolls)
    let v = 0; // how fast it rolls

    function frame(ms: number) {
      raf = 0;
      const box = el!.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) {
        before = 0;
        return;
      }
      const run = el!.offsetHeight - window.innerHeight;
      const goal = Math.round(clamp01(-box.top / run) * last);
      const first = !before;
      const dt = first ? 0 : Math.min(0.05, (ms - before) / 1000);
      before = ms || 1;
      if (first || reduce) {
        t = goal;
        v = 0;
      } else {
        /* a spring: pulled to the goal, slowed by its own speed; four small steps a frame keep it steady */
        for (let n = 0; n < 4; n++) {
          v += (((goal - t) * 30 - v * 10.6) * dt) / 4;
          t += (v * dt) / 4;
        }
      }
      const resting = Math.abs(goal - t) < 0.0005 && Math.abs(v) < 0.002;
      if (resting) {
        t = goal;
        v = 0;
      }

      a!.style.transform = `translateZ(calc(var(--d) * -1)) rotateX(${t * 90}deg)`;
      b!.style.transform = `translateZ(calc(var(--d) * -1)) rotateX(${t * -90}deg)`;
      /* only faces whose shade or visibility actually changed are touched, so the browser re-checks as little as it can */
      for (const set of [facesA, facesB]) {
        set.forEach((face, i) => {
          const d = Math.abs(t - i);
          const dim = Math.min(0.6, d * 0.72).toFixed(3);
          const seen = d < 1 ? "visible" : "hidden";
          if (face.dataset.dim !== dim) {
            face.dataset.dim = dim;
            face.style.setProperty("--dim", dim);
          }
          if (face.style.visibility !== seen) face.style.visibility = seen;
        });
      }
      if (!resting) raf = requestAnimationFrame(frame);
    }

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    /* a screen and a half before the section arrives, fetch and decode all eight pictures, so a face rolling into view never waits for one */
    const early = new IntersectionObserver(
      ([near]) => {
        if (!near.isIntersecting) return;
        early.disconnect();
        for (const img of el.querySelectorAll("img")) {
          if (!img.parentElement?.offsetWidth) continue; // not shown on this screen (the framed pictures on a phone)
          img.loading = "eager";
          img.decode().catch(() => {});
        }
      },
      { rootMargin: "150% 0px" },
    );
    early.observe(el);

    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(raf);
      early.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, []);

  return (
    <section ref={section} className={styles.rooms} id="rooms" aria-label="The house, room by room">
      <div className={styles.pin}>
        <h2 className={styles.reader}>Our homes, room by room</h2>
        <div className={`${styles.rolls} ${styles.photo}`}>
          <div ref={pics} className={styles.cube}>
            {FACES.map((f, i) => (
              <figure key={f.name} className={styles.face} style={{ "--i": i } as React.CSSProperties}>
                <Image src={f.pic} alt={f.alt} fill quality={90} sizes="(max-width: 900px) 100vw, 50vw" style={{ objectPosition: f.at }} />
                <figcaption>{f.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className={`${styles.rolls} ${styles.words}`}>
          <div ref={words} className={styles.cube}>
            {FACES.map((f, i) => (
              <div key={f.name} className={styles.face} style={{ "--i": i } as React.CSSProperties}>
                <span className={styles.frame}>
                  <Image src={f.arch} alt="" fill quality={90} sizes="(max-width: 900px) 1px, 340px" style={{ objectPosition: f.archAt }} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
