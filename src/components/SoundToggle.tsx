"use client";

import { useEffect, useState } from "react";
import { hasTrack, savedSoundOn, seenBefore, setSound, soundOn, subscribe } from "@/lib/sound";
import styles from "./SoundToggle.module.css";

/*
  The small sound switch that stays in the corner of every screen once the page is open:
  four little bars that move while the music plays and lie flat when it is off. It only
  shows when there is a music file.

  On a later visit the opening is short and has no buttons, so a visitor who left the sound
  on hears it again from their first tap or key press (browsers allow sound only after one).
*/
export default function SoundToggle() {
  const [music, setMusic] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    let live = true;
    const stop = subscribe(() => setOn(soundOn()));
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

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-pressed={on}
      aria-label={on ? "Turn the music off" : "Turn the music on"}
      title={on ? "Music off" : "Music on"}
      onClick={() => setSound(!on)}
    >
      <span className={styles.bars} data-on={on || undefined} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
