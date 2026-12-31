import Image from "next/image";
import Link from "next/link";
import { PROJECTS, type ProjectKind } from "@/content/site";
import styles from "./Kinds.module.css";

const KINDS: ProjectKind[] = ["Residential", "Plotted", "Commercial & industrial"];

/*
  What Ekam builds, at a glance (stage 3 of the redesign, 30 Dec 2026): one tile for each kind of
  development, with how many projects it has and their names, leading to that group on the projects
  page. Drawn from PROJECTS in content/site.ts, so the counts stay right as projects are added.
*/
export default function Kinds({ id }: { id: string }) {
  return (
    <section id={id} className={styles.kinds} aria-labelledby={`${id}-title`}>
      <div className={styles.head} data-reveal>
        <p className={`${styles.kicker} eyebrow`}>What we build</p>
        <h2 id={`${id}-title`}>
          Residential, plotted, commercial{" "}
          <br />
          and industrial developments.
        </h2>
      </div>
      <ul className={styles.tiles} data-reveal-group>
        {KINDS.map((k) => {
          const list = PROJECTS.filter((p) => p.kind === k);
          if (!list.length) return null;
          const slug = k.toLowerCase().replace(/[^a-z]+/g, "-");
          const photo = list[0].photos[0];
          return (
            <li key={k}>
              <Link href={`/projects#group-${slug}`} className={styles.tile}>
                <span className={styles.pic}>
                  <Image src={photo.src} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" fetchPriority="low" />
                </span>
                <span className={styles.name}>{k}</span>
                <span className={styles.count}>{list.length === 1 ? "1 project" : `${list.length} projects`}</span>
                <span className={styles.list}>{list.map((p) => p.name).join(" · ")}</span>
                <span className={styles.more}>View projects</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
