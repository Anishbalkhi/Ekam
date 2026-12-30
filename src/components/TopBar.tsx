"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import PhoneMenu from "@/components/PhoneMenu";
import { BRAND, PROJECTS, type ProjectKind } from "@/content/site";
import styles from "./TopBar.module.css";

const KINDS: ProjectKind[] = ["Residential", "Plotted", "Commercial & industrial"];
const slugOf = (k: string) => k.toLowerCase().replace(/[^a-z]+/g, "-");

/** the projects, grouped by kind, for the drop-down and the phone menu */
export const GROUPS = KINDS.map((k) => ({
  kind: k,
  href: `/projects#group-${slugOf(k)}`,
  projects: PROJECTS.filter((p) => p.kind === k).map((p) => ({ name: p.name, place: p.place, href: `/projects/${p.slug}` })),
})).filter((g) => g.projects.length);

/*
  The one top bar of every page (stage 4 of the redesign, 30 Dec 2026). On the home page it floats
  over the first photograph in white, turns solid once the page is scrolled, slips away while the
  visitor scrolls down and comes back as soon as they scroll up, so it never sits over a heading.
  On the inner pages it is solid and stays at the top. "Our developments" opens a panel with the
  projects grouped by kind (on hover, or on click and the keyboard); phones get the Menu button.
*/
export default function TopBar({ home = false, current }: { home?: boolean; current?: "about" | "projects" }) {
  const [solid, setSolid] = useState(!home);
  const [away, setAway] = useState(false);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const closeTimer = useRef(0);

  /* solid once scrolled; away while scrolling down past the first view, back on the way up */
  useEffect(() => {
    if (!home) return;
    let last = scrollY;
    let raf = 0;
    const check = () => {
      raf = 0;
      const y = scrollY;
      setSolid(y > 40);
      if (Math.abs(y - last) > 6) {
        setAway(y > last && y > innerHeight * 0.8);
        last = y;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [home]);

  /* the panel closes on Escape and on a click anywhere else */
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const click = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("keydown", key);
    addEventListener("click", click);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("click", click);
    };
  }, [open]);

  useEffect(() => {
    if (open) setAway(false);
  }, [open]);

  const enter = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const leave = () => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 180);
  };

  const at = (id: string) => (home ? `#${id}` : `/#${id}`);
  const items = [
    { id: "about", menu: "About", href: home ? "#about" : "/about" },
    { id: "projects", menu: "Our developments", href: home ? "#projects" : "/projects" },
    { id: "footprint", menu: "Where we build", href: at("footprint") },
    { id: "values", menu: "Values", href: at("values") },
    { id: "leadership", menu: "Leadership", href: at("leadership") },
  ];

  return (
    <header
      className={styles.bar}
      data-home={home ? "" : undefined}
      data-solid={solid || open ? "" : undefined}
      data-away={away && !open ? "" : undefined}
    >
      <Link href={home ? "#top" : "/"} className={styles.logo} aria-label={`${BRAND.legal}, ${home ? "back to the top" : "home"}`}>
        <Image src="/brand/ekam-emblem-md.webp" alt="" width={44} height={44} />
        <span>
          <b>EKAM</b>
          <i>Signature Developments LLP</i>
        </span>
      </Link>

      <nav className={styles.nav} aria-label="Main">
        <Link href={items[0].href} aria-current={current === "about" ? "page" : undefined}>
          About
        </Link>
        <div className={styles.drop} ref={wrap} onMouseEnter={enter} onMouseLeave={leave}>
          <button
            type="button"
            className={styles.dropButton}
            aria-expanded={open}
            aria-controls="developments-panel"
            aria-current={current === "projects" ? "page" : undefined}
            onClick={() => setOpen((o) => !o)}
          >
            Our developments
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 4.5 6 8l3.5-3.5" />
            </svg>
          </button>
          <div id="developments-panel" className={styles.panel} data-open={open ? "" : undefined} inert={!open}>
            <div className={styles.groups}>
              {GROUPS.map((g) => (
                <div key={g.kind} className={styles.group}>
                  <Link href={g.href} className={styles.groupName} onClick={() => setOpen(false)}>
                    {g.kind}
                    <span>{g.projects.length === 1 ? "1 project" : `${g.projects.length} projects`}</span>
                  </Link>
                  <ul>
                    {g.projects.map((p) => (
                      <li key={p.href}>
                        <Link href={p.href} onClick={() => setOpen(false)}>
                          <b>{p.name}</b>
                          <small>{p.place}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Link href="/projects" className={styles.all} onClick={() => setOpen(false)}>
              View all developments
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>
        {items.slice(2).map((c) => (
          <Link key={c.id} href={c.href}>
            {c.menu}
          </Link>
        ))}
      </nav>

      <Link href={at("contact")} className={styles.enquire}>
        Enquire
      </Link>

      <PhoneMenu items={items} groups={GROUPS} home={home} />
    </header>
  );
}
