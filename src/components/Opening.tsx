"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { OPENING } from "@/content/site";
import { mark } from "@/lib/boot";
import { duck, hasTrack, markSeen, seenBefore, setSound } from "@/lib/sound";
import styles from "./Opening.module.css";

type Phase = "gate" | "film" | "out" | "gone";

/*
  The opening (stage 5 of the redesign, 30 Dec 2026). The Ekam emblem and name come in on the
  espresso ground; once the page behind is ready, "Enter with sound" and "Enter without sound"
  show (a browser only allows sound after the visitor's own click). After Enter the first
  photograph fades in, slowly moving, and Ekam's own lines (OPENING in content/site.ts) show one
  by one, with the music, and the voiceover once its file is there (the music drops under the
  voice). Skip is always there. Then the screen fades away onto the same photograph.
  A visitor who has been in before gets only a short look at the emblem.
  If the page's code never runs, the rescue line in app/layout.tsx opens the page after 12 seconds
  and this screen is hidden by its CSS.
*/
export default function Opening() {
  const [phase, setPhase] = useState<Phase>("gate");
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState(-1);
  const [music, setMusic] = useState(false);
  const voiceThere = useRef(false);
  const voice = useRef<HTMLAudioElement | null>(null);
  const timers = useRef<number[]>([]);
  const first = useRef<HTMLButtonElement>(null);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const finish = useCallback(() => {
    clear();
    const root = document.documentElement;
    setPhase("out");
    root.classList.remove("lock");
    root.dataset.stage = "revealed";
    mark("scene");
    mark("reveal");
    markSeen();
    if (voice.current) {
      voice.current.pause();
      voice.current = null;
    }
    duck(1);
    later(1000, () => setPhase("gone"));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.stage === "revealed") {
      setPhase("gone");
      mark("scene");
      mark("reveal");
      return;
    }
    root.dataset.opening = "";
    root.dataset.stage = "opening";
    root.classList.add("lock");
    window.scrollTo(0, 0);
    void hasTrack().then(setMusic);
    void fetch(OPENING.voice, { method: "HEAD" }).then(
      (r) => (voiceThere.current = r.ok && (r.headers.get("content-type") || "").startsWith("audio")),
      () => {},
    );
    if (seenBefore()) {
      later(1200, finish);
      return clear;
    }
    later(1500, () => setReady(true));
    return clear;
  }, [finish]);

  useEffect(() => {
    if (ready) first.current?.focus({ preventScroll: true });
  }, [ready]);

  const enter = (withSound: boolean) => {
    if (music) setSound(withSound);
    setPhase("film");
    OPENING.lines.forEach((l, i) => later(l.at * 1000, () => setLine(i)));
    if (withSound && voiceThere.current) {
      const a = new Audio(OPENING.voice);
      voice.current = a;
      duck(0.35);
      a.addEventListener("ended", () => later(900, finish));
      void a.play().catch(() => later(OPENING.length * 1000, finish));
      later(60000, finish); // never hold the page longer than a minute
    } else {
      later(OPENING.length * 1000, finish);
    }
  };

  if (phase === "gone") return null;

  return (
    <div
      className={styles.opening}
      data-phase={phase}
      data-ready={ready ? "" : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Ekam Signature Developments"
    >
      <div className={styles.film} aria-hidden="true">
        <Image src="/photos/sign-white-villa.webp" alt="" fill sizes="100vw" />
      </div>

      <div className={styles.mark}>
        <Image src="/brand/ekam-emblem-md.webp" alt="" width={92} height={92} priority />
        <span className={styles.rule} />
        <b>EKAM</b>
        <i>Signature Developments</i>
      </div>

      <div className={styles.enter}>
        <button ref={first} type="button" className={styles.primary} onClick={() => enter(true)} tabIndex={ready ? 0 : -1}>
          {music ? "Enter with sound" : "Enter"}
        </button>
        {music && (
          <button type="button" className={styles.quiet} onClick={() => enter(false)} tabIndex={ready ? 0 : -1}>
            Enter without sound
          </button>
        )}
      </div>

      <p className={styles.lines} aria-live="polite">
        {OPENING.lines.map((l, i) => (
          <span key={l.text} data-on={i === line ? "" : undefined}>
            {l.text}
          </span>
        ))}
      </p>

      <button type="button" className={styles.skip} onClick={finish} tabIndex={phase === "film" ? 0 : -1}>
        Skip
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
