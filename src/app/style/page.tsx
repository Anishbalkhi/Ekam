import type { Metadata } from "next";
import Image from "next/image";
import { Bodoni_Moda, Inter, Manrope, Marcellus, Outfit, Playfair_Display } from "next/font/google";
import { BRAND, PROJECTS } from "@/content/site";
import styles from "./style.module.css";

/*
  Stage 1 of the premium redesign (30 Dec 2026): a hidden page with three colour-and-font
  options, so the client can pick one before the whole site changes. Not linked from the
  site and kept out of search engines. Each option is Ekam's own (accent warmed from the
  emblem's gold, its own font pair), taking only the ideas the client liked from her
  reference sites (lots of white, a calm accent, easy access), never their exact colours,
  fonts or wording.
*/

const playfair = Playfair_Display({ variable: "--sa-head", subsets: ["latin"], weight: ["400", "500"] });
const manrope = Manrope({ variable: "--sa-text", subsets: ["latin"], weight: ["400", "500", "600"] });
const marcellus = Marcellus({ variable: "--sb-head", subsets: ["latin"], weight: "400" });
const inter = Inter({ variable: "--sb-text", subsets: ["latin"], weight: ["400", "500", "600"] });
const bodoni = Bodoni_Moda({ variable: "--sc-head", subsets: ["latin"], weight: ["400", "500"] });
const outfit = Outfit({ variable: "--sc-text", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "Style options",
  robots: { index: false, follow: false },
};

type Option = {
  key: "a" | "b" | "c";
  name: string;
  mood: string;
  fonts: string;
  swatches: { name: string; hex: string }[];
};

const OPTIONS: Option[] = [
  {
    key: "a",
    name: "Option A · White and rose gold",
    mood: "Crisp white pages, near-black text, a rose gold warmed from the emblem's gold. Bright and clean.",
    fonts: "Headings: Playfair Display · Text: Manrope",
    swatches: [
      { name: "Page", hex: "#FFFFFF" },
      { name: "Soft", hex: "#F6F1EE" },
      { name: "Text", hex: "#1E1B1A" },
      { name: "Rose gold", hex: "#B5806A" },
      { name: "Footer", hex: "#1E1B1A" },
    ],
  },
  {
    key: "b",
    name: "Option B · Ivory and warm rose",
    mood: "Soft ivory pages, warm charcoal text, a gentler rose. The calmest and warmest of the three.",
    fonts: "Headings: Marcellus · Text: Inter",
    swatches: [
      { name: "Page", hex: "#FAF6F1" },
      { name: "Soft", hex: "#F1E8DF" },
      { name: "Text", hex: "#2D2926" },
      { name: "Rose", hex: "#C28D74" },
      { name: "Footer", hex: "#2D2926" },
    ],
  },
  {
    key: "c",
    name: "Option C · Black, white and champagne",
    mood: "White pages, deep black text and footer, a champagne gold. The boldest and most classic.",
    fonts: "Headings: Bodoni Moda · Text: Outfit",
    swatches: [
      { name: "Page", hex: "#FFFFFF" },
      { name: "Soft", hex: "#F4F2EE" },
      { name: "Text", hex: "#141414" },
      { name: "Champagne", hex: "#B59A6B" },
      { name: "Footer", hex: "#141414" },
    ],
  },
];

const KINDS = [
  { name: "Residential", count: "2 projects", image: "/projects/vihighar-2.webp" },
  { name: "Plotted", count: "1 project", image: "/projects/bougainville-2.webp" },
  { name: "Commercial & industrial", count: "1 project", image: "/projects/sh-interiors-2.webp" },
];

const MENU = ["About", "Our developments", "Where we build", "Leadership"];

function Sample({ o }: { o: Option }) {
  const cards = PROJECTS.slice(0, 3);
  return (
    <section className={`${styles.option} ${styles[o.key]}`} aria-labelledby={`opt-${o.key}`}>
      <div className={styles.label}>
        <h2 id={`opt-${o.key}`}>{o.name}</h2>
        <p>{o.mood}</p>
        <p className={styles.fonts}>{o.fonts}</p>
        <ul className={styles.swatches}>
          {o.swatches.map((s) => (
            <li key={s.name}>
              <i style={{ background: s.hex }} />
              <b>{s.name}</b>
              <span>{s.hex}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.site}>
        <header className={styles.bar}>
          <span className={styles.logo}>
            <Image src={BRAND.mark} alt="" width={34} height={34} />
            <span>
              <b>EKAM</b>
              <small>Signature Developments</small>
            </span>
          </span>
          <nav>
            {MENU.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </nav>
          <span className={styles.enquire}>Enquire</span>
        </header>

        <div className={styles.hero}>
          <Image src="/photos/sign-white-villa.webp" alt="" fill sizes="(max-width: 900px) 100vw, 1200px" />
          <div className={styles.heroText}>
            <p className={styles.kicker}>Ekam Signature Developments</p>
            <h3>
              Building Landmarks.
              <br />
              Creating Legacies.
            </h3>
            <span className={styles.btnLight}>Explore our developments</span>
          </div>
        </div>

        <div className={styles.block}>
          <p className={styles.kicker}>What we build</p>
          <h4>Residential, plotted, commercial and industrial.</h4>
          <ul className={styles.kinds}>
            {KINDS.map((k) => (
              <li key={k.name}>
                <div className={styles.kindPic}>
                  <Image src={k.image} alt="" fill sizes="(max-width: 900px) 50vw, 300px" />
                </div>
                <b>{k.name}</b>
                <span>{k.count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`${styles.block} ${styles.soft}`}>
          <div className={styles.rowHead}>
            <div>
              <p className={styles.kicker}>Our developments</p>
              <h4>Every project, in one place.</h4>
            </div>
            <span className={styles.btn}>View all</span>
          </div>
          <ul className={styles.cards}>
            {cards.map((p) => (
              <li key={p.slug}>
                <div className={styles.cardPic}>
                  <Image src={p.photos[0].src} alt="" fill sizes="(max-width: 900px) 100vw, 400px" />
                </div>
                <span className={styles.tag}>{p.kind}</span>
                <b>{p.name}</b>
                <span className={styles.place}>{p.place}</span>
                <span className={styles.more}>View project</span>
              </li>
            ))}
          </ul>
        </div>

        <footer className={styles.foot}>
          <b>EKAM</b>
          <span>Panvel · Navi Mumbai periphery · Pen · Ahilyanagar</span>
          <span className={styles.btnFoot}>Talk to us</span>
        </footer>
      </div>
    </section>
  );
}

export default function StylePage() {
  const fonts = [playfair, manrope, marcellus, inter, bodoni, outfit].map((f) => f.variable).join(" ");
  return (
    <main className={`${styles.page} ${fonts}`}>
      <header className={styles.intro}>
        <p>Ekam · new look</p>
        <h1>Three style options</h1>
        <p>
          Each option shows the same parts of the new site in its own colours and fonts: the top bar, the opening
          picture, what Ekam builds, the project cards and the footer. Please pick the one that feels right, or say
          what to mix (for example, the colours of A with the fonts of B).
        </p>
      </header>
      {OPTIONS.map((o) => (
        <Sample key={o.key} o={o} />
      ))}
    </main>
  );
}
