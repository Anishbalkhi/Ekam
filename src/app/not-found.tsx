import type { Metadata } from "next";
import Link from "next/link";
import PageFrame from "@/components/PageFrame";
import { BRAND } from "@/content/site";
import styles from "./projects/projects.module.css";

/* The page shown for an address that does not exist: the inner pages' frame, a short note and the ways back. */
export const metadata: Metadata = { title: `Page not found | ${BRAND.legal}` };

export default function NotFound() {
  return (
    <PageFrame>
      <section className={styles.hero} aria-labelledby="missing-title">
        <p className={`${styles.tag} eyebrow`}>Page not found</p>
        <h1 id="missing-title">
          This page is not here. <em>The rest of Ekam is.</em>
        </h1>
        <p className={styles.line}>The link may be old or mistyped. Try one of these instead.</p>
        <p className={styles.line} style={{ display: "flex", gap: 28, flexWrap: "wrap" }}>
          <Link href="/" className={styles.allLink}>Home page</Link>
          <Link href="/projects" className={styles.allLink}>All projects</Link>
          <Link href="/#contact" className={styles.allLink}>Enquire</Link>
        </p>
      </section>
    </PageFrame>
  );
}
