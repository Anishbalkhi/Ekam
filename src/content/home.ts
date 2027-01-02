import { BRAND, CONTACT, FOOTPRINT, LEADERS, PORTFOLIO, PROJECTS, REASONS } from "@/content/site";

/*
  The new home page's words and pictures (new design, 2 Jan 2027). Every line
  is Ekam's own, from the deck and the current site. Change words here, not in
  the components.
*/

export const MENU = [
  { href: "/about", label: "Our story" },
  { href: "#values", label: "Values" },
  { href: "/projects", label: "Developments" },
  { href: "#contact", label: "Contact" },
];

export const VISIT = { href: "#contact", label: "Book a visit" };

export const HERO = {
  label: BRAND.full,
  /* Ekam's Commitment, last line; the last word is set in gold */
  lead: "We don't just develop spaces. We create the foundations for tomorrow's",
  gold: "landmarks.",
  primary: { href: "#values", label: "Discover our values" },
  secondary: { href: "#contact", label: "Book a site visit" },
  tagline: BRAND.tagline,
  venture: BRAND.venture,
  /* the living room the client saw on the Theme 02 page they chose */
  image: "/house/biz-lounge.webp",
  alt: "A calm living room with a wooden ceiling, soft sofas and a wide window onto green hills.",
};

/* The founders, third on the page: the client asked to show their faces in the 2nd or 3rd section. */
export const FOUNDERS = {
  label: "Our leadership",
  title: "The people behind",
  gold: "Ekam",
  /* a draft, drawn only from the two co-founders' own profiles */
  line: "Two co-founders bringing together development strategy and design sensibility, with one focus: thoughtful projects of lasting value.",
  venture: BRAND.venture,
  more: { href: "/about#leadership", label: "Read full profiles" },
  people: LEADERS,
};

/* Ekam's four values, from the deck: tall photo columns; the one under the pointer opens wider. */
export const VALUES = {
  label: REASONS.tag,
  title: REASONS.title,
  gold: REASONS.titleAccent,
  items: REASONS.items,
};

/*
  The feeling of home: three photos from morning to evening, each beside a short heading and
  one of Ekam's own lines (the Commitment and About text). The headings are drafts.
*/
export const FEELING = {
  label: "The feeling of home",
  title: "The space to",
  gold: "live in",
  items: [
    {
      title: "Something meaningful",
      text: "We believe that every development is an opportunity to create something meaningful.",
      image: "/photos/strip-living.webp",
      alt: "A sunlit living room with a leather sofa, plants and tall windows.",
    },
    {
      title: "Thoughtfully planned",
      text: "From the first vision to the final structure, we are committed to thoughtful planning, responsible development and uncompromising dedication to quality.",
      image: "/photos/estate-kitchen.webp",
      alt: "A calm kitchen in morning light, with a wide window onto a green garden.",
    },
    {
      title: "Lasting value",
      text: "We strive to create spaces that deliver lasting value and contribute meaningfully to the evolving urban landscape.",
      image: "/photos/estate-evening.webp",
      alt: "A modern white villa at dusk, its rooms glowing warm behind tall glass.",
    },
  ],
};

/*
  The one 3D moment: Vihighar, the site's own G+14 tower model (three/towerStage.ts). The camera goes once round it
  as the visitor scrolls; one panel per stop. Facts from the deck (content/site.ts). The building is an illustration.
*/
const V = PROJECTS.find((p) => p.slug === "vihighar")!;
const fact = (label: string) => V.facts.find((f) => f.label === label)?.value ?? "";
export const LANDMARK = {
  name: V.name,
  href: `/projects/${V.slug}`,
  still: "/photos/tower-still.webp",
  stillTall: "/photos/tower-still-tall.webp",
  alt: `Illustration of ${V.name}, a ${fact("Floors")} residential tower with balconies and glass lifts, among trees on a clear morning.`,
  reader: `An illustrated 3D view of ${V.name}, a ${fact("Floors")} ${V.kind.toLowerCase()} tower in ${V.place} on ${fact("Land")} of land. Scrolling takes the camera round it.`,
  note: "Illustration. Not the final design.",
  stops: [
    { label: "Featured development", title: V.name, text: `${V.kind} · ${V.place}. Scroll to go round the tower.` },
    { label: V.place, title: V.line, text: "One address, designed to be recognised from every side.", more: true },
    { label: "Floors", title: fact("Floors"), text: `${V.highlights[0]}: the ground floor and fourteen floors above it.` },
    { label: "Elevation", title: V.highlights[1], text: "Go round to see the tower from every side." },
    { label: "Lifts", title: V.highlights[2], text: "Shown here riding up the front of the tower." },
    { label: "Land", title: fact("Land"), text: "The plot the tower stands on, outlined.", more: true },
  ],
};

/*
  Developments: the three projects after Vihighar (which has the 3D section just above), in the deck's words.
  Their photos are stand-ins until Ekam sends its own, so each card says Illustration.
*/
export const DEVELOPMENTS = {
  label: PORTFOLIO.tag,
  title: "Our",
  gold: "developments",
  line: PORTFOLIO.line,
  all: { label: "View all developments", href: "/projects" },
  items: PROJECTS.filter((p) => p.slug !== "vihighar").map((p) => ({
    name: p.name,
    kind: p.kind,
    place: p.place,
    line: p.line,
    href: `/projects/${p.slug}`,
    image: p.photos[0].src,
    alt: p.photos[0].alt,
  })),
};

/* The legacy quote: the deck's tagline, split into its two lines, over a house at dusk. */
export const LEGACY = {
  mark: BRAND.mark,
  lines: ["Building Landmarks.", "Creating Legacies."],
  credit: BRAND.full,
  venture: BRAND.venture,
  image: "/photos/about-dusk.webp",
};

/* Book a visit: the form on cream. The line under the heading is the enquiry section's draft line. */
export const BOOK = {
  label: "Book a visit",
  title: "Come and see",
  gold: "for yourself",
  line: "Tell us what you are looking for and the Ekam team will get back to you.",
  tabs: [
    { key: "visit", label: "Site visit" },
    { key: "enquiry", label: "Project enquiry" },
  ] as const,
};

/* The charcoal footer. The year is written in: the page is built ahead of time. */
export const FOOT = {
  mark: BRAND.mark,
  tagline: BRAND.tagline,
  legal: BRAND.legal,
  venture: BRAND.venture,
  year: 2027,
  explore: MENU,
  developments: PROJECTS.map((p) => ({ label: p.name, href: `/projects/${p.slug}` })),
  places: FOOTPRINT.places,
  contact: CONTACT,
};
