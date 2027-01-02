import Image from "next/image";
import { LEGACY } from "@/content/home";
import s from "./Legacy.module.css";

/*
  The legacy quote (new design, 2 Jan 2027): the one dark moment of the page, just before the pearl visit form.
  A house at dusk fills the width under a warm shade; the emblem, then the deck's tagline in two lines (the second in
  gold), rising in one after the other. The photo settles slowly as the section passes.
*/
export default function Legacy({ id }: { id: string }) {
  return (
    <section id={id} className={s.section} aria-label="Our promise">
      <div className={s.photo} aria-hidden="true">
        <Image src={LEGACY.image} alt="" fill sizes="100vw" className={s.img} />
      </div>
      <div className={s.shade} aria-hidden="true" />

      <figure className={s.inner} data-reveal-group>
        <Image src={LEGACY.mark} alt="" width={56} height={56} className={s.mark} />
        <blockquote className={s.quote}>
          <p>
            <span className={s.line}>{LEGACY.lines[0]}</span>
            <span className={`${s.line} ${s.gold}`}>{LEGACY.lines[1]}</span>
          </p>
        </blockquote>
        <figcaption className={s.credit}>
          <span>{LEGACY.credit}</span>
          <span className={s.dot} aria-hidden="true" />
          <span>{LEGACY.venture}</span>
        </figcaption>
      </figure>
    </section>
  );
}
