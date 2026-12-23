import Image from "next/image";
import RoomLink from "@/components/RoomLink";
import { FLOW } from "@/content/site";
import styles from "./SiteFoot.module.css";

/*
  The end of the page, the last chapter of the flow: the gold logo and the
  invitation to a site visit, then a house lit at night (a free Unsplash photo, a stand-in until Ekam's own),
  rising out of the dark under them. "Book a visit" in the top
  bar lands here (#contact).

  Over the foot of the picture, the company's name set as the logo sets it
  (EKAM between fine gold rules, the full name under it, a gold diamond),
  then one quiet line: links back to each chapter of the page and straight to each room, the
  copyright and the way back to the top.

  Ekam's phone number, email and office address are not known yet: fill them
  in below and each shows, under the buttons, as soon as it is there. Until
  then nothing is shown for them. The line under the headline is a draft. The
  year is written in (the page is built ahead of time, and Next.js will not
  read the clock then).
*/
const CONTACT = {
  phone: "", // e.g. "+91 00000 00000"
  email: "", // e.g. "hello@example.com"
  address: "", // the office address, one line
};

/* the menu follows the page's flow (FLOW in content/site.ts): each chapter given a menu name */
const LINKS = FLOW.flatMap((c) => (c.menu ? [{ label: c.menu, href: `#${c.id}` }] : []));

const ROOMS = [
  { label: "Lounge", to: "lounge" },
  { label: "Kitchen", to: "kitchen" },
  { label: "Suite", to: "suite" },
] as const;

const NIGHT_ALT = "A modern two-storey home at night, warm light through its tall timber-screened windows.";

export default function SiteFoot() {
  const reach = [
    CONTACT.phone && {
      label: "Phone",
      text: CONTACT.phone,
      href: `tel:${CONTACT.phone.replace(/[^+\d]/g, "")}`,
    },
    CONTACT.email && {
      label: "Email",
      text: CONTACT.email,
      href: `mailto:${CONTACT.email}`,
    },
    CONTACT.address && { label: "Office", text: CONTACT.address },
  ].filter((r): r is { label: string; text: string; href?: string } => !!r);

  return (
    <footer className={styles.foot} id="contact">
      <div className={styles.say}>
        <Image
          className={styles.logo}
          src="/brand/ekam-logo-clear.webp"
          alt=""
          width={840}
          height={840}
          sizes="200px"
        />
        <h2 className={styles.head}>Book a site visit</h2>
        <p className={styles.text}>
          Meet our team, see the plans and tour a show home before you decide.
        </p>
        <div className={styles.acts}>
          <a className={styles.main} href="#top">
            Tour the show home
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M6 10.5V1.5M2 5.5l4-4 4 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
          </a>
          <a className={styles.ghost} href="#rooms">
            Our homes
          </a>
        </div>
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

      {/* one picture for wide screens, one for tall: the hidden one is never fetched */}
      <div className={styles.night}>
        <Image
          className={styles.wide}
          src="/photos/home-night.webp"
          alt={NIGHT_ALT}
          fill
          sizes="100vw"
        />
        <Image
          className={styles.tall}
          src="/photos/home-night-tall.webp"
          alt={NIGHT_ALT}
          fill
          sizes="100vw"
        />
      </div>

      <div className={styles.low}>
        {/* the name set as the logo sets it: EKAM between fine gold rules, the company's name under it, a gold diamond at the foot */}
        <div className={styles.plate} aria-hidden="true">
          <p className={styles.plateName}>
            <i />
            <b>EKAM</b>
            <i />
          </p>
          <p className={styles.plateSub}>
            <i />
            <span>Signature Developments LLP</span>
            <i />
          </p>
          <em />
        </div>

        <div className={styles.bar}>
          <nav aria-label="The house">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </nav>
          <nav aria-label="The rooms">
            {ROOMS.map((r) => (
              <RoomLink key={r.to} to={r.to}>
                {r.label}
              </RoomLink>
            ))}
          </nav>
          <p className={styles.copy}>© 2026 Ekam Signature Developments LLP</p>
          <a className={styles.up} href="#top">
            Back to the top
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path
                d="M6 10.5V1.5M2 5.5l4-4 4 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
              />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
