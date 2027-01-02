import { BRAND } from "@/content/site";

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
