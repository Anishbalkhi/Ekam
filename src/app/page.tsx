import Intro from "@/components/Intro";
import HeroHouse from "@/components/sections/HeroHouse";
import Rooms from "@/components/sections/Rooms";

/*
  The site is built one section at a time. Section 1 is the house walk-through,
  section 2 the house room by room on two rolling boxes. There is no footer
  for now: "Book a visit" in the top bar waits for Ekam's contact details.
  Two earlier versions of section 1 are kept, unused: the arch gate
  (sections/Hero.tsx) and the ring of words (sections/HeroRing.tsx).
*/
export default function Home() {
  return (
    <>
      <Intro />
      <main>
        <HeroHouse />
        <Rooms />
      </main>
    </>
  );
}
