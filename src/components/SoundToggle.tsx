"use client";

import { useEffect, useState } from "react";
import { hasTrack, savedSoundOn, seenBefore, setSound, soundOn, subscribe } from "@/lib/sound";
import styles from "./SoundToggle.module.css";

/*
  The music switch: a slim tab on the right edge, halfway down the screen, reading "Sound on" or
  "Sound off" from top to bottom, with four small bars over the words that dance while the music
  plays and lie flat when it is off (it replaced a round seal in the bottom corner, 28 Dec 2026).
  It shows once the opening is done and stays on every screen after. It only shows when there is
  a music file.

  Music is on by default. Before Enter it shows the visitor's wish (on unless they turned it
  off); tapping it then starts or stops the music at once, since a tap is what a browser needs
  before it allows sound. On a later visit the opening is short and has no buttons, so a
  visitor who left the sound on hears it again from their first tap or key press.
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
    const resume = () => {
      off();
      if (!soundOn()) setSound(true);
    };
    const off = () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
    };
    void hasTrack().then((ok) => {
      if (!live) return;
      setMusic(ok);
      setWish(savedSoundOn());
      if (ok && seenBefore() && savedSoundOn()) {
        window.addEventListener("pointerdown", resume, { once: true });
        window.addEventListener("keydown", resume, { once: true });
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
