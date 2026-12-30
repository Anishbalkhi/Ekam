import type { Metadata } from "next";
import PageFrame from "@/components/PageFrame";
import ProjectCard from "@/components/ProjectCard";
import { BRAND, PORTFOLIO, PROJECTS } from "@/content/site";
import styles from "./projects.module.css";

/*
  All of Ekam's projects on one page, in the deck's three groups (residential, plotted, commercial
  and industrial), each card linking to the project's own page. The words come from content/site.ts.
*/
export const metadata: Metadata = {
  title: `Projects | ${BRAND.legal}`,
  description:
    "Ekam Signature Developments' projects across Panvel, Navi Mumbai periphery, Pen and Ahilyanagar: residential, plotted, commercial and industrial.",
};

export default function ProjectsPage() {
  return (
    <PageFrame current="projects">
      <section className={styles.hero} aria-labelledby="projects-title">
        <p className={`${styles.tag} eyebrow`}>{PORTFOLIO.tag}</p>
        <h1 id="projects-title">
          {PORTFOLIO.title} <em>{PORTFOLIO.titleAccent}</em>
        </h1>
        <p className={styles.line}>{PORTFOLIO.line}</p>
      </section>

      {PORTFOLIO.groups.map((g) => {
        const list = PROJECTS.filter((p) => p.kind === g);
        if (!list.length) return null;
        const slug = g.toLowerCase().replace(/[^a-z]+/g, "-");
        return (
          <section key={g} className={styles.group} aria-labelledby={`group-${slug}`}>
            <h2 id={`group-${slug}`} className={styles.groupTitle}>
              {g}
              <span>{list.length === 1 ? "1 project" : `${list.length} projects`}</span>
            </h2>
            <ul className={styles.grid}>
              {list.map((p) => (
                <li key={p.slug}>
                  <ProjectCard project={p} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </PageFrame>
  );
}
