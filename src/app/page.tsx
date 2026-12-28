import type { ComponentType } from "react";
import Intro from "@/components/Intro";
import SoundToggle from "@/components/SoundToggle";
import Flyover from "@/components/sections/Flyover";
import HeroHouse from "@/components/sections/HeroHouse";
import Highlights from "@/components/sections/Highlights";
import Quote from "@/components/sections/Quote";
import Reasons from "@/components/sections/Reasons";
import Rooms from "@/components/sections/Rooms";
import SiteFoot from "@/components/sections/SiteFoot";
import Space from "@/components/sections/Space";
import Statement from "@/components/sections/Statement";
import { FLOW, type SectionKind } from "@/content/site";

/*
  The page is drawn from FLOW in content/site.ts: the order the visitor
  meets the sections in, read as one visit to the home (arrive, who builds
  it, inside, outside, why, the details, belief, the last word), and the
  footer, "Book a visit", always ends it. To reorder the page, or reuse it
  for another project, change content/site.ts; TEMPLATE.md explains how.

  The 3D sections (walk-through, rooms, flyover) are built round this
  house's model and keep their own ids (top, rooms, outside). The rest take
  the id given in FLOW. Two earlier versions of the walk-through are kept,
  unused: the arch gate (sections/Hero.tsx) and the ring of words
  (sections/HeroRing.tsx).
*/
const SECTIONS: Record<SectionKind, ComponentType<{ id: string }>> = {
  walkthrough: HeroHouse,
  about: Statement,
  rooms: Rooms,
  flyover: Flyover,
  reasons: Reasons,
  highlights: Highlights,
  quote: Quote,
  closing: Space,
};

export default function Home() {
  return (
    <>
      <Intro />
      <main>
        {FLOW.map(({ kind, id }) => {
          const Section = SECTIONS[kind];
          return <Section key={id} id={id} />;
        })}
      </main>
      <SiteFoot />
      <SoundToggle />
    </>
  );
}
