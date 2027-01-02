import Image from "next/image";
import { FOUNDERS } from "@/content/home";
import ui from "./ui.module.css";
import s from "./Founders.module.css";

/*
  The founders (new design, 2 Jan 2027). A quiet intro on the left that stays in place
  while the two portraits pass beside it, the second set a little lower, like pages of a
  magazine. Until Ekam sends the portraits, each frame shows the founder's initials.
*/
export default function Founders({ id }: { id: string }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <div className={`${ui.wrap} ${s.grid}`}>
        <div className={s.intro} data-reveal>
          <div className={ui.label}>{FOUNDERS.label}</div>
          <h2 id={`${id}-title`} className={`${ui.h2} ${s.title}`}>
            {FOUNDERS.title} <span className={ui.accent}>{FOUNDERS.gold}</span>
          </h2>
          <p className={`${ui.lead} ${s.line}`}>{FOUNDERS.line}</p>
          <div className={s.venture}>{FOUNDERS.venture}</div>
          <a href={FOUNDERS.more.href} className={ui.link}>{FOUNDERS.more.label}</a>
        </div>

        <div className={s.people}>
          {FOUNDERS.people.map((p) => (
            <article key={p.name} className={s.person} data-reveal>
              <div className={s.frame}>
                {p.photo ? (
                  <Image src={p.photo} alt={`Portrait of ${p.name}`} fill sizes="(max-width: 900px) 90vw, 30vw" className={s.img} />
                ) : (
                  <div className={s.initials} aria-hidden>
                    <span>{p.initials}</span>
                    <small>Portrait to come</small>
                  </div>
                )}
              </div>
              <div className={s.role}>{p.role}</div>
              <h3 className={`${ui.h3} ${s.name}`}>{p.name}</h3>
              <div className={s.focus}>{p.focus}</div>
              <p className={ui.text}>{p.short}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
