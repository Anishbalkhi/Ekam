/*
  Everything a real-estate site of this kind says, in one place.

  This file is the template: to make the same site for another project, change
  the words and pictures here and the order of FLOW, and leave the section
  components alone. TEMPLATE.md at the project root explains each part.

  For Ekam: every line below is a draft written for the layout, to be confirmed
  by Ekam before launch. Nothing here is a fact about a real project (no prices,
  sizes, places or dates); add those only from Ekam's own material. The
  photographs in public/photos are free Unsplash stock, stand-ins until Ekam's
  own project photos are ready.
*/

/** The kinds of section the template has. The first three show the 3D house; the rest are plain pages any project can fill. */
export type SectionKind =
  | "walkthrough"
  | "about"
  | "rooms"
  | "flyover"
  | "reasons"
  | "highlights"
  | "quote"
  | "closing";

export type Chapter = {
  /** which section to show */
  kind: SectionKind;
  /** the section's id on the page, for links (#about) */
  id: string;
  /** the link's words in the footer's menu; leave out to keep the chapter out of the menu */
  menu?: string;
};

/**
 * The flow: the order the visitor meets the sections in, read as one visit
 * to a real-estate company. The footer ("Book a site visit", id "contact") always ends the page.
 *   show home → about the company → our homes → architecture → why Ekam → amenities → promise → last word → enquiry
 */
export const FLOW: Chapter[] = [
  { kind: "walkthrough", id: "top", menu: "Show home" },
  { kind: "about", id: "about", menu: "About" },
  { kind: "rooms", id: "rooms", menu: "Our homes" },
  { kind: "flyover", id: "outside", menu: "Architecture" },
  { kind: "reasons", id: "reasons", menu: "Why Ekam" },
  { kind: "highlights", id: "highlights", menu: "Amenities" },
  { kind: "quote", id: "quote" },
  { kind: "closing", id: "space" },
];

export const BRAND = {
  /** the short name */
  short: "Ekam Signature",
  /** the full name, used as the quote's credit */
  full: "Ekam Signature Developments",
  /** the small mark set in the dome of the reasons section */
  mark: "/brand/ekam-emblem-md.webp",
};

/** A few large lines about the developer; a picture grows from under them to fill the screen. */
export const ABOUT = {
  tag: "About Ekam",
  text: "Ekam Signature Developments is a real-estate developer creating residential projects for people who want more from where they live: thoughtfully planned homes, honest construction and a clear process from booking to possession.",
  image: "/photos/home-about.webp",
  alt: "A modern home in dark panels and warm timber, its entrance lit at dusk.",
};

/** A dome rises over a picture, its title set along the curve; three reasons below. */
export const REASONS = {
  tag: "Why Ekam",
  title: "Three reasons to",
  titleAccent: "choose Ekam",
  /** best when it is the view the section before ends on, so the two meet without a cut */
  image: "/photos/home-reasons.webp",
  items: [
    {
      title: "Design-led projects",
      text: "Every project is planned around how people live, not only around the built-up area.",
    },
    {
      title: "Quality construction",
      text: "Trusted materials, skilled teams and checks at every stage of the build.",
    },
    {
      title: "A transparent process",
      text: "Clear plans, clear paperwork and steady updates from booking to possession.",
    },
  ],
};

/** Numbered entries stepping from side to side down the page. Four reads best. */
export const HIGHLIGHTS = {
  tag: "Amenities and features",
  title: "Living, well planned",
  items: [
    {
      title: "Light-filled residences",
      text: "Layouts arranged around daylight and fresh air, so every room feels open.",
      image: "/photos/home-light.webp",
    },
    {
      title: "Landscaped open spaces",
      text: "Gardens, decks and leisure areas that give every home room to breathe.",
      image: "/photos/home-garden.webp",
    },
    {
      title: "Modern kitchens",
      text: "Well-planned kitchens with room to cook, store and gather.",
      image: "/photos/home-kitchen.webp",
    },
    {
      title: "Welcoming after dark",
      text: "Thoughtful lighting across homes and shared spaces, so coming home feels good at any hour.",
      image: "/photos/home-dusk.webp",
    },
  ],
};

/** One line the developer stands by. Its credit is BRAND.full. Never a made-up customer review. */
export const QUOTE = {
  text: "We don't just build houses. We build homes people are proud to come back to.",
};

/** A strip of photographs under the quote, sliding sideways as the page scrolls. Six to eight reads best. */
export const STRIP = [
  { image: "/photos/home-about.webp", label: "Entrances", tall: true },
  { image: "/photos/strip-living.webp", label: "Living rooms" },
  { image: "/photos/strip-bath.webp", label: "Bathrooms", tall: true },
  { image: "/photos/home-garden.webp", label: "Gardens" },
  { image: "/photos/strip-facade.webp", label: "Architecture" },
  { image: "/photos/home-kitchen.webp", label: "Kitchens", tall: true },
  { image: "/photos/strip-bedroom.webp", label: "Bedrooms" },
  { image: "/photos/strip-poolstair.webp", label: "Pools and terraces" },
];

/** The last word before the footer: a dome rises over a picture, the final words in the script hand. */
export const CLOSING = {
  lines: ["The space", "to"],
  script: "live in",
  image: "/photos/estate-space.webp",
  alt: "A warm, open living room with a grey sofa, leather stools and tall windows onto greenery.",
};
