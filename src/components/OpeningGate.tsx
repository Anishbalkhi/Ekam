"use client";

import { useEffect, useState } from "react";
import { hasTrack, markSeen, savedSoundOn, setSound } from "@/lib/sound";
import styles from "./sections/HeroHouse.module.css";

/*
  The opening's way in, under the emblem and the name. It shows once the house is drawn
  (html[data-stage="ready"], set by components/Intro.tsx): one "Enter" button and, beside
  it, a small round music switch that starts on. Enter tells Intro to open the page
  ("ekam:enter") and, if the switch is on, starts the music with the same tap, which is
  the only way a browser allows sound. Without a music file only "Enter" shows.
*/
export default function OpeningGate() {
  const [music, setMusic] = useState(false);
  const [withSound, setWithSound] = useState(true);

  useEffect(() => {
    let live = true;
    void hasTrack().then((ok) => {
      if (!live) return;
      setWithSound(savedSoundOn());
      setMusic(ok);
    });
    return () => {
      live = false;
    };
  }, []);

  const enter = () => {
    markSeen();
    if (music) setSound(withSound);
    window.dispatchEvent(new Event("ekam:enter"));
  };

  return (
    <div className={styles.gate}>
      <button type="button" className={styles.gateMain} onClick={enter}>
        Enter
      </button>
      {music && (
        <button
          type="button"
          className={styles.gateSound}
          aria-pressed={withSound}
          aria-label={withSound ? "Music on: enter with music" : "Music off: enter without music"}
          title={withSound ? "Music on" : "Music off"}
          onClick={() => setWithSound((v) => !v)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
            {withSound ? (
              <>
                <path className={styles.gateWave} d="M15.5 9a4.2 4.2 0 0 1 0 6" />
                <path className={styles.gateWave} d="M18 6.5a7.8 7.8 0 0 1 0 11" />
              </>
            ) : (
              <path className={styles.gateWave} d="M16 9.5l5 5M21 9.5l-5 5" />
            )}
          </svg>
        </button>
      )}
    </div>
  );
}
