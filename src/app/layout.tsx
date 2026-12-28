import type { Metadata, Viewport } from "next";
import { Archivo, Cinzel, Cormorant_Garamond, DM_Serif_Display, Manrope, Mrs_Saint_Delafield } from "next/font/google";
import { preload } from "react-dom";
import "./globals.css";

/* Everything that is read: menu, buttons, paragraphs. Its wide heavy cut draws the giant EKAM behind the house. */
const sans = Archivo({ variable: "--font-wide", subsets: ["latin"], axes: ["wdth"] });
/* The name EKAM and the room names, to match the lettering in the logo. */
const brand = Cinzel({ variable: "--font-brand", subsets: ["latin"], weight: ["500"] });
/* The big words of each room's headline in the walk-through: a high-contrast display serif. */
const serif = DM_Serif_Display({ variable: "--font-serif", subsets: ["latin"], weight: "400" });
/* The tagline on the loading screen: a fine italic, light beside the logo's lettering. */
const fine = Cormorant_Garamond({ variable: "--font-fine", subsets: ["latin"], weight: ["500"], style: ["italic"] });
/* What is said about each room, and the controls over the picture. */
const clean = Manrope({ variable: "--font-clean", subsets: ["latin"] });
/* The one handwritten word, "signature", on the first view. */
const script = Mrs_Saint_Delafield({ variable: "--font-script", subsets: ["latin"], weight: "400" });

/*
  The share picture (opengraph-image.jpg) and the tab icons (icon.png,
  apple-icon.png) sit beside this file and are picked up by name.
  metadataBase is not set: the site's real address is not known yet. Set it
  here once it is, so the share picture gets a full link.
*/
export const metadata: Metadata = {
  title: "Ekam Signature Developments LLP",
  description: "Ekam Signature Developments is a real-estate developer building thoughtfully planned residential projects. Tour our show home in 3D and book a site visit.",
  openGraph: {
    type: "website",
    siteName: "Ekam Signature Developments LLP",
    title: "Ekam Signature Developments LLP",
    description: "Residential projects by Ekam Signature Developments. Tour our show home in 3D.",
  },
};

export const viewport: Viewport = {
  themeColor: "#414a54", // the top of the dusk sky in section 1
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
  /* the 3D house and the decoder for its packed shapes: asked for as the page starts, not once its scripts have run */
  preload("/house/house.glb", { as: "fetch", crossOrigin: "anonymous" });
  preload("/draco/draco_wasm_wrapper.js", { as: "fetch", crossOrigin: "anonymous" });
  preload("/draco/draco_decoder.wasm", { as: "fetch", crossOrigin: "anonymous" });
  return (
    /* suppressHydrationWarning: RESCUE may have marked this element before React got to it */
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${brand.variable} ${script.variable} ${serif.variable} ${fine.variable} ${clean.variable}`}>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: RESCUE }} />
        <script dangerouslySetInnerHTML={{ __html: FONTS_READY }} />
      </body>
    </html>
  );
}
