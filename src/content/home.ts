import { BRAND, LEADERS, REASONS } from "@/content/site";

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
