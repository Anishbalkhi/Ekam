import Image from "next/image";
import EnterButton from "@/components/EnterButton";
import HeroCanvas from "@/components/three/HeroCanvas";
import styles from "./Hero.module.css";

/*
  Section 1: the arch gate.

  The arch from the Ekam logo stands as a doorway in the page. Its doors open
  when the page loads, and scrolling walks the visitor through it: the section
  is three screens tall, the picture stays pinned, and the scroll position sets
  how far the camera has walked (see three/gateStage.ts).

  On the far side the same top bar comes back in white over the evening scene,
  the word EKAM stands in the sky behind the tower (it is part of the 3D
  picture), and a second headline and button sit along the bottom.

  Both headlines' supporting words are placeholder copy until the brand copy is
  written, and the links point at sections that are still to be built.
*/

const LINKS = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Design", href: "#design" },
  { label: "Contact", href: "#contact" },
];

export default function Hero() {
  return (
    <section className={styles.hero} id="top" aria-label="Welcome">
      <div className={styles.pin}>
        <div className={styles.scene}>
          <HeroCanvas />
        </div>

        {/* a flat drawing of the gate, shown only when the 3D one cannot start */}
        <div className={styles.fallback} aria-hidden="true">
          <span />
        </div>

        {/* the logo, shown while the page loads */}
        <div className={styles.seal} aria-hidden="true">
          <Image src="/brand/ekam-logo.jpg" alt="" width={1200} height={1200} sizes="30vh" preload />
        </div>

        <header className={styles.bar}>
          <a className={styles.logo} href="#top" aria-label="Ekam Signature Developments LLP, back to top">
            <span className={styles.emblem} />
            <span className={styles.name}>
              <b>EKAM</b>
              <i>Signature Developments LLP</i>
            </span>
          </a>
          <nav className={styles.nav} aria-label="Main">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
          <a className={`btn ${styles.visit}`} href="#contact">
            {/* one inner span, so the button's flex layout keeps the spaces between the words */}
            <span>
              Book a <i>site </i>visit
            </span>
          </a>
        </header>

        <div className={styles.copy}>
          <p className={styles.eyebrow}>Signature Developments</p>
          <h1 className={styles.title}>
            <span className={styles.line}>
              <span>Step inside</span>
            </span>
            <span className={styles.line}>
              <span className={styles.gold}>Ekam</span>
            </span>
          </h1>
          <p className={styles.lede}>
            Ekam means one. We hold one standard for every home we build, from the first drawing to the day the keys
            change hands.
          </p>
          <div className={styles.actions}>
            <EnterButton className={`btn gold ${styles.enter}`}>Step inside</EnterButton>
          </div>
        </div>

        <p className={styles.hint} aria-hidden="true">
          <i />
          Scroll to walk through
        </p>

        {/* on the far side of the gate: a soft shade so white words read, then the words */}
        <div className={styles.shade} aria-hidden="true" />
        <div className={styles.inside}>
          <h2 className={styles.insideTitle}>
            Your signature home
            <br />
            begins here
          </h2>
          <a className={styles.explore} href="#projects">
            <span>Explore our projects</span>
            <i aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </i>
          </a>
        </div>
      </div>
    </section>
  );
}
