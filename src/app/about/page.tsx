import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BRAND, FOOTPRINT, LEADERS, REASONS, STORY } from "@/content/site";
import WhatsApp from "@/components/WhatsApp";
import styles from "./about.module.css";

/*
  The About page: Ekam's own About Us, Vision and Commitment, word for word as they gave them,
  the two co-founders' full profiles, the four values and where they build. No opening and no
  3D here: the page is for reading. The words come from content/site.ts.
*/
export const metadata: Metadata = {
  title: `About us | ${BRAND.legal}`,
  description:
    "Ekam Signature Developments is a real estate development and construction company: our story, vision, commitment and leadership.",
};

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function AboutPage() {
  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <Link
          href="/"
          className={styles.logo}
          aria-label={`${BRAND.legal}, home`}
        >
          <Image
            src="/brand/ekam-emblem-md.webp"
            alt=""
            width={52}
            height={52}
          />
          <span>
            <b>EKAM</b>
            <i>Signature Developments LLP</i>
          </span>
        </Link>
        <nav className={styles.nav} aria-label="Pages">
          <Link href="/">Home</Link>
          <Link href="/about" aria-current="page">
            About
          </Link>
          <Link href="/projects">Projects</Link>
          <Link href="/#contact" className={styles.navCta}>
            Enquire now
          </Link>
        </nav>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="about-title">
          <p className={styles.kicker}>{BRAND.venture}</p>
          <h1 id="about-title">{STORY.lead}</h1>
          <p className={styles.services}>{STORY.services}</p>
        </section>

        <section className={styles.story} aria-labelledby="story-title">
          <h2 id="story-title" className={styles.label}>
            About us
          </h2>
          <div className={styles.storyText}>
            {STORY.about.map((p, i) => (
              <p key={i} className={i === 0 ? styles.first : undefined}>
                {p}
              </p>
            ))}
          </div>
        </section>

        <section className={styles.pair} aria-label="Vision and commitment">
          <div className={styles.card}>
            <h2 className={styles.label}>Our vision</h2>
            <p className={styles.vision}>{STORY.vision}</p>
          </div>
          <div className={styles.card}>
            <h2 className={styles.label}>Our commitment</h2>
            {STORY.commitment.map((p, i) => (
              <p
                key={i}
                className={
                  i === STORY.commitment.length - 1
                    ? styles.closing
                    : styles.body
                }
              >
                {p}
              </p>
            ))}
          </div>
        </section>

        <section className={styles.values} aria-labelledby="values-title">
          <h2 id="values-title" className={styles.label}>
            {REASONS.tag}
          </h2>
          <ul>
            {REASONS.items.map((v) => (
              <li key={v.title}>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="leadership"
          className={styles.leaders}
          aria-labelledby="leadership-title"
        >
          <h2 id="leadership-title" className={styles.label}>
            Our leadership
          </h2>
          {LEADERS.map((p) => (
            <article key={p.name} className={styles.person}>
              <div className={styles.portrait}>
                {p.photo ? (
                  <Image
                    src={p.photo}
                    alt={`${p.name}, ${p.role}`}
                    fill
                    sizes="(max-width: 860px) 80vw, 30vw"
                  />
                ) : (
                  <span aria-hidden="true">{p.initials}</span>
                )}
              </div>
              <div>
                <h3>{p.name}</h3>
                <p className={styles.role}>
                  {p.role} <span>{p.focus}</span>
                </p>
                {p.bio.map((b, i) => (
                  <p key={i} className={styles.body}>
                    {b}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </section>

        <section className={styles.where} aria-labelledby="where-title">
          <h2 id="where-title" className={styles.label}>
            {FOOTPRINT.title}
          </h2>
          <p className={styles.places}>{FOOTPRINT.places.join("\u00a0· ")}</p>
          <p className={styles.kinds}>{FOOTPRINT.kinds.join("\u00a0· ")}</p>
        </section>

        <section className={styles.end}>
          <p>{BRAND.tagline}</p>
          <Link href="/#contact" className={styles.cta}>
            Book a site visit
            <Arrow />
          </Link>
        </section>
      </main>

      <footer className={styles.foot}>
        <p>© 2026 {BRAND.legal}</p>
        <Link href="/">Back to the home page</Link>
      </footer>
      <WhatsApp always />
    </div>
  );
}
