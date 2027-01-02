import type { Metadata } from "next";
import Image from "next/image";
import { BRAND } from "@/content/site";
import ui from "@/components/v2/ui.module.css";
import s from "./system.module.css";

/*
  Step 1 of the new design (2 Jan 2027): the colours, fonts and shared pieces
  every new section is built from, on one hidden page (not linked, not indexed).
*/
export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const COLOURS = [
  { name: "Pearl", hex: "#FAF7F1", use: "The page" },
  { name: "Cream", hex: "#EFE7DA", use: "Panels and cards" },
  { name: "Champagne", hex: "#B8976A", use: "Lines, marks, large fills" },
  { name: "Antique gold", hex: "#94743F", use: "Hover, gold words in headings" },
  { name: "Charcoal", hex: "#2A2520", use: "Text and the footer" },
];

const VALUES = ["Quality", "Innovation", "Trust", "Commitment"];

export default function System() {
  return (
    <main className={s.page}>
      <header className={`${ui.wrap} ${s.top}`}>
        <Image src="/brand/ekam-emblem-md.webp" alt="" width={56} height={56} />
        <div>
          <div className={s.name}>EKAM</div>
          <div className={s.sub}>SIGNATURE DEVELOPMENTS</div>
        </div>
      </header>

      <section className={ui.wrap}>
        <div className={ui.label}>Design system · the new Ekam</div>
        <h1 className={`${ui.display} ${s.title}`}>
          We don&apos;t just develop spaces. We create the foundations for tomorrow&apos;s <span className={ui.accent}>landmarks.</span>
        </h1>
        <p className={`${ui.lead} ${s.leadw}`}>Pearl and champagne gold, headings in Marcellus, text in Karla. Every new section of the site is built from the pieces on this page.</p>
        <div className={s.row}>
          <a className={ui.button} href="#">Discover our values</a>
          <a className={ui.ghost} href="#">Book a site visit</a>
          <a className={ui.link} href="#">Read our story</a>
        </div>
      </section>

      <section className={`${ui.wrap} ${s.block}`}>
        <div className={ui.label}>Colours</div>
        <div className={s.swatches}>
          {COLOURS.map((c) => (
            <div key={c.hex}>
              <div className={s.chip} style={{ background: c.hex }} />
              <div className={s.cname}>{c.name}</div>
              <div className={s.cmeta}>{c.hex} · {c.use}</div>
            </div>
          ))}
        </div>
      </section>

      <section className={`${ui.wrap} ${s.block} ${s.types}`}>
        <div>
          <div className={ui.label}>Headings · Marcellus</div>
          <div className={s.aa}>Aa</div>
          <h2 className={ui.h2}>Building landmarks. <span className={ui.accent}>Creating legacies.</span></h2>
          <h3 className={`${ui.h3} ${s.gapTop}`}>Thoughtfully planned homes</h3>
        </div>
        <div>
          <div className={ui.label}>Text · Karla</div>
          <div className={s.aa} style={{ fontFamily: "var(--body)" }}>Aa</div>
          <p className={ui.lead}>We are a real estate development and construction company focused on transforming land opportunities into thoughtfully planned residential and commercial developments.</p>
          <p className={`${ui.text} ${s.gapTop}`}>Body text at 16.5 px for long reading. Labels, buttons and menus use the same face in spaced capitals.</p>
        </div>
      </section>

      <section className={`${ui.wrap} ${s.block} ${s.split}`}>
        <div className={`${ui.photo} ${s.img}`}>
          <Image src="/photos/home-light.webp" alt="A calm living room in soft daylight." fill sizes="(max-width: 900px) 100vw, 50vw" style={{ objectFit: "cover" }} />
        </div>
        <div className={s.splitText}>
          <div className={ui.label}>Image and text</div>
          <h2 className={ui.h2}>Spaces that feel like <span className={ui.accent}>home</span></h2>
          <p className={ui.text}>Square-cornered photos with a soft golden-daylight grade, set beside a short heading and a few lines. This rhythm repeats down the new home page.</p>
          <a className={ui.link} href="#">Explore developments</a>
        </div>
      </section>

      <section className={`${ui.wrap} ${s.block}`}>
        <div className={ui.label}>Cards</div>
        <div className={s.cards}>
          {VALUES.map((v, i) => (
            <div key={v} className={s.card}>
              <div className={s.num}>0{i + 1}</div>
              <div className={ui.h3}>{v}</div>
            </div>
          ))}
        </div>
      </section>

      <footer className={s.foot}>
        <div className={ui.wrap}>
          <div className={s.name} style={{ color: "#fff" }}>EKAM</div>
          <p className={s.tag}>{BRAND.tagline}</p>
          <p className={s.venture}>{BRAND.venture}</p>
        </div>
      </footer>
    </main>
  );
}
