import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import PageFrame from "@/components/PageFrame";
import FilmLoop from "@/components/FilmLoop";
import ProjectCard from "@/components/ProjectCard";
import { BRAND, PROJECTS } from "@/content/site";
import styles from "../projects.module.css";

/*
  One project's page, the same template for all six: a banner (the project's photo when Ekam sends
  one, until then a plain steel-blue panel), the deck's figures, its line and highlights, a gallery
  (only when there are photos), a short looping film (only when there is one), the RERA number (only when Ekam gives it), a button to enquire and the
  other projects. Everything comes from PROJECTS in content/site.ts, as the deck gives it.
*/
export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = PROJECTS.find((x) => x.slug === slug);
  if (!p) return {};
  const where = p.place ? `, ${p.place}` : "";
  return {
    title: `${p.name}${where} | ${BRAND.legal}`,
    description: `${p.name}${where}: ${p.kind.toLowerCase()} development by ${BRAND.full}. ${p.line}`,
  };
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = PROJECTS.find((x) => x.slug === slug);
  if (!p) notFound();
  const [cover, ...rest] = p.photos;
  const others = PROJECTS.filter((x) => x.slug !== p.slug).slice(0, 3);

  return (
    <PageFrame current="projects">
      <nav className={styles.crumbs} aria-label="You are here">
        <Link href="/projects">Projects</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{p.name}</span>
      </nav>

      <header className={`${styles.banner} ${styles.wide}`} data-photo={cover ? "" : undefined}>
        {cover && <Image src={cover.src} alt={cover.alt} fill priority sizes="100vw" />}
        {cover && p.illustration && <span className={styles.illus}>Illustration. Not the final design.</span>}
        <div className={styles.bannerWords}>
          <p>{p.flagship ? `Flagship · ${p.kind}` : p.kind}</p>
          <h1>{p.name}</h1>
          {p.place && <p>{p.place}</p>}
        </div>
      </header>

      <dl className={styles.facts} style={{ "--n": p.facts.length } as CSSProperties}>
        {p.facts.map((f) => (
          <div key={f.label}>
            <dt>{f.label}</dt>
            <dd>{f.value}</dd>
          </div>
        ))}
      </dl>

      <section className={styles.about} aria-labelledby="highlights-title">
        <p className={styles.quote}>
          {p.quote ?? p.line}
        </p>
        <div>
          <h2 id="highlights-title" className={`${styles.label} eyebrow`}>
            Highlights
          </h2>
          <ul className={styles.highlights}>
            {p.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
          {p.rera && <p className={styles.rera}>MahaRERA registration number: {p.rera}</p>}
        </div>
      </section>

      {p.film && (
        <section className={styles.film} aria-label={`${p.name} film`}>
          <FilmLoop className={styles.filmBox} src={p.film.src} poster={p.film.poster} label={p.film.label} />
          {p.illustration && <span className={styles.illus}>Illustration. Not the final design.</span>}
        </section>
      )}

      {rest.length > 0 && (
        <section className={styles.gallery} aria-label={`${p.name} ${p.illustration ? "illustrations" : "photos"}`}>
          {rest.map((ph) => (
            <figure key={ph.src}>
              <Image src={ph.src} alt={ph.alt} fill sizes="(max-width: 760px) 92vw, 46vw" />
              {p.illustration && <figcaption className={styles.illus}>Illustration</figcaption>}
            </figure>
          ))}
        </section>
      )}

      <section className={styles.enquire} aria-labelledby="enquire-title">
        <h2 id="enquire-title">Interested in {p.name}?</h2>
        <Link href={`/?project=${p.slug}#contact`} className={styles.cta}>
          Enquire now
          <Arrow />
        </Link>
      </section>

      <section className={styles.others} aria-labelledby="others-title">
        <h2 id="others-title" className={styles.groupTitle}>
          More projects
          <Link href="/projects" className={styles.allLink}>
            All projects
          </Link>
        </h2>
        <ul className={styles.grid}>
          {others.map((o) => (
            <li key={o.slug}>
              <ProjectCard project={o} />
            </li>
          ))}
        </ul>
      </section>
    </PageFrame>
  );
}
