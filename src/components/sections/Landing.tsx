import Image from "next/image";
import Link from "next/link";
import { BRAND, PROJECTS } from "@/content/site";
import TourControls from "./TourControls";
import TowerFilm from "./TowerFilm";
import styles from "./Landing.module.css";

/*
  The first view: a G+14 tower behind the tagline, as the client asked in the 30 Dec meeting (a building seen from
  every angle with its details beside it). Since 31 Dec 2026 (late) it is a drone film of the tower (TowerFilm,
  made with Higgsfield from the site's illustrations) in place of the 3D scene (three/TowerCanvas, kept unused).
  The section is several screens tall; its inner stage stays put while scrolling moves the film on and the panels
  below change, one per stop. The facts are Vihighar's, from the deck (content/site.ts); the building itself is an
  illustration, and says so. The film's first frame shows until the film has loaded. When the film is not used
  (a slow connection or data saver, or reduced motion) a photo-like illustration shows instead (loaded only
  then), and the panels show as a plain row.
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
            src="/tower/film-wide.webp"
            alt="Illustration of Vihighar, a G+14 residential tower with balconies and a lift frame, among trees on a clear morning."
            fill
            fetchPriority="low"
            sizes="100vw"
          />
          {/* not "priority": the preloader covers this for its first seconds and its own pictures load first;
              lazy, so only the one of the two the screen shows downloads */}
          <Image className={styles.tallStill} src="/tower/film-tall.webp" alt="" fill fetchPriority="low" sizes="100vw" />
          <Image className={styles.realWide} src="/photos/tower-real.webp" alt="" fill sizes="100vw" />
          <Image className={styles.realTall} src="/photos/tower-real-tall.webp" alt="" fill sizes="100vw" />
        </div>
        <TowerFilm className={styles.tower} wide="/tower/film-wide.mp4" tall="/tower/film-tall.mp4" />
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
            <p>Rise round the tower to see it from every side.</p>
          </li>
          <li data-i="4">
            <p className="eyebrow">Lifts</p>
            <h2>{V.highlights[2]}</h2>
            <p>Glass capsules in the lift frame at the front of the tower.</p>
          </li>
          <li data-i="5">
            <p className="eyebrow">Land</p>
            <h2>{fact("Land")}</h2>
            <p>The walled plot the tower stands on, seen from above.</p>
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

        <TourControls film />
        <p className={styles.cue} aria-hidden="true">
          Scroll to fly round
        </p>
        <p className={styles.note}>Illustration. Not the final design.</p>
      </div>
    </section>
  );
}
