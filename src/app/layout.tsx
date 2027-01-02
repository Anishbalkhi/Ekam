import { SITE_URL } from "@/lib/siteUrl";
import type { Metadata, Viewport } from "next";
import { Archivo, Cinzel, Cormorant_Garamond, Inter, Inter_Tight, Karla, Marcellus, Mrs_Saint_Delafield } from "next/font/google";
import "./globals.css";
import Cursor from "@/components/Cursor";

/* Its wide heavy cut draws the giant EKAM behind the house. */
const sans = Archivo({ variable: "--font-wide", subsets: ["latin"], axes: ["wdth"] });
/* The name EKAM and the room names, to match the lettering in the logo. */
const brand = Cinzel({ variable: "--font-brand", subsets: ["latin"], weight: ["500"] });
/* Every heading: Inter Tight, one medium cut, set close. Bodoni Moda was tried 31 Dec 2026 and the user asked for these fonts back the same day (Marcellus tried 30 Dec). The variable keeps its old name. */
const serif = Inter_Tight({ variable: "--font-serif", subsets: ["latin"], weight: "500" });
/* The tagline on the loading screen: a fine italic, light beside the logo's lettering. */
const fine = Cormorant_Garamond({ variable: "--font-fine", subsets: ["latin"], weight: ["500"], style: ["italic"] });
/* Everything that is read: paragraphs, menu, buttons, labels. Inter, beside Inter Tight. */
const clean = Inter({ variable: "--font-clean", subsets: ["latin"] });
/* The one handwritten word, "signature", on the first view. */
const script = Mrs_Saint_Delafield({ variable: "--font-script", subsets: ["latin"], weight: "400" });
/* The new design (2 Jan 2027, client's pick): Marcellus for headings, carved like the logo's lettering; Karla for everything that is read. */
const head = Marcellus({ variable: "--font-head", subsets: ["latin"], weight: "400" });
const body = Karla({ variable: "--font-body", subsets: ["latin"], weight: ["300", "400", "500", "600"], style: ["normal", "italic"] });

/*
  The share picture (opengraph-image.jpg) and the tab icons (icon.png,
  apple-icon.png) sit beside this file and are picked up by name.
  metadataBase gives the share picture a full link: lib/siteUrl.ts (set SITE_URL
  on Vercel once the domain is connected).
*/
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Ekam Signature Developments LLP",
  description: "Ekam Signature Developments is a real-estate developer building thoughtfully planned residential, plotted, commercial and industrial projects. See our developments across Panvel, Pen and Ahilyanagar, and book a site visit.",
  openGraph: {
    type: "website",
    siteName: "Ekam Signature Developments LLP",
    title: "Ekam Signature Developments LLP",
    description: "Residential, plotted, commercial and industrial developments by Ekam Signature Developments. Building Landmarks. Creating Legacies.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d0d0d", // the black of the loading sheet, the first thing a phone shows
  colorScheme: "dark",
  viewportFit: "cover", // lets the page keep clear of a phone's home bar
};

/*
  If the page's scripts never arrive, nothing would take the loading screen
  away. This one line of plain script waits, then shows the still version of
  section 1 instead. It does nothing when the page has started normally,
  including while the opening waits at its Enter buttons (data-stage "ready").
*/
const RESCUE = `setTimeout(function(){var r=document.documentElement;if(!r.dataset.stage){var s=document.getElementById("top");if(s&&!s.querySelector("canvas"))s.setAttribute("data-no3d","");r.classList.remove("lock");r.dataset.stage="revealed"}},12000)`;

/*
  The loading screen's lockup is set in the logo's lettering, Cinzel. Its
  entrance waits (html[data-fonts]) until that cut has arrived, so on a slow
  phone the word never shows in a stand-in font first and then jumps; after
  1.5 s it goes ahead regardless.
*/
const FONTS_READY = `(function(){var d=document.documentElement,go=function(){d.setAttribute("data-fonts","")};if(!document.fonts||!document.fonts.load){go();return}setTimeout(go,1500);document.fonts.load('500 100px Cinzel','EKAM').then(go,go)})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    /* suppressHydrationWarning: RESCUE may have marked this element before React got to it */
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${brand.variable} ${script.variable} ${serif.variable} ${fine.variable} ${clean.variable} ${head.variable} ${body.variable}`}>
      <body>
        {children}
        <Cursor />
        <script dangerouslySetInnerHTML={{ __html: RESCUE }} />
        <script dangerouslySetInnerHTML={{ __html: FONTS_READY }} />
      </body>
    </html>
  );
}
