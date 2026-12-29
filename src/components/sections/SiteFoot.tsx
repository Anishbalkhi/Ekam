import { FLOW } from "@/content/site";
import styles from "./SiteFoot.module.css";

/*
  The end of the page, one quiet row: the name, the links to each chapter of the page and the
  way back to the top. Until 29 Dec 2026 it also held a "Book a site visit" invitation, which
  repeated the enquiry section (#contact) just above it, so it was taken out. The year is
  written in (the page is built ahead of time, and Next.js will not read the clock then).
*/

/* the menu follows the page's flow (FLOW in content/site.ts): each chapter given a menu name */
const LINKS = FLOW.flatMap((c) => (c.menu && c.id !== "top" ? [{ label: c.menu, href: `#${c.id}` }] : []));

const Arrow = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M6 10.5V1.5M2 5.5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

export default function SiteFoot() {
  return (
    <footer className={styles.foot} id="foot">
      <div className={styles.bar}>
        <p className={styles.brand}>
          <b>EKAM</b>
          <span>© 2026 Ekam Signature Developments LLP</span>
        </p>
        <nav aria-label="On this page">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <a className={styles.up} href="#top">
          Back to the top
          <Arrow />
        </a>
      </div>
    </footer>
  );
}
