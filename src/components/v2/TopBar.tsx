"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MENU, VISIT } from "@/content/home";
import s from "./TopBar.module.css";

/*
  The new top bar (2 Jan 2027). Over the hero it is see-through: the logo sits on the
  pearl panel, the menu over the photo. Once the visitor scrolls past the first screen it
  turns into a solid pearl bar with a hairline under it. On a phone the menu folds into
  a button that opens a full-screen pearl menu.
*/
export default function TopBar() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > window.innerHeight * 0.6);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <header className={s.bar} data-solid={solid || undefined} data-open={open || undefined}>
      <Link href="/" className={s.brand} aria-label="Ekam Signature Developments, home">
        <Image src="/brand/ekam-emblem-md.webp" alt="" width={44} height={44} priority />
        <span className={s.name}>EKAM</span>
      </Link>

      <nav className={s.nav} aria-label="Main">
        {MENU.map((m) => (
          <a key={m.href} href={m.href} className={s.item}>
            {m.label}
          </a>
        ))}
        <a href={VISIT.href} className={s.visit}>
          {VISIT.label}
        </a>
      </nav>

      <button className={s.toggle} aria-expanded={open} aria-controls="v2-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
        <span />
        <span />
      </button>

      <div id="v2-menu" className={s.sheet} hidden={!open}>
        <nav aria-label="Main">
          {MENU.map((m) => (
            <a key={m.href} href={m.href} onClick={() => setOpen(false)}>
              {m.label}
            </a>
          ))}
        </nav>
        <a href={VISIT.href} className={s.sheetVisit} onClick={() => setOpen(false)}>
          {VISIT.label}
        </a>
      </div>
    </header>
  );
}
