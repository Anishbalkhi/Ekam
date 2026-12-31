"use client";

import Image, { getImageProps } from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { OPENING, PROJECTS } from "@/content/site";
import { mark } from "@/lib/boot";
import { duck, markSeen, savedSoundOn, seenBefore } from "@/lib/sound";
import styles from "./Opening.module.css";

type Phase = "gate" | "film" | "out" | "gone";

/* the preloader's photographs: one for each kind of work Ekam does (the first project of each kind), then the first view's own */
const KINDS = PROJECTS.reduce<{ label: string; src: string }[]>((list, p) => {
  if (p.photos[0] && !list.some((k) => k.label === p.kind)) list.push({ label: p.kind, src: p.photos[0].src });
  return list;
}, []);
/* the photograph the frame grows into, behind the emblem and Ekam's lines: the Vihighar tower at dusk, its flats lit
   warm (an illustration, 31 Dec 2026, in place of the villa: the client asked for apartment buildings, not bungalows) */
const DUSK = { wide: "/projects/vihighar-dusk.webp", tall: "/projects/vihighar-dusk.webp" };
const SHOTS = [...KINDS.map((k) => k.src), DUSK.wide];

/*
  The opening. Over the photograph the Ekam emblem and name come in; then a short film (31 Dec 2026):
  one picture for each phrase of the voiceover, moving slowly, with the words on screen (OPENING in
  content/site.ts). There is no Enter button: it runs by itself. A browser plays sound only after the
  visitor's own tap or click, so the voice joins on the first one, at the point the film has reached
  (the music drops under it; the music itself starts then too, components/OpeningGate.tsx), and a
  small "Tap for sound" shows until it does. Skip is always there. Then the screen fades away.
  Before all that, the preloader: a small frame in the middle shows a photograph of each kind of
  Ekam's work in turn, named under it, while a counter runs from 0 to 100 with how far the page has
  loaded; at 100 the frame shows the first view's photograph and grows to fill the screen (31 Dec 2026).
  A visitor who has been in before then goes straight in.
  If the page's code never runs, the rescue line in app/layout.tsx opens the page after 12 seconds
  and this screen is hidden by its CSS.
*/
export default function Opening() {
  const [phase, setPhase] = useState<Phase>("gate");
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState(-1);
  const [scene, setScene] = useState(-1);
  const [hint, setHint] = useState(false);
  const voiceThere = useRef(false);
  const voice = useRef<HTMLAudioElement | null>(null);
  const filmStart = useRef(0);
  const clip = useRef<HTMLVideoElement>(null);
  const timers = useRef<number[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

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

  /* the voice, started at the point the film has reached; a browser lets it play only after a tap or click */
  const startVoice = useCallback(() => {
    if (!voiceThere.current || voice.current || !filmStart.current || !savedSoundOn()) return;
    const from = (performance.now() - filmStart.current) / 1000;
    if (from > OPENING.length - 2) return;
    const a = new Audio(OPENING.voice);
    voice.current = a;
    a.preload = "auto";
    const go = () => {
      a.currentTime = Math.max(0, (performance.now() - filmStart.current) / 1000);
      a.play().then(
        () => {
          duck(0.35);
          setHint(false);
        },
        () => {
          voice.current = null;
          setHint(true);
        },
      );
    };
    if (a.readyState >= 1) go();
    else a.addEventListener("loadedmetadata", go, { once: true });
  }, []);

  /* after the emblem: the film, its words, and the voice when it may play */
  const beginLines = useCallback(() => {
    setPhase("film");
    filmStart.current = performance.now();
    OPENING.scenes.forEach((sc, i) => later(sc.at * 1000, () => setScene(i)));
    OPENING.lines.forEach((l, i) => later(l.at * 1000, () => setLine(i)));
    later(OPENING.length * 1000, finish);
    startVoice();
  }, [finish, startVoice]);

  /* during the film, the visitor's first tap, click or key brings the voice in */
  useEffect(() => {
    if (phase !== "film") return;
    const kinds = ["pointerdown", "keydown", "touchend"] as const;
    const tap = () => startVoice();
    for (const k of kinds) window.addEventListener(k, tap, { passive: true });
    return () => {
      for (const k of kinds) window.removeEventListener(k, tap);
    };
  }, [phase, startVoice]);

  /* the clip plays only while its scene is on */
  useEffect(() => {
    const v = clip.current;
    if (!v) return;
    if (OPENING.scenes[scene]?.film) {
      v.currentTime = 0;
      v.play().catch(() => {});
    } else v.pause();
  }, [scene]);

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
    void fetch(OPENING.voice, { method: "HEAD" }).then(
      (r) => {
        voiceThere.current = r.ok && (r.headers.get("content-type") || "").startsWith("audio");
        if (voiceThere.current && savedSoundOn()) setHint(true);
      },
      () => {},
    );
    /*
      The preloader: how far the page has loaded (the fonts, the first photograph, the whole page),
      shown as the counter, the line along the foot of the screen (--load, 0 to 1) and which photograph
      the frame shows (data-step), all written straight onto the screen, not through React. It never
      runs faster than 2.6 s, so each photograph is seen, and never waits longer than 7 s.
    */
    const again = seenBefore();
    const done = { fonts: false, photo: false, page: false };
    void document.fonts?.ready.then(() => (done.fonts = true));
    const photo = () => {
      const img = document.querySelector<HTMLImageElement>("#top img");
      return !img || (img.complete && img.naturalWidth > 0);
    };
    const page = () => document.readyState === "complete";
    /* the frame's own photographs count too, so none shows before it has arrived */
    const arrived = () =>
      Array.from(box.current?.querySelectorAll<HTMLImageElement>("img[data-i]") ?? []).map((i) => i.complete && i.naturalWidth > 0);
    const start = performance.now();
    let shown = 0;
    let frame = 0;
    const tick = (now: number) => {
      done.photo ||= photo();
      done.page ||= page();
      const t = (now - start) / 1000;
      const here = arrived();
      const shots = here.filter(Boolean).length;
      const loaded = t > 7 ? 1 : (Number(done.fonts) + Number(done.photo) + Number(done.page) + shots) / (3 + SHOTS.length);
      const target = Math.min(loaded, t / 2.6);
      shown += (target - shown) * 0.08;
      if (target >= 1 && shown > 0.995) shown = 1;
      const el = box.current;
      if (el) {
        el.style.setProperty("--load", shown.toFixed(4));
        /* a photograph shows only once it has fully arrived: until then the frame keeps the one before */
        const want = shown >= 1 ? KINDS.length : Math.min(KINDS.length - 1, Math.floor(shown * KINDS.length));
        let step = -1;
        for (let i = 0; i <= want; i++) if (here[i] || t > 7) step = i;
        if (step >= 0) el.dataset.step = String(step);
      }
      if (count.current) count.current.textContent = String(Math.round(shown * 100));
      if (shown < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      /* loaded: the frame grows to the whole screen; then a returning visitor goes straight in, a first one sees the emblem, then the lines */
      later(250, () => {
        if (el) el.dataset.loaded = "";
        if (again) later(1600, finish);
        else
          later(1300, () => {
            setReady(true);
            later(3400, beginLines);
          });
      });
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clear();
    };
  }, [finish, beginLines]);


  if (phase === "gone") return null;

  return (
    <div
      className={styles.opening}
      ref={box}
      data-phase={phase}
      data-ready={ready ? "" : undefined}
      data-mark={OPENING.scenes[scene]?.mark ? "" : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Ekam Signature Developments"
    >
      {/* the frame: small while loading, then the whole screen */}
      <div className={styles.film} aria-hidden="true">
        {KINDS.map((k, i) => (
          <Image key={k.src} src={k.src} alt="" fill sizes="(max-width: 760px) 62vw, 300px" priority className={styles.shot} data-i={i} />
        ))}
        <Dusk index={KINDS.length} />
      </div>

      <p className={styles.kind} aria-hidden="true">
        {KINDS.map((k, i) => (
          <span key={k.label} data-i={i}>
            {k.label}
          </span>
        ))}
      </p>

      <div className={styles.loading} aria-hidden="true">
        <span className={styles.brand}>
          <Image src="/brand/ekam-emblem-md.webp" alt="" width={58} height={30} priority />
          EKAM
        </span>
        <span className={styles.count}>
          <span ref={count}>0</span>
        </span>
      </div>
      <span className={styles.bar} aria-hidden="true" />

      <div className={styles.mark}>
        <Image src="/brand/ekam-emblem-md.webp" alt="" width={186} height={96} className={styles.emblem} />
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

      {/* the film: one picture for each phrase of the voiceover */}
      <div className={styles.scenes} aria-hidden="true">
        {OPENING.scenes.map((sc, i) => (
          <div key={sc.at} className={styles.scene} data-on={i === scene ? "" : undefined} data-past={i < scene ? "" : undefined}>
            {sc.film ? (
              <video ref={clip} src={sc.film} poster={sc.src} muted playsInline preload="auto" />
            ) : sc.src ? (
              <Image src={sc.src} alt="" fill sizes="100vw" />
            ) : null}
          </div>
        ))}
      </div>

      <p className={styles.lines} aria-live="polite">
        {OPENING.lines.map((l, i) => (
          <span key={l.text + i} data-on={i === line && l.text ? "" : undefined}>
            {l.text}
          </span>
        ))}
      </p>

      {phase === "film" && hint && (
        <button type="button" className={styles.sound} onClick={() => startVoice()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" />
            <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
          </svg>
          Tap for sound
        </button>
      )}

      <button type="button" className={styles.skip} onClick={() => finish()} tabIndex={phase === "film" ? 0 : -1}>
        Skip
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}

/* the tower at dusk, wide or tall to suit the screen (one <picture>); on upright screens it is framed on the tower */
function Dusk({ index }: { index: number }) {
  const common = { alt: "", fill: true, sizes: "100vw", priority: true } as const;
  const tall = getImageProps({ ...common, src: DUSK.tall }).props.srcSet;
  const { srcSet: wide, ...rest } = getImageProps({ ...common, src: DUSK.wide }).props;
  return (
    <picture>
      <source media="(max-aspect-ratio: 9/10)" srcSet={tall} sizes="100vw" />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img {...rest} srcSet={wide} className={`${styles.shot} ${styles.duskShot}`} data-i={index} />
    </picture>
  );
}
