import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/content/site";
import styles from "./ProjectCard.module.css";

/*
  One project as a card: its picture (or, until Ekam sends photos, a plain steel-blue panel with the
  project's first figure on it, such as its land), then where it is, the deck's figures and a link to its page. Square corners,
  no arches. Used on the home page (sections/Projects.tsx) and on /projects.
*/
export default function ProjectCard({ project, heading = "h3" }: { project: Project; heading?: "h2" | "h3" }) {
  const H = heading;
  const photo = project.photos[0];
  const lead = project.facts[0];
  return (
    <Link href={`/projects/${project.slug}`} className={styles.card}>
      <div className={styles.plate} data-photo={photo ? "" : undefined}>
        {photo ? (
          <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 30vw" />
        ) : (
          <span className={styles.plateName} aria-hidden="true">
            <small>{lead.label}</small>
            {lead.value}
          </span>
        )}
        <span className={styles.kind}>{project.flagship ? `Flagship · ${project.kind}` : project.kind}</span>
        {photo && project.illustration && <span className={styles.illus}>Illustration</span>}
      </div>
      <div className={styles.words}>
        <H className={styles.name}>{project.name}</H>
        <p className={styles.place}>{project.place}</p>
        <dl className={styles.facts}>
          {project.facts.slice(1, 3).map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
        <span className={styles.more}>
          View project
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </Link>
  );
}
