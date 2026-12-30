"use client";

import { useEffect } from "react";
import { hasTrack, markSeen, savedSoundOn, setSound, soundOn } from "@/lib/sound";

/*
  For a visitor who has been in before, the opening (components/Opening.tsx) shows only the emblem
  and opens by itself. Music is still on by default, but a browser only allows sound after the
  visitor's own tap, click or key, so it starts on the first one
  (unless the visitor turned it off with the music tab on the right edge, components/SoundToggle.tsx).
*/
export default function OpeningGate() {
  useEffect(() => {
    let live = true;
    let music = false;
    void hasTrack().then((ok) => (music = ok && live));
    const kinds = ["pointerdown", "keydown", "touchend"] as const;
    const first = () => {
      for (const k of kinds) window.removeEventListener(k, first, true);
      markSeen();
      if (music && !soundOn()) setSound(savedSoundOn());
    };
    for (const k of kinds) window.addEventListener(k, first, { capture: true, passive: true });
    return () => {
      live = false;
      for (const k of kinds) window.removeEventListener(k, first, true);
    };
  }, []);

  return null;
}
