"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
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
  const box = useRef<HTMLDivElement>(null);
  const [exit, setExit] = useState<"fade" | "lift">("fade");

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const finish = useCallback((how: "fade" | "lift" = "fade") => {
    clear();
    setExit(how);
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
    later(how === "lift" ? 1300 : 1000, () => setPhase("gone"));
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
    /*
      The preloader: how far the page has loaded (the fonts, the first photograph, the whole page),
      shown as the emblem filling with gold from the bottom and the champagne line drawing across
      (--load, 0 to 1, written straight onto the screen's style). It never runs faster than 1.8 s, so
      it reads as a moment rather than a flicker, and never waits longer than 7 s.
    */
    const again = seenBefore();
    const done = { fonts: false, photo: false, page: false };
    void document.fonts?.ready.then(() => (done.fonts = true));
    const photo = () => {
      const img = document.querySelector<HTMLImageElement>("#top img");
      return !img || (img.complete && img.naturalWidth > 0);
    };
    const page = () => document.readyState === "complete";
    const start = performance.now();
    let shown = 0;
    let frame = 0;
    const tick = (now: number) => {
      done.photo ||= photo();
      done.page ||= page();
      const t = (now - start) / 1000;
      const loaded = t > 7 ? 1 : (Number(done.fonts) + Number(done.photo) + Number(done.page)) / 3;
      const target = Math.min(loaded, t / 1.8);
      shown += (target - shown) * 0.08;
      if (target >= 1 && shown > 0.995) shown = 1;
      box.current?.style.setProperty("--load", shown.toFixed(4));
      if (shown < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      /* loaded: a returning visitor goes straight in, a first one gets the Enter buttons */
      if (again) later(450, () => finish("lift"));
      else later(250, () => setReady(true));
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clear();
    };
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
      a.addEventListener("ended", () => later(900, () => finish()));
      void a.play().catch(() => later(OPENING.length * 1000, () => finish()));
      later(60000, () => finish()); // never hold the page longer than a minute
    } else {
      later(OPENING.length * 1000, () => finish());
    }
  };

  if (phase === "gone") return null;

  return (
    <div
      className={styles.opening}
      ref={box}
      data-phase={phase}
      data-exit={exit}
      data-ready={ready ? "" : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Ekam Signature Developments"
    >
      <div className={styles.film} aria-hidden="true">
        <Image src="/photos/sign-white-villa.webp" alt="" fill sizes="100vw" />
      </div>

      <div className={styles.mark}>
        <span className={styles.emblem}>
          <Image src="/brand/ekam-emblem-md.webp" alt="" width={92} height={92} priority className={styles.ghost} />
          <Image src="/brand/ekam-emblem-md.webp" alt="" width={92} height={92} priority className={styles.gold} />
        </span>
        <span className={styles.rule} />
        <b aria-label="EKAM">
          {"EKAM".split("").map((c, i) => (
            <span key={i} style={{ "--l": i } as CSSProperties} aria-hidden="true">
              {c}
            </span>
          ))}
        </b>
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

      <button type="button" className={styles.skip} onClick={() => finish()} tabIndex={phase === "film" ? 0 : -1}>
        Skip
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
