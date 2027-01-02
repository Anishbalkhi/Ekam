import Image from "next/image";
import Link from "next/link";
import TowerCanvas from "@/components/three/TowerCanvas";
import { LANDMARK } from "@/content/home";
import ui from "./ui.module.css";
import s from "./Landmark.module.css";

/*
  The one 3D moment (new design, 2 Jan 2027): Vihighar. The section is several screens tall; its stage stays on
  screen while the camera goes once round the tower (three/towerStage.ts sets data-step and --p on the section).
  A pearl panel changes with each stop, and a thin gold line shows how far round the visitor is. A still of the
  same tower shows until the 3D is drawn, and stays (with every stop listed) when 3D is not used: no WebGL, a slow
  connection or data saver, or reduced motion.
*/
export default function Landmark({ id }: { id: string }) {
  return (
    <section id={id} className={s.section} data-step="0" aria-labelledby={`${id}-title`}>
      <div className={s.stage}>
        <div className={s.photo}>
          <Image className={s.wide} src={LANDMARK.still} alt={LANDMARK.alt} fill sizes="100vw" />
          <Image className={s.tall} src={LANDMARK.stillTall} alt="" fill sizes="100vw" />
        </div>
        <TowerCanvas className={s.tower} />
        <span className={s.loading} aria-hidden="true" />
        <div className={s.shade} aria-hidden="true" />

        <p className={s.reader}>{LANDMARK.reader}</p>
        <ol className={s.stops}>
          {LANDMARK.stops.map((st, i) => (
            <li key={i} data-i={i} className={s.stop}>
              <div className={ui.label}>{st.label}</div>
              {i === 0 ? (
                <h2 id={`${id}-title`} className={`${ui.h2} ${s.title}`}>{st.title}</h2>
              ) : (
                <h2 className={`${ui.h2} ${s.title}`}>{st.title}</h2>
              )}
              <p className={`${ui.text} ${s.text}`}>{st.text}</p>
              {st.more && (
                <div className={s.links}>
                  <Link href={LANDMARK.href} className={ui.link}>Explore {LANDMARK.name}</Link>
                  <a href="#contact" className={ui.link}>Book a site visit</a>
                </div>
              )}
            </li>
          ))}
        </ol>

        <div className={s.track} aria-hidden="true">
          <span className={s.fill} />
          {LANDMARK.stops.map((_, i) => (
            <i key={i} style={{ left: `${[4, 23, 41, 59, 77, 96][i]}%` }} />
          ))}
        </div>
        <p className={s.note}>{LANDMARK.note}</p>
      </div>
    </section>
  );
}
