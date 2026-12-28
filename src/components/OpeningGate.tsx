"use client";

import { useEffect, useState } from "react";
import { hasTrack, markSeen, setSound } from "@/lib/sound";
import styles from "./sections/HeroHouse.module.css";

/*
  The opening's way in, under the emblem and the name. It shows once the house is drawn
  (html[data-stage="ready"], set by components/Intro.tsx). "Enter with sound" starts the
  music with the tap, which is the only way a browser allows it; "Enter without sound"
  keeps it quiet. Either one tells Intro to open the page ("ekam:enter"). Without a
  music file there is one button, "Enter".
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

  const enter = (sound: boolean) => {
    markSeen();
    if (music) setSound(sound);
    window.dispatchEvent(new Event("ekam:enter"));
  };

  return (
    <div className={styles.gate}>
      {music ? (
        <>
          <button type="button" className={styles.gateMain} onClick={() => enter(true)}>
            Enter with sound
          </button>
          <button type="button" className={styles.gateQuiet} onClick={() => enter(false)}>
            Enter without sound
          </button>
        </>
      ) : (
        <button type="button" className={styles.gateMain} onClick={() => enter(false)}>
          Enter
        </button>
      )}
    </div>
  );
}
