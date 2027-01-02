import Image from "next/image";
import { HERO } from "@/content/home";
import ui from "./ui.module.css";
import s from "./Hero.module.css";

/*
  The new first view (2 Jan 2027), after the Theme 02 page the client chose: a pearl panel
  with Ekam's own line and two buttons, beside a large photo of a calm home. The words rise
  in one by one and the photo settles slowly as the page opens.
*/
export default function Hero({ id }: { id: string }) {
  return (
    <section id={id} className={s.hero}>
      <div className={s.panel}>
        <div className={s.copy}>
          <div className={`${ui.label} ${s.in}`} style={{ ["--i" as string]: 0 }}>{HERO.label}</div>
          <h1 className={`${ui.display} ${s.title} ${s.in}`} style={{ ["--i" as string]: 1 }}>
            {HERO.lead} <span className={ui.accent}>{HERO.gold}</span>
          </h1>
          <div className={`${s.actions} ${s.in}`} style={{ ["--i" as string]: 2 }}>
            <a href={HERO.primary.href} className={ui.button}>{HERO.primary.label}</a>
            <a href={HERO.secondary.href} className={ui.ghost}>{HERO.secondary.label}</a>
          </div>
        </div>
        <div className={`${s.foot} ${s.in}`} style={{ ["--i" as string]: 3 }}>
          <span className={s.tagline}>{HERO.tagline}</span>
          <span className={s.venture}>{HERO.venture}</span>
        </div>
      </div>
      <div className={s.photo}>
        <Image src={HERO.image} alt={HERO.alt} fill priority sizes="(max-width: 900px) 100vw, 60vw" className={s.img} />
        <div className={s.shade} aria-hidden />
      </div>
    </section>
  );
}
