import styles from "./SideNav.module.css";

/*
  The small menu fixed to the right edge. It stays put while the page scrolls.
  Each link points at a section that is added as the site is built.
*/
const LINKS = [
  { label: "Home", href: "#top" },
  { label: "About us", href: "#about" },
  { label: "Catalogue", href: "#catalogue" },
  { label: "Design", href: "#design" },
  { label: "Contact", href: "#contact" },
];

export default function SideNav() {
  return (
    <nav className={styles.nav} aria-label="Sections">
      {LINKS.map((l, i) => (
        <a key={l.href} href={l.href} aria-current={i === 0 ? "true" : undefined}>
          {l.label}
        </a>
      ))}
    </nav>
  );
}
