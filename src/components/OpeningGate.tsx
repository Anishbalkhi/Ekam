"use client";

import { useEffect, useState } from "react";
import { hasTrack, markSeen, savedSoundOn, setSound, soundOn } from "@/lib/sound";
import styles from "./sections/HeroHouse.module.css";

/*
  The opening's way in, under the emblem and the name: one "Enter" button. It shows once the
  house is drawn (html[data-stage="ready"], set by components/Intro.tsx) and tells Intro to
  open the page ("ekam:enter"). Music is on by default: the same tap starts it, which is the
  only way a browser allows sound, unless the visitor turned it off with the music seal in
  the corner (components/SoundToggle.tsx).
*/
export default function OpeningGate() {
  const [music, setMusic] = useState(false);

  useEffect(() => {
    let live = true;
    void hasTrack().then((ok) => live && setMusic(ok));
    return () => {
      live = false;
    };
  }, []);

  const enter = () => {
    markSeen();
    if (music && !soundOn()) setSound(savedSoundOn());
    window.dispatchEvent(new Event("ekam:enter"));
  };

  return (
    <div className={styles.gate}>
      <button type="button" className={styles.gateMain} onClick={enter}>
        Enter
      </button>
    </div>
  );
}
