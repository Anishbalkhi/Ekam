import Image from "next/image";
import Link from "next/link";
import { FOOT } from "@/content/home";
import s from "./Foot.module.css";

/*
  The footer (new design, 2 Jan 2027): charcoal. The emblem, the name and the tagline; four short columns (the menu,
  every development, where Ekam builds, and the ways to reach Ekam, or a note until they are given); a bottom line
  with the legal name, the venture and the way back to the top; and the EKAM name written very large and faint.
*/
const digits = (v: string) => v.replace(/[^+\d]/g, "");

export default function Foot() {
  const c = FOOT.contact;
  const reach = [
    c.phone && { label: c.phone, href: `tel:${digits(c.phone)}` },
    c.whatsapp && { label: "WhatsApp", href: `https://wa.me/${digits(c.whatsapp).replace("+", "")}` },
    c.email && { label: c.email, href: `mailto:${c.email}` },
  ].filter((r): r is { label: string; href: string } => !!r);

  return (
    <footer className={s.foot} id="foot">
      <div className={s.wrap}>
        <div className={s.top}>
          <Link href="/" className={s.brand} aria-label="Ekam Signature Developments, home">
            <Image src={FOOT.mark} alt="" width={52} height={52} />
            <span>EKAM</span>
          </Link>
          <p className={s.tagline}>{FOOT.tagline}</p>
        </div>

        <div className={s.cols}>
          <nav aria-label="Explore">
            <h3>Explore</h3>
            <ul>
              {FOOT.explore.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Developments">
            <h3>Developments</h3>
            <ul>
              {FOOT.developments.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h3>Where we build</h3>
            <ul>
              {FOOT.places.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Contact</h3>
            {c.address && <p className={s.address}>{c.address}</p>}
            {reach.length > 0 ? (
              <ul>
                {reach.map((r) => (
                  <li key={r.href}>
                    <a href={r.href} target={r.href.startsWith("http") ? "_blank" : undefined} rel={r.href.startsWith("http") ? "noopener" : undefined}>
                      {r.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={s.soon}>Details coming soon.</p>
            )}
            <a href="#contact" className={s.visit}>
              Book a site visit
            </a>
          </div>
        </div>

        <div className={s.bottom}>
          <p>
            © {FOOT.year} {FOOT.legal}
            <span className={s.sep} aria-hidden="true" />
            {FOOT.venture}
          </p>
          <a href="#top" className={s.up}>
            Back to the top <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
      <div className={s.word} aria-hidden="true">
        EKAM
      </div>
    </footer>
  );
}
