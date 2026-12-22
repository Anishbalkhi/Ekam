import Image from "next/image";
import RingCanvas from "@/components/three/RingCanvas";
import styles from "./HeroRing.module.css";

/*
  NOT ON THE PAGE NOW. This is the earlier version of section 1, kept so it can
  be put back: in app/page.tsx render <SideNav /> and <HeroRing /> instead of <Hero />.

  A white page, a dark curved building rising from the bottom-left,
  and a big ring of text turning behind it. It opens with the ring alone in the
  middle of the page, which then grows into place as the building rises.

  The two short paragraphs are placeholder copy until the brand copy is written.
*/

const PHRASE = "EKAM SIGNATURE DEVELOPMENTS";
/* twice round the ring, with non-breaking spaces so the gaps survive */
const RING_TEXT = `${PHRASE}\u00A0·\u00A0${PHRASE}\u00A0·\u00A0`;
const RING_RADIUS = 412.5; // of a 1000-unit box, measured to the foot of the letters
const RING_LENGTH = Math.round(2 * Math.PI * RING_RADIUS);

export default function HeroRing() {
  return (
    <section className={styles.hero} id="top" aria-label="Ekam Signature Developments">
      <h1 className={styles.srOnly}>Ekam Signature Developments LLP</h1>

      {/* the 3:2 frame the picture is composed for; the ring sits inside it, behind the building */}
      <div className={styles.stage} data-stage-frame="">
        <div className={styles.ring} aria-hidden="true">
          <svg viewBox="0 0 1000 1000">
            <defs>
              <path
                id="hero-ring"
                d={`M500 500m-${RING_RADIUS} 0a${RING_RADIUS} ${RING_RADIUS} 0 1 1 ${RING_RADIUS * 2} 0a${RING_RADIUS} ${RING_RADIUS} 0 1 1-${RING_RADIUS * 2} 0`}
              />
            </defs>
            <text>
              <textPath href="#hero-ring" textLength={RING_LENGTH} lengthAdjust="spacing">
                {RING_TEXT}
              </textPath>
            </text>
          </svg>
        </div>
      </div>

      <div className={styles.building}>
        <RingCanvas />
      </div>
      <div className={styles.fallback} aria-hidden="true" />

      {/* the logo, shown inside the ring while the page opens */}
      <div className={styles.seal} aria-hidden="true">
        <Image src="/brand/ekam-logo.jpg" alt="" width={1200} height={1200} sizes="30vh" preload />
      </div>

      <a className={styles.logo} href="#top" aria-label="Ekam Signature Developments LLP, back to top">
        <span className={styles.emblem} />
        <span className={styles.name}>
          <b>EKAM</b>
          <i>Signature Developments LLP</i>
        </span>
      </a>

      <p className={`${styles.note} ${styles.noteA}`}>
        Ekam means one. We hold one standard for every home we build, from the first drawing to the day the keys
        change hands.
      </p>
      <p className={`${styles.note} ${styles.noteB}`}>
        See each home in three dimensions before you visit, then book a site visit and walk it with our team.
      </p>

      <a className={`btn ${styles.cta}`} href="#contact">
        Book a site visit
      </a>

      <a className={styles.scroll} href="#about">
        <span>Scroll</span>
        <i />
      </a>
    </section>
  );
}
