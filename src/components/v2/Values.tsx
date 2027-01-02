import Image from "next/image";
import { VALUES } from "@/content/home";
import ui from "./ui.module.css";
import s from "./Values.module.css";

/*
  The values (new design, 2 Jan 2027). Four tall photo columns on cream, each with its
  number and name. As the section comes into view the photos open upwards one after
  another; on a computer the column under the pointer widens and shows its line.
  On a phone they stack, with every line showing.
*/
export default function Values({ id }: { id: string }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <div className={ui.wrap}>
        <div className={s.head} data-reveal>
          <div className={ui.label}>{VALUES.label}</div>
          <h2 id={`${id}-title`} className={`${ui.h2} ${s.title}`}>
            {VALUES.title} <span className={ui.accent}>{VALUES.gold}</span>
          </h2>
        </div>

        <ul className={s.cols} data-reveal-group>
          {VALUES.items.map((v, i) => (
            <li key={v.title} className={s.col} tabIndex={0}>
              <div className={s.media}>
                <Image src={v.image} alt="" fill sizes="(max-width: 900px) 100vw, 30vw" className={s.img} />
                <div className={s.shade} aria-hidden />
              </div>
              <div className={s.body}>
                <span className={s.num}>0{i + 1}</span>
                <h3 className={s.name}>{v.title}</h3>
                <p className={s.line}>{v.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
