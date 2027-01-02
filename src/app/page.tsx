import Reveal from "@/components/Reveal";
import Developments from "@/components/v2/Developments";
import Feeling from "@/components/v2/Feeling";
import Foot from "@/components/v2/Foot";
import Founders from "@/components/v2/Founders";
import Hero from "@/components/v2/Hero";
import Landmark from "@/components/v2/Landmark";
import Legacy from "@/components/v2/Legacy";
import Opening from "@/components/v2/Opening";
import OpeningGate from "@/components/OpeningGate";
import TopBar from "@/components/v2/TopBar";
import Values from "@/components/v2/Values";
import Visit from "@/components/v2/Visit";
import s from "./home.module.css";

/*
  The new home page (new design, started 2 Jan 2027, branch redesign/values).
  Built one section at a time, in the agreed order: opening, hero, founders,
  values, the feeling of home, the one 3D moment (Vihighar), developments,
  the legacy quote, book a visit, footer. Words and pictures: content/home.ts.
  The previous home page is in git history (branch redesign/premium).
*/
export default function Home() {
  return (
    <main className={s.page}>
      <Opening />
      <OpeningGate />
      <TopBar />
      <Hero id="top" />
      <Founders id="founders" />
      <Values id="values" />
      <Feeling id="feeling" />
      <Landmark id="vihighar" />
      <Developments id="developments" />
      <Legacy id="legacy" />
      <Visit id="contact" />
      <Foot />
      <Reveal />
    </main>
  );
}
