import Image from "next/image";
import { FEELING } from "@/content/home";
import ui from "./ui.module.css";
import s from "./Feeling.module.css";

/*
  The feeling of home (new design, 2 Jan 2027). Three rows, morning to evening: a large
  photo and a short text, swapping sides row by row. Each photo drifts a little slower
  than the page as it passes (done by the browser on scroll, no script), and the text
  rises in beside it.
*/
export default function Feeling({ id }: { id: string }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <div className={ui.wrap}>
        <div className={s.head} data-reveal>
          <div className={ui.label}>{FEELING.label}</div>
          <h2 id={`${id}-title`} className={`${ui.h2} ${s.title}`}>
            {FEELING.title} <span className={ui.accent}>{FEELING.gold}</span>
          </h2>
        </div>

        <div className={s.rows}>
          {FEELING.items.map((f, i) => (
            <article key={f.title} className={s.row}>
              <div className={s.frame} data-reveal>
                <div className={s.drift}>
                  <Image src={f.image} alt={f.alt} fill sizes="(max-width: 900px) 100vw, 58vw" className={s.img} />
                </div>
              </div>
              <div className={s.text} data-reveal>
                <span className={s.num}>0{i + 1}</span>
                <h3 className={`${ui.h2} ${s.name}`}>{f.title}</h3>
                <p className={ui.lead}>{f.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
