import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/content/site";
import TopBar from "@/components/TopBar";
import WhatsApp from "@/components/WhatsApp";
import styles from "./PageFrame.module.css";

/*
  The frame of the inner pages (/projects and each project's page): the site's one top bar
  (components/TopBar.tsx), the page itself, and a short footer. The About page uses the same bar.
  current: which link is the page the visitor is on.
*/
export default function PageFrame({ current, children }: { current?: "about" | "projects"; children: ReactNode }) {
  return (
    <div className={styles.page}>
      <TopBar current={current} />
      <main>{children}</main>
      <footer className={styles.foot}>
        <span>© 2026 {BRAND.legal}</span>
        <Link href="/">Back to the home page</Link>
      </footer>
      <WhatsApp always />
    </div>
  );
}
