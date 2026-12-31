import Image from "next/image";
import Link from "next/link";
import { BRAND, PROJECTS } from "@/content/site";
import TowerCanvas from "@/components/three/TowerCanvas";
import TourControls from "./TourControls";
import styles from "./Landing.module.css";

/*
  The first view. Since 31 Dec 2026 a 3D G+14 tower (three/towerStage.ts, modelled by model/tower.py) stands
  behind the tagline, as the client asked in the 30 Dec meeting: a building seen from every angle with its
  details beside it, in place of the old bungalow walk-through. The section is several screens tall; its
  inner stage stays put while the camera goes round the tower and the panels below change, one per stop.
  The facts are Vihighar's, from the deck (content/site.ts); the building itself is an illustration, and says so.
  A still of the same tower (rendered from the 3D scene) shows until the tower is drawn. When 3D is not used (no
  WebGL, a slow connection or data saver, or reduced motion) a photo-like illustration of it shows instead (made
  from that still with Higgsfield, 31 Dec 2026; loaded only then), and the panels show as a plain row.
*/
const V = PROJECTS.find((p) => p.slug === "vihighar")!;
const fact = (label: string) => V.facts.find((f) => f.label === label)?.value ?? "";

export default function Landing({ id }: { id: string }) {
  return (
    <section id={id} className={styles.landing} aria-label="Welcome" data-step="0">
      <div className={styles.stage}>
        <div className={styles.photo}>
          <Image
            className={styles.wideStill}
            src="/photos/tower-still.webp"
            alt="Illustration of Vihighar, a G+14 residential tower with balconies and a lift frame, among trees on a clear morning."
            fill
            priority
            sizes="100vw"
          />
          <Image className={styles.tallStill} src="/photos/tower-still-tall.webp" alt="" fill priority sizes="100vw" />
          <Image className={styles.realWide} src="/photos/tower-real.webp" alt="" fill sizes="100vw" />
          <Image className={styles.realTall} src="/photos/tower-real-tall.webp" alt="" fill sizes="100vw" />
        </div>
        <TowerCanvas className={styles.tower} />
        <span className={styles.loading} aria-hidden="true" />
        <div className={styles.shade} aria-hidden="true" />

        <div className={styles.barSpace} aria-hidden="true" />

        <div className={styles.words}>
          <p className={`${styles.kicker} eyebrow`}>
            <span className={styles.long}>
              {BRAND.full} · {BRAND.venture}
            </span>
            <span className={styles.short}>{BRAND.venture}</span>
          </p>
          <h1>
            <span className={styles.reader}>{BRAND.full}: </span>
            Building Landmarks.
            <br />
            Creating Legacies.
          </h1>
          <p className={styles.line}>
            Residential, plotted, commercial and industrial developments across Panvel, the Navi Mumbai periphery, Pen
            and Ahilyanagar.
          </p>
          <div className={styles.actions}>
            <a className={styles.primary} href="#projects">
              Explore our developments
            </a>
            <a className={styles.secondary} href="#contact">
              Book a site visit
            </a>
          </div>
        </div>

        <p className={styles.reader}>
          An illustrated 3D view of {V.name}, a {fact("Floors")} {V.kind.toLowerCase()} tower in {V.place} on {fact("Land")} of land,
          with {V.highlights[2].toLowerCase()}. Scrolling takes the camera round it.
        </p>
        <ul className={styles.facts} aria-label={`${V.name} at a glance`}>
          <li data-i="1">
            <p className="eyebrow">Featured development</p>
            <h2>{V.name}</h2>
            <p>
              {V.kind} · {V.place}. {V.line}
            </p>
            <Link className={styles.more} href={`/projects/${V.slug}`}>
              Explore {V.name} <span aria-hidden="true">→</span>
            </Link>
          </li>
          <li data-i="2">
            <p className="eyebrow">Floors</p>
            <h2>{fact("Floors")}</h2>
            <p>{V.highlights[0]}: the ground floor and fourteen floors above it.</p>
          </li>
          <li data-i="3">
            <p className="eyebrow">Elevation</p>
            <h2>{V.highlights[1]}</h2>
            <p>Go round to see the tower from every side.</p>
          </li>
          <li data-i="4">
            <p className="eyebrow">Lifts</p>
            <h2>{V.highlights[2]}</h2>
            <p>Shown here riding up the front of the tower.</p>
          </li>
          <li data-i="5">
            <p className="eyebrow">Land</p>
            <h2>{fact("Land")}</h2>
            <p>The plot the tower stands on, outlined.</p>
            <div className={styles.moreRow}>
              <Link className={styles.more} href={`/projects/${V.slug}`}>
                Explore {V.name} <span aria-hidden="true">→</span>
              </Link>
              <a className={styles.more} href="#contact">
                Book a site visit
              </a>
            </div>
          </li>
        </ul>

        <TourControls />
        <p className={styles.cue} aria-hidden="true">
          Scroll to go round
        </p>
        <p className={styles.note}>Illustration. Not the final design.</p>
      </div>
    </section>
  );
}
