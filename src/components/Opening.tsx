"use client";

import Image, { getImageProps } from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { OPENING, PROJECTS } from "@/content/site";
import { mark } from "@/lib/boot";
import { duck, markSeen, seenBefore } from "@/lib/sound";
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
  The opening (stage 5 of the redesign, 30 Dec 2026). Over the photograph the Ekam emblem and name
  come in; a few seconds later Ekam's own lines (OPENING in content/site.ts) follow one by one, and
  the voiceover once its file is there (the music drops under the voice). There is no Enter button
  (removed 31 Dec 2026): it runs by itself, and since a browser plays sound only after the
  visitor's own tap or click, the music starts on the first one (components/OpeningGate.tsx).
  Skip is always there. Then the screen fades away.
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
  const voiceThere = useRef(false);
  const voice = useRef<HTMLAudioElement | null>(null);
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

  /* after the emblem: Ekam's lines, and the voice if the browser lets it play (only after a tap or click) */
  const beginLines = useCallback(() => {
    setPhase("film");
    OPENING.lines.forEach((l, i) => later(l.at * 1000, () => setLine(i)));
    const byTime = () => later(OPENING.length * 1000, finish);
    if (!voiceThere.current) return byTime();
    const a = new Audio(OPENING.voice);
    voice.current = a;
    a.addEventListener("ended", () => later(900, finish));
    a.play().then(
      () => {
        duck(0.35);
        later(60000, finish); // never hold the page longer than a minute
      },
      () => {
        voice.current = null;
        byTime();
      },
    );
  }, [finish]);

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
      (r) => (voiceThere.current = r.ok && (r.headers.get("content-type") || "").startsWith("audio")),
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
