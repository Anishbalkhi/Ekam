/*
  Everything a real-estate site of this kind says, in one place.

  This file is the template: to make the same site for another project, change
  the words and pictures here and the order of FLOW, and leave the section
  components alone. TEMPLATE.md at the project root explains each part.

  For Ekam: every line below is a draft written for the layout, to be confirmed
  by Ekam before launch. Nothing here is a fact about a real project (no prices,
  sizes, places or dates); add those only from Ekam's own material.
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
  /** the section's id on the page, for links (#about) and for the chapter marker */
  id: string;
  /** the one word the chapter marker shows while this section is on screen */
  chapter: string;
  /** the link's words in the footer's menu; leave out to keep the chapter out of the menu */
  menu?: string;
};

/**
 * The flow: the order the visitor meets the sections in, read as one visit
 * to the home. The footer ("Book a visit", id "contact") always ends the page.
 *   arrive → who builds it → inside → outside → why → the details → belief → last word → visit
 */
export const FLOW: Chapter[] = [
  { kind: "walkthrough", id: "top", chapter: "Arrive", menu: "Walk-through" },
  { kind: "about", id: "about", chapter: "About", menu: "About" },
  { kind: "rooms", id: "rooms", chapter: "Inside", menu: "Room by room" },
  { kind: "flyover", id: "outside", chapter: "Outside", menu: "Outside" },
  { kind: "reasons", id: "reasons", chapter: "Why us", menu: "Why Ekam" },
  { kind: "highlights", id: "highlights", chapter: "Details", menu: "Details" },
  { kind: "quote", id: "quote", chapter: "Belief" },
  { kind: "closing", id: "space", chapter: "Home" },
];

/** The footer is always the last chapter. */
export const VISIT_CHAPTER = { id: "contact", chapter: "Visit" };

export const BRAND = {
  /** the short name, run large across the screen in the quote section */
  short: "Ekam Signature",
  /** the full name, used as the quote's credit */
  full: "Ekam Signature Developments",
  /** the small mark set in the dome of the reasons section */
  mark: "/brand/ekam-emblem-md.webp",
};

/** A few large lines about the developer; a picture grows from under them to fill the screen. */
export const ABOUT = {
  tag: "About Ekam",
  text: "Ekam Signature Developments is a real-estate developer that builds homes around the way people live in them: planned with care, built with honest materials and finished down to the last detail before the keys are handed over.",
  image: "/house/biz-terrace.webp",
  alt: "An Ekam house from above at dusk: the roof terrace with its chairs, the glass rooms lit below.",
};

/** A dome rises over a picture, its title set along the curve; three reasons below. */
export const REASONS = {
  title: "Three reasons to choose Ekam",
  /** best when it is the view the section before ends on, so the two meet without a cut */
  image: "/house/biz-front.webp",
  items: [
    {
      title: "Design comes first",
      text: "Every project starts with the people who will live in it, not with the floor area.",
    },
    {
      title: "Built with care",
      text: "Honest materials, skilled builders and checks at every stage of construction.",
    },
    {
      title: "Clear to the keys",
      text: "Open, steady communication from your first visit to the day you move in.",
    },
  ],
};

/** Numbered entries stepping from side to side down the page. Four reads best. */
export const HIGHLIGHTS = {
  tag: "Every Ekam home",
  title: "Made to be lived in",
  items: [
    {
      title: "Light in every room",
      text: "Plans arranged around daylight, so no room is left in the dark.",
      image: "/house/biz-lounge.webp",
    },
    {
      title: "Space outdoors",
      text: "A garden, a deck or a terrace, so every home has room to breathe.",
      image: "/house/biz-terrace.webp",
    },
    {
      title: "Kitchens to gather in",
      text: "The heart of the home, planned for cooking, eating and talking together.",
      image: "/house/biz-kitchen.webp",
    },
    {
      title: "Welcoming after dark",
      text: "Lighting designed inside and out, so the home glows in the evening.",
      image: "/house/foot-night.webp",
    },
  ],
};

/** One line the developer stands by. Its credit is BRAND.full. Never a made-up customer review. */
export const QUOTE = {
  text: "A house becomes a home when it is built around the people who live in it.",
};

/** The last word before the footer: a dome rises over a picture, the final words in the script hand. */
export const CLOSING = {
  lines: ["The space", "to"],
  script: "live in",
  image: "/house/biz-lounge.webp",
  alt: "The lounge of an Ekam house: a wood stove, two sofas on a rug, a wall of glass onto the garden.",
};
