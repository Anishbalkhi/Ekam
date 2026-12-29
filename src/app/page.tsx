import type { ComponentType } from "react";
import { preload } from "react-dom";
import Intro from "@/components/Intro";
import SoundToggle from "@/components/SoundToggle";
import WhatsApp from "@/components/WhatsApp";
import Contact from "@/components/sections/Contact";
import Flyover from "@/components/sections/Flyover";
import Footprint from "@/components/sections/Footprint";
import HeroHouse from "@/components/sections/HeroHouse";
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
  meets the sections in (arrive, who Ekam is, inside, the tagline, values,
  where they build, their projects, their commitment, the people), and the
  footer, "Book a visit", always ends it. To reorder the page, or reuse it
  for another project, change content/site.ts; TEMPLATE.md explains how.

  The 3D sections (walk-through, rooms) are built round this house's
  model and keep their own ids (top, rooms). The flyover round the outside
  (id outside) is still mapped here but out of FLOW since 28 Dec 2026. The rest take
  the id given in FLOW. Two earlier versions of the walk-through are kept,
  unused: the arch gate (sections/Hero.tsx) and the ring of words
  (sections/HeroRing.tsx).
*/
const SECTIONS: Record<SectionKind, ComponentType<{ id: string }>> = {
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
  /* the 3D house and the decoder for its packed shapes: asked for as the page starts, not once its scripts have run */
  preload("/house/house.glb", { as: "fetch", crossOrigin: "anonymous" });
  preload("/draco/draco_wasm_wrapper.js", {
    as: "fetch",
    crossOrigin: "anonymous",
  });
  preload("/draco/draco_decoder.wasm", {
    as: "fetch",
    crossOrigin: "anonymous",
  });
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
      <WhatsApp />
    </>
  );
}
