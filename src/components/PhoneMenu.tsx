"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./PhoneMenu.module.css";

/*
  The top bar's menu on phones (components/TopBar.tsx): the row of five links does not fit a narrow screen, so
  phones get one Menu button instead. It opens a full-screen sheet with the sections as large links
  and "Enquire now" at its foot. Escape or the close button shuts it; while open the page does not
  scroll. Hidden on wider screens, where the links sit in the bar itself.
*/
type Group = { kind: string; href: string; projects: { name: string; place: string; href: string }[] };

export default function PhoneMenu({
  items,
  groups = [],
  home = true,
}: {
  items: { id: string; menu?: string; href?: string }[];
  /** the projects by kind, listed under the links (components/TopBar.tsx) */
  groups?: Group[];
  /** on the home page the links scroll to the sections; elsewhere they are plain links */
  home?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);

  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    closer.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", key);
    return () => {
      root.style.overflow = before;
      removeEventListener("keydown", key);
    };
  }, [open]);

  // close first, so the page can scroll again, then go to the section
  const go = (id: string) => (e: React.MouseEvent) => {
    if (!home) {
      setOpen(false);
      return;
    }
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "auto", block: "start" });
      history.replaceState(null, "", `#${id}`);
    });
  };

  const shut = () => {
    setOpen(false);
    opener.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <button
        ref={opener}
        type="button"
        className={styles.button}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span>Menu</span>
        <i aria-hidden="true" />
      </button>
      {ready &&
        createPortal(
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label="Menu" data-open={open ? "" : undefined} inert={!open}>
            <div className={styles.top}>
              <span className={styles.brand}>EKAM</span>
              <button ref={closer} type="button" className={styles.close} onClick={shut} aria-label="Close the menu">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <nav className={styles.links} aria-label="Sections">
              {items.map((c, i) => (
                <a key={c.id} href={c.href ?? `#${c.id}`} onClick={go(c.id)} style={{ "--i": i } as React.CSSProperties}>
                  {c.menu}
                </a>
              ))}
            </nav>
            {groups.length > 0 && (
              <div className={styles.devs}>
                {groups.map((g) => (
                  <div key={g.kind}>
                    <a href={g.href} className={styles.devKind} onClick={() => setOpen(false)}>
                      {g.kind}
                    </a>
                    {g.projects.map((p) => (
                      <a key={p.href} href={p.href} className={styles.devLink} onClick={() => setOpen(false)}>
                        {p.name}
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <a href={home ? "#contact" : "/#contact"} className={styles.enquire} onClick={go("contact")}>
              Enquire now
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          </div>,
          document.body,
        )}
    </>
  );
}
