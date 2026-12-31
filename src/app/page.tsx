import { Suspense, type ComponentType } from "react";
import Opening from "@/components/Opening";
import OpeningGate from "@/components/OpeningGate";
import Reveal from "@/components/Reveal";
import TopBar from "@/components/TopBar";
import SoundToggle from "@/components/SoundToggle";
import WhatsApp from "@/components/WhatsApp";
import Contact from "@/components/sections/Contact";
import Flyover from "@/components/sections/Flyover";
import Footprint from "@/components/sections/Footprint";
import HeroHouse from "@/components/sections/HeroHouse";
import Kinds from "@/components/sections/Kinds";
import Landing from "@/components/sections/Landing";
import Highlights from "@/components/sections/Highlights";
import Leadership from "@/components/sections/Leadership";
import Projects from "@/components/sections/Projects";
import Quote from "@/components/sections/Quote";
import Reasons from "@/components/sections/Reasons";
import Rooms from "@/components/sections/Rooms";
import Signature from "@/components/sections/Signature";
import SiteFoot from "@/components/sections/SiteFoot";
import Space from "@/components/sections/Space";
import Statement from "@/components/sections/Statement";
import { FLOW, type SectionKind } from "@/content/site";

/*
  The page is drawn from FLOW in content/site.ts: the order the visitor
  meets the sections in (the first view, what Ekam builds, who Ekam is, the
  developments, where they build, values, the people, the enquiry), and the
  footer always ends it. To reorder the page, or reuse it for another
  project, change content/site.ts; TEMPLATE.md explains how.

  Since 30 Dec 2026 the page opens on a photograph (sections/Landing.tsx)
  instead of the 3D house; the house walk-through, the room tour, the moving
  tagline and the quote are still mapped here but out of FLOW, kept for later.
  The opening (components/Opening.tsx) shows the emblem, Enter with or
  without sound, then Ekam's lines with the music; on later visits the
  music starts on the first tap (components/OpeningGate.tsx).
*/
const SECTIONS: Record<SectionKind, ComponentType<{ id: string }>> = {
  landing: Landing,
  kinds: Kinds,
  walkthrough: HeroHouse,
  about: Statement,
  rooms: Rooms,
  flyover: Flyover,
  signature: Signature,
  reasons: Reasons,
  highlights: Highlights,
  footprint: Footprint,
  projects: Projects,
  quote: Quote,
  leadership: Leadership,
  closing: Space,
  contact: Contact,
};

export default function Home() {
  return (
    <>
      <Opening />
      <OpeningGate />
      <Reveal />
      <TopBar home />
      <main>
        {FLOW.map(({ kind, id }) => {
          const Section = SECTIONS[kind];
          /* each section its own Suspense boundary, so React starts the page up in small pieces and the
             preloader above keeps moving meanwhile, instead of one long freeze (31 Dec 2026) */
          return (
            <Suspense key={id}>
              <Section id={id} />
            </Suspense>
          );
        })}
      </main>
      <Suspense>
        <SiteFoot />
      </Suspense>
      <SoundToggle />
      <WhatsApp />
    </>
  );
}
