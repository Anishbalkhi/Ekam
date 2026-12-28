"use client";

import { useEffect, useState } from "react";
import { hasTrack, savedSoundOn, seenBefore, setSound, soundOn, subscribe } from "@/lib/sound";
import styles from "./SoundToggle.module.css";

/*
  The music switch in the bottom corner: a small gold seal with "Sound on" turning slowly round
  its edge and four bars in the middle that move while the music plays. It appears on the
  opening with the Enter button and stays on every screen after. It only shows when there is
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
  const words = shown ? "Sound on · Sound on · " : "Sound off · Sound off · ";

  return (
    <button
      type="button"
      className={styles.toggle}
      data-on={shown || undefined}
      aria-pressed={shown}
      aria-label={shown ? "Turn the music off" : "Turn the music on"}
      title={shown ? "Music off" : "Music on"}
      onClick={() => setSound(!shown)}
    >
      <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden="true">
        <defs>
          <path id="ekam-sound-ring" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" />
        </defs>
        <text>
          <textPath href="#ekam-sound-ring" textLength="236" lengthAdjust="spacing">
            {words}
          </textPath>
        </text>
      </svg>
      <span className={styles.bars} data-on={shown || undefined} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
