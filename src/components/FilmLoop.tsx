"use client";

import { useEffect, useRef, useState } from "react";

/*
  A short silent clip that plays on a loop once it is on screen (a project's film, content/site.ts). It waits off
  screen, and for visitors who ask for reduced motion it stays on its first still with a play button instead.
*/
export default function FilmLoop({ src, poster, label, className }: { src: string; poster: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(calm);
    if (calm) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => setStill(true));
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
  };

  return (
    <div className={className}>
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {(still || playing) && (
        <button type="button" onClick={toggle} aria-pressed={!playing} data-film-toggle="">
          <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span> {playing ? "Pause" : "Play"}
        </button>
      )}
    </div>
  );
}
