"use client";

import Image from "next/image";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { OPENING } from "@/content/site";
import { mark } from "@/lib/boot";
import { duck, markSeen, savedSoundOn } from "@/lib/sound";
import styles from "./Opening.module.css";

type Phase = "gate" | "out" | "gone";

/*
  New design (2 Jan 2027): the same opening as components/Opening.tsx (same timing, voice, Skip and rescue), restyled
  in pearl and gold and laid out like the new hero: the words on a pearl panel on the left, the photographs on the
  right (on a phone, the photographs on top), so it fades straight into the first screen of the page.

  The opening: a preloader of about 11 s (31 Dec 2026). Full-screen photographs of new buildings (OPENING.shots
  in content/site.ts: a tower, a plotted community, an office, a lobby, a tower at night) come one by one, each
  drifting slowly, in time with a short voiceover whose words (OPENING.lines) come up over them. The emblem
  and name sit top left, the counter and the loading line at the foot. At 100 the screen fades into the page.
  There is no Enter button: it runs by itself. A browser plays sound only after the visitor's own tap or
  click, so the voice joins on the first one, at the point the preloader has reached (the music drops under
  it; the music itself starts then too, components/OpeningGate.tsx); a small "Tap for sound" shows until it
  does. The words and pictures run either way. Skip shows only once everything has loaded.
  Every visit, first or not, gets the whole preloader with its words and voice.
  If the page's code never runs, the rescue line in app/layout.tsx opens the page after 12 seconds and this
  screen is hidden by its CSS.
*/
export default function Opening() {
  const [phase, setPhase] = useState<Phase>("gate");
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState(-1);
  const groups = Array.from(new Set(OPENING.lines.map((l) => l.group)))
    .filter((g) => g > 0)
    .map((g) => ({ group: g, lines: OPENING.lines.map((l, i) => ({ ...l, i })).filter((l) => l.group === g) }));
  const [shot, setShot] = useState(0);
  const [hint, setHint] = useState(false);
  const voiceThere = useRef(false);
  const voice = useRef<HTMLAudioElement | null>(null);
  const openStart = useRef(0);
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

  /* the voice, started at the point the preloader has reached; a browser lets it play only after a tap or click */
  const startVoice = useCallback(() => {
    if (!voiceThere.current || voice.current || !openStart.current || !savedSoundOn()) return;
    const at = () => (performance.now() - openStart.current) / 1000;
    if (at() > OPENING.length - 1.5) return;
    const a = new Audio(OPENING.voice);
    voice.current = a;
    a.preload = "auto";
    const go = () => {
      a.currentTime = Math.max(0, at());
      a.play().then(
        () => {
          duck(0.35);
          setHint(false);
          a.addEventListener("ended", () => duck(1), { once: true });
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

  /* while the preloader runs, the visitor's first tap, click or key brings the voice in */
  useEffect(() => {
    if (phase !== "gate") return;
    const kinds = ["pointerdown", "keydown", "touchend"] as const;
    const tap = () => startVoice();
    for (const k of kinds) window.addEventListener(k, tap, { passive: true });
    return () => {
      for (const k of kinds) window.removeEventListener(k, tap);
    };
  }, [phase, startVoice]);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.stage === "revealed") {
      const t = window.setTimeout(() => setPhase("gone"), 0);
      mark("scene");
      mark("reveal");
      return () => window.clearTimeout(t);
    }
    root.dataset.opening = "";
    root.dataset.stage = "opening";
    root.classList.add("lock");
    window.scrollTo(0, 0);
    openStart.current = performance.now();
    /* every visit gets the whole preloader with its words and voice (the user's choice, 31 Dec 2026); a returning visitor used to get a quicker one */
    const again = false;
    OPENING.shots.forEach((s, i) => i && later(s.at * (again ? 450 : 1000), () => setShot(i)));
    if (!again) {
      OPENING.lines.forEach((l, i) => later(l.at * 1000, () => setLine(i)));
      void fetch(OPENING.voice, { method: "HEAD" }).then(
        (r) => {
          voiceThere.current = r.ok && (r.headers.get("content-type") || "").startsWith("audio");
          if (voiceThere.current && savedSoundOn()) {
            setHint(true);
            startVoice(); // plays at once if this browser already allows sound here
          }
        },
        () => {},
      );
    }
    /*
      How far the page has loaded (the fonts, the first view's picture, the whole page, the pictures here), shown as the counter and the line along the foot of the screen (--load, 0 to 1), written straight onto the screen, not through React. It never runs faster
      than 10.6 s (the voiceover's length), and never waits longer than
      13 s. Once everything has really arrived, Skip shows (data-ready).
    */
    const done = { fonts: false, photo: false, page: false };
    void document.fonts?.ready.then(() => (done.fonts = true));
    /* the first view's picture: whichever of its pictures this screen actually shows (the others never download) */
    const photo = () => {
      const shown = Array.from(document.querySelectorAll<HTMLImageElement>("#top img")).filter((i) => i.getClientRects().length > 0);
      return shown.length === 0 || shown.some((i) => i.complete && i.naturalWidth > 0);
    };
    const page = () => document.readyState === "complete";
    const own = () =>
      Array.from(box.current?.querySelectorAll<HTMLImageElement>("img") ?? []).filter((i) => i.complete && i.naturalWidth > 0).length;
    const start = performance.now();
    let shown = 0;
    let frame = 0;
    const tick = (now: number) => {
      done.photo ||= photo();
      done.page ||= page();
      const t = (now - start) / 1000;
      /* everything really loaded: only then does Skip show (never on a timer); after 13 s the counter finishes anyway, so a slow connection is never kept out */
      const all = (Number(done.fonts) + Number(done.photo) + Number(done.page) + Math.min(own(), 1)) / 4;
      const loaded = t > 13 ? 1 : all;
      if (all >= 1) setReady(true);
      const target = Math.min(loaded, t / (again ? 2.6 : 10.6));
      shown += (target - shown) * 0.08;
      if (target >= 1 && shown > 0.995) shown = 1;
      const el = box.current;
      if (el) el.style.setProperty("--load", shown.toFixed(4));
      if (count.current) count.current.textContent = String(Math.round(shown * 100)).padStart(2, "0");
      if (shown < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      /* done: the screen fades into the page */
      if (el) el.dataset.loaded = "";
      later(700, finish);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clear();
    };
  }, [finish, startVoice]);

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
      {/* the pictures, one by one */}
      <div className={styles.shots} aria-hidden="true">
        {/* only three pictures exist at a time: the one fading out, the one on screen and the next, already
            downloading; the first is fetched first, before anything else on the page */}
        {OPENING.shots.map((s, i) =>
          i < shot - 1 || i > shot + 1 ? null : (
            <div key={s.src} className={styles.shot} data-on={i === shot ? "" : undefined} data-past={i < shot ? "" : undefined}>
              <Image
                src={s.src}
                alt=""
                fill
                sizes="100vw"
                quality={90} /* full-size originals (2720 wide), kept sharp: they fill the screen and are drawn a little larger */
                priority={i === 0}
                loading="eager"
                style={{ objectPosition: `${s.x}% 50%` }}
              />
            </div>
          ),
        )}
        <span className={styles.kind}>
          {OPENING.shots.map((s, i) => (
            <span key={s.kind} data-on={i === shot ? "" : undefined}>
              {s.kind}
            </span>
          ))}
        </span>
        <small className={styles.illus}>Illustrations</small>
      </div>

      <div className={styles.brand} aria-hidden="true">
        <Image src="/brand/ekam-emblem-md.webp" alt="" width={186} height={96} priority className={styles.emblem} />
        <span>
          <b>EKAM</b>
          <i>Signature Developments</i>
        </span>
      </div>

      {/* the name and the venture stay at the top; below them each spoken group takes the middle in turn, rising word by word, a word between underscores in rose gold */}
      <div className={styles.words} aria-live="polite">
        {OPENING.lines
          .map((l, i) => ({ ...l, i }))
          .filter((l) => l.group === 0)
          .map((l) => (
            <span key={l.text} className={l.kind === "name" ? styles.name : styles.sub} data-on={l.i <= line ? "" : undefined}>
              {l.text}
            </span>
          ))}
        <span className={styles.stage}>
          {groups.map((g) => {
            const first = g.lines[0].i;
            const later = groups.find((h) => h.lines[0].i > first && h.lines[0].i <= line);
            return (
              <span
                key={g.group}
                className={styles.group}
                data-on={first <= line && !later ? "" : undefined}
                data-past={later ? "" : undefined}
              >
                {g.lines.map((l) =>
                  l.kind === "note" ? (
                    <span key={l.text} className={styles.note} data-on={l.i <= line ? "" : undefined}>
                      {l.text}
                    </span>
                  ) : (
                    <span key={l.text} className={styles.say} data-on={l.i <= line ? "" : undefined}>
                      {l.text.split(" ").map((w, j) => (
                        <span key={j} className={styles.word} style={{ "--i": j } as CSSProperties}>
                          <span className={/^_.*_$/.test(w) ? styles.key : undefined}>{w.replace(/_/g, "")}</span>
                        </span>
                      ))}
                    </span>
                  ),
                )}
              </span>
            );
          })}
        </span>
      </div>

      <div className={styles.meta} aria-hidden="true">
        <small>Loading</small>
        <span className={styles.count}>
          <span ref={count}>00</span>
        </span>
      </div>
      <span className={styles.bar} aria-hidden="true" />

      {phase === "gate" && hint && (
        <button type="button" className={styles.sound} onClick={() => startVoice()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" />
            <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
          </svg>
          <span>Tap for sound</span>
        </button>
      )}

      <button type="button" className={styles.skip} onClick={() => finish()} tabIndex={ready ? 0 : -1}>
        Skip
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
