"use client";

import { useEffect, useState } from "react";
import { hasTrack, savedSoundOn, setSound, soundOn, subscribe, trySound } from "@/lib/sound";
import styles from "./SoundToggle.module.css";

/*
  The music switch: a slim tab on the right edge, halfway down the screen, reading "Sound on" or
  "Sound off" from top to bottom, with four small bars over the words that dance while the music
  plays and lie flat when it is off (it replaced a round seal in the bottom corner, 28 Dec 2026).
  It shows once the opening is done and stays on every screen after. It only shows when there is
  a music file.

  Music is on by default (the user's choice, 31 Dec 2026). It starts at once where the browser
  allows sound without a tap, and otherwise from the visitor's first tap, click or key anywhere,
  first visit or not. Until then the switch shows the visitor's wish (on unless they turned it off).
*/
export default function SoundToggle() {
  const [music, setMusic] = useState(false);
  const [on, setOn] = useState(false);
  const [touched, setTouched] = useState(false);
  const [wish, setWish] = useState(true);

  useEffect(() => {
    let live = true;
    const stop = subscribe(() => {
      setTouched(true);
      setOn(soundOn());
    });
    const resume = (e: Event) => {
      if ((e.target as Element | null)?.closest?.("[data-sound-switch]")) return; // a tap on the switch itself is the switch's own choice
      off();
      if (!soundOn()) setSound(true);
    };
    const kinds = ["pointerdown", "keydown", "touchend", "click"] as const;
    const off = () => {
      for (const k of kinds) window.removeEventListener(k, resume);
    };
    void hasTrack().then((ok) => {
      if (!live) return;
      setMusic(ok);
      setWish(savedSoundOn());
      /* on by default, on every visit: at once if the browser allows it, else from the first tap, click or key */
      if (ok && savedSoundOn()) {
        for (const k of kinds) window.addEventListener(k, resume, { passive: true });
        void trySound();
      }
    });
    return () => {
      live = false;
      stop();
      off();
    };
  }, []);

  if (!music) return null;

  const shown = touched ? on : wish;
  return (
    <button
      type="button"
      className={styles.toggle}
      data-sound-switch=""
      data-on={shown || undefined}
      aria-pressed={shown}
      aria-label={shown ? "Turn the music off" : "Turn the music on"}
      onClick={() => setSound(!shown)}
    >
      <span className={styles.bars} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className={styles.word} aria-hidden="true">
        Sound <em>{shown ? "on" : "off"}</em>
      </span>
    </button>
  );
}
