"use client";

import { STOPS, type Stop } from "@/lib/walk";

/*
  A link that goes straight to one room of the walk-through in section 1: it
  sets the page at that room's place in the section's scroll, and the 3D
  house picks up there (see "snap" in three/houseStage.ts). Without scripts it
  is a plain link to the top of section 1.
*/
export default function RoomLink({ to, className, children }: { to: Stop; className?: string; children: React.ReactNode }) {
  function go(ev: React.MouseEvent<HTMLAnchorElement>) {
    const section = document.getElementById("top");
    if (!section) return;
    ev.preventDefault();
    const run = section.offsetHeight - window.innerHeight;
    window.scrollTo({ top: section.offsetTop + run * STOPS[to], behavior: "instant" });
  }

  return (
    <a href="#top" className={className} onClick={go}>
      {children}
    </a>
  );
}
