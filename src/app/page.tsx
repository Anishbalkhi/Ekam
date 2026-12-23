import Intro from "@/components/Intro";
import HeroHouse from "@/components/sections/HeroHouse";
import Details from "@/components/sections/Details";
import Line from "@/components/sections/Line";
import Name from "@/components/sections/Name";
import SiteFoot from "@/components/sections/SiteFoot";
import Story from "@/components/sections/Story";
import Visit from "@/components/sections/Visit";

/*
  Section 1 is the house walk-through. After it: the name (2), the idea (3),
  five things in the house (4), the arch drawn as one line (5) and the
  invitation to visit (6); then the footer, where "Book a visit" lands.
  Two earlier versions of section 1 are kept, unused: the arch gate
  (sections/Hero.tsx) and the ring of words (sections/HeroRing.tsx).
*/
export default function Home() {
  return (
    <>
      <Intro />
      <main>
        <HeroHouse />
        <Name />
        <Story />
        <Details />
        <Line />
        <Visit />
      </main>
      <SiteFoot />
    </>
  );
}
