import { FLOW } from "@/content/site";
import styles from "./SiteFoot.module.css";

/*
  The end of the page, kept minimal (28 Dec 2026): the invitation to a site
  visit with one button, a fine rule, then one quiet row with the name, the
  links to each chapter of the page and the way back to the top. "Book a
  visit" in the top bar lands here (#contact).

  Ekam's phone number, email and office address are not known yet: fill them
  in below and each shows under the button as soon as it is there. Until then
  nothing is shown for them. The line under the headline is a draft. The year
  is written in (the page is built ahead of time, and Next.js will not read
  the clock then).
*/
const CONTACT = {
  phone: "", // e.g. "+91 00000 00000"
  email: "", // e.g. "hello@example.com"
  address: "", // the office address, one line
};

/* the menu follows the page's flow (FLOW in content/site.ts): each chapter given a menu name */
const LINKS = FLOW.flatMap((c) => (c.menu && c.id !== "top" ? [{ label: c.menu, href: `#${c.id}` }] : []));

const Arrow = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M6 10.5V1.5M2 5.5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

export default function SiteFoot() {
  const reach = [
    CONTACT.phone && { label: "Phone", text: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/[^+\d]/g, "")}` },
    CONTACT.email && { label: "Email", text: CONTACT.email, href: `mailto:${CONTACT.email}` },
    CONTACT.address && { label: "Office", text: CONTACT.address },
  ].filter((r): r is { label: string; text: string; href?: string } => !!r);

  return (
    <footer className={styles.foot} id="contact">
      <div className={styles.say}>
        <div>
          <h2 className={styles.head}>Book a site visit</h2>
          <p className={styles.text}>Meet our team, see the plans and tour a show home before you decide.</p>
          {reach.length > 0 && (
            <ul className={styles.reach}>
              {reach.map((r) => (
                <li key={r.label}>
                  <span>{r.label}</span>
                  {r.href ? <a href={r.href}>{r.text}</a> : r.text}
                </li>
              ))}
            </ul>
          )}
        </div>
        <a className={styles.main} href="#top">
          Tour the show home
          <Arrow />
        </a>
      </div>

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
