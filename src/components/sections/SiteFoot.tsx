import Image from "next/image";
import styles from "./SiteFoot.module.css";

/*
  The end of the page, on the logo's own dark ground. "Book a visit" in the top
  bar lands here (#contact).

  Top: "Book a Visit", set like the rooms' headlines, and a line under it.
  Then the company's name with its emblem, links back to the three sections,
  and the ways to get in touch. Last, EKAM written huge with "signature"
  across it, as on the first view, so the page ends the way it began.

  Ekam's phone number, email and office address are not known yet: fill them
  in below and each shows as soon as it is there. Until then nothing is shown
  for them. The line under the headline is a draft. The year is written in
  (the page is built ahead of time, and Next.js will not read the clock then).
*/
const CONTACT = {
  phone: "", // e.g. "+91 00000 00000"
  email: "", // e.g. "hello@example.com"
  address: "", // the office address, one line
};

const LINKS = [
  { label: "Walk-through", href: "#top" },
  { label: "Room by room", href: "#rooms" },
  { label: "Outside", href: "#outside" },
];

export default function SiteFoot() {
  const reach = [
    CONTACT.phone && { label: "Phone", text: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/[^+\d]/g, "")}` },
    CONTACT.email && { label: "Email", text: CONTACT.email, href: `mailto:${CONTACT.email}` },
    CONTACT.address && { label: "Office", text: CONTACT.address },
  ].filter((r): r is { label: string; text: string; href?: string } => !!r);

  return (
    <footer className={styles.foot} id="contact">
      <div className={styles.top}>
        <h2 className={styles.reader}>Book a visit</h2>
        <p className={styles.head} aria-hidden="true">
          <span>Book a</span>
          <span>Visit</span>
        </p>
        <p className={styles.text}>See the house for yourself: the rooms, the garden and the terrace on the roof.</p>
      </div>

      <div className={styles.cols}>
        <div className={styles.brand}>
          <Image className={styles.emblem} src="/brand/ekam-emblem.png" alt="" width={360} height={186} sizes="120px" />
          <p className={styles.name}>
            <b>EKAM</b>
            <i>Signature Developments LLP</i>
          </p>
        </div>

        <nav className={styles.col} aria-label="The house">
          <p className={styles.label}>The house</p>
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>

        {reach.length > 0 && (
          <div className={styles.col}>
            <p className={styles.label}>Get in touch</p>
            {reach.map((r) =>
              r.href ? (
                <a key={r.label} href={r.href}>
                  {r.text}
                </a>
              ) : (
                <p key={r.label}>{r.text}</p>
              ),
            )}
          </div>
        )}
      </div>

      <div className={styles.word} aria-hidden="true">
        <b>EKAM</b>
        <i>signature</i>
      </div>

      <div className={styles.end}>
        <p>© 2026 Ekam Signature Developments LLP</p>
        <a href="#top">
          Back to the top
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M6 10.5V1.5M2 5.5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </a>
      </div>
    </footer>
  );
}
