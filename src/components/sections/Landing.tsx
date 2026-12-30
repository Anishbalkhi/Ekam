import Image from "next/image";
import PhoneMenu from "@/components/PhoneMenu";
import { BRAND, FLOW } from "@/content/site";
import styles from "./Landing.module.css";

/* the menu, from the page's flow: every chapter that has a menu name */
const MENU = FLOW.filter((c) => c.menu && c.kind !== "landing");

/*
  The first view (stage 3 of the redesign, 30 Dec 2026): one large photograph, the top bar over it,
  the tagline and two ways on, to the developments and to the enquiry. It replaces the 3D house
  walk-through (sections/HeroHouse.tsx, kept for later). The photo is a stand-in until Ekam sends its own.
*/
export default function Landing({ id }: { id: string }) {
  return (
    <section id={id} className={styles.landing} aria-label="Welcome">
      <div className={styles.photo}>
        <Image
          src="/photos/sign-white-villa.webp"
          alt="A white modern two-storey villa with large glass windows and a stepping-stone path up a green lawn."
          fill
          priority
          sizes="100vw"
        />
      </div>

      <header className={styles.bar}>
        <a href={`#${id}`} className={styles.logo} aria-label={`${BRAND.legal}, back to the top`}>
          <Image src="/brand/ekam-emblem-md.webp" alt="" width={46} height={46} />
          <span>
            <b>EKAM</b>
            <i>Signature Developments LLP</i>
          </span>
        </a>
        <nav className={styles.nav} aria-label="Sections">
          {MENU.map((c) => (
            <a key={c.id} href={`#${c.id}`}>
              {c.menu}
            </a>
          ))}
        </nav>
        <a className={styles.enquire} href="#contact">
          Enquire
        </a>
        <PhoneMenu items={MENU} />
      </header>

      <div className={styles.words}>
        <p className={styles.kicker}>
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
