import Image from "next/image";
import Link from "next/link";
import { DEVELOPMENTS } from "@/content/home";
import ui from "./ui.module.css";
import s from "./Developments.module.css";

/*
  Developments (new design, 2 Jan 2027): a heading row with the deck's line and a link to every project, then three
  tall cards. Each card is one link: the photo settles closer and a gold line draws under the name on hover or focus.
  The middle card sits lower, so the row reads as a set rather than a grid.
*/
export default function Developments({ id }: { id: string }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <div className={ui.wrap}>
        <div className={s.head} data-reveal>
          <div>
            <div className={ui.label}>{DEVELOPMENTS.label}</div>
            <h2 id={`${id}-title`} className={`${ui.h2} ${s.title}`}>
              {DEVELOPMENTS.title} <span className={ui.accent}>{DEVELOPMENTS.gold}</span>
            </h2>
          </div>
          <div className={s.aside}>
            <p className={ui.text}>{DEVELOPMENTS.line}</p>
            <Link href={DEVELOPMENTS.all.href} className={ui.link}>{DEVELOPMENTS.all.label}</Link>
          </div>
        </div>

        <ul className={s.cards} data-reveal-group>
          {DEVELOPMENTS.items.map((d) => (
            <li key={d.name} className={s.card}>
              <Link href={d.href} className={s.link}>
                <div className={s.frame}>
                  <Image src={d.image} alt={d.alt} fill sizes="(max-width: 900px) 100vw, 33vw" className={s.img} />
                  <span className={s.tag}>Illustration</span>
                </div>
                <div className={s.meta}>
                  {d.kind}
                  {d.place && <> · {d.place}</>}
                </div>
                <h3 className={`${ui.h3} ${s.name}`}>{d.name}</h3>
                <p className={`${ui.text} ${s.line}`}>{d.line}</p>
                <span className={s.more}>
                  Explore <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
