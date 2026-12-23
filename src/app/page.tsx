import Intro from "@/components/Intro";
import HeroHouse from "@/components/sections/HeroHouse";
import SiteFoot from "@/components/sections/SiteFoot";

/*
  The site is built one section at a time. Section 1 is the house walk-through;
  the footer under it gives "Book a visit" somewhere to land.
  Two earlier versions of section 1 are kept, unused: the arch gate
  (sections/Hero.tsx) and the ring of words (sections/HeroRing.tsx).
*/
export default function Home() {
  return (
    <>
      <Intro />
      <main>
        <HeroHouse />
      </main>
      <SiteFoot />
    </>
  );
}
