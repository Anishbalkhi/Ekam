import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/content/site";
import WhatsApp from "@/components/WhatsApp";
import styles from "./PageFrame.module.css";

/*
  The frame of the inner pages (/projects and each project's page): the charcoal top bar with the
  logo and the page links, the page itself, and a short footer. The About page keeps its own copy
  of the same bar (app/about). current: which link is the page the visitor is on.
*/
export default function PageFrame({ current, children }: { current?: "about" | "projects"; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <Link href="/" className={styles.logo} aria-label={`${BRAND.legal}, home`}>
          <Image src="/brand/ekam-emblem-md.webp" alt="" width={52} height={52} />
          <span>
            <b>EKAM</b>
            <i>Signature Developments LLP</i>
          </span>
        </Link>
        <nav className={styles.nav} aria-label="Pages">
          <Link href="/">Home</Link>
          <Link href="/about" aria-current={current === "about" ? "page" : undefined}>
            About
          </Link>
          <Link href="/projects" aria-current={current === "projects" ? "page" : undefined}>
            Projects
          </Link>
          <Link href="/#contact" className={styles.navCta}>
            Enquire now
          </Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer className={styles.foot}>
        <span>© 2026 {BRAND.legal}</span>
        <Link href="/">Back to the home page</Link>
      </footer>
      <WhatsApp always />
    </div>
  );
}
