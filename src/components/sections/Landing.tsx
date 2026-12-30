import Image from "next/image";
import { BRAND } from "@/content/site";
import styles from "./Landing.module.css";

/*
  The first view (stage 3 of the redesign, 30 Dec 2026): one large photograph, the top bar over it (components/TopBar.tsx),
  the tagline and two ways on, to the developments and to the enquiry. It replaces the 3D house
  walk-through (sections/HeroHouse.tsx, kept for later). The photo (a pool villa, Pexels 10647324, 31 Dec 2026) is a stand-in until Ekam sends its own.
*/
export default function Landing({ id }: { id: string }) {
  return (
    <section id={id} className={styles.landing} aria-label="Welcome">
      <div className={styles.photo}>
        <Image
          src="/photos/landing-pool-villa.webp"
          alt="A white modern two-storey villa with wide glass walls, palm trees, a timber deck and a long pool."
          fill
          priority
          sizes="100vw"
        />
      </div>

      <div className={styles.barSpace} aria-hidden="true" />

      <div className={styles.words}>
        <p className={`${styles.kicker} eyebrow`}>
          {BRAND.full} · {BRAND.venture}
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
    </section>
  );
}
