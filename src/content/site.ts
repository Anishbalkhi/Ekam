/*
  Everything a real-estate site of this kind says, in one place.

  This file is the template: to make the same site for another project, change
  the words and pictures here and the order of FLOW, and leave the section
  components alone. TEMPLATE.md at the project root explains each part.

  For Ekam: the company's own words (About Us, Vision, Commitment, the two
  leaders' profiles) are copied as Ekam gave them in the project group on
  26 Dec 2026; the values, footprint and asset classes are from their
  Corporate Builder Profile deck. Headings and short labels around them are
  ours, to be confirmed by Ekam. Never add facts Ekam has not given (prices,
  sizes, dates, RERA numbers, testimonials). The photographs in public/photos
  are free Unsplash stock, stand-ins until Ekam's own project photos arrive.
*/

/** The kinds of section the template has. The first three show the 3D house; the rest are plain pages any project can fill. */
export type SectionKind =
  | "landing"
  | "kinds"
  | "walkthrough"
  | "about"
  | "rooms"
  | "flyover"
  | "signature"
  | "reasons"
  | "highlights"
  | "footprint"
  | "projects"
  | "quote"
  | "leadership"
  | "closing"
  | "contact";

export type Chapter = {
  /** which section to show */
  kind: SectionKind;
  /** the section's id on the page, for links (#about) */
  id: string;
  /** the link's words in the header and footer menus; leave out to keep the chapter out of the menus */
  menu?: string;
};

/**
 * The flow: the order the visitor meets the sections in. The footer ("Book a site visit", id "contact") always ends the page.
 *   first view → what Ekam builds → who Ekam is → the developments → where Ekam builds → values → leadership → enquiry (30 Dec 2026)
 * Not in the flow, kept for later use: "walkthrough" and "rooms" (the 3D house), "signature" (the moving tagline), "quote",
 * "flyover", "highlights" (amenities of a sample villa) and "closing" ("The space to live in").
 */
export const FLOW: Chapter[] = [
  { kind: "landing", id: "top" }, // the photo, the tagline and the top bar (30 Dec 2026: replaces the 3D walk-through and room tour)
  { kind: "kinds", id: "build" }, // what Ekam builds, at a glance
  { kind: "about", id: "about", menu: "About" },
  { kind: "projects", id: "projects", menu: "Our developments" },
  { kind: "footprint", id: "footprint", menu: "Where we build" },
  { kind: "reasons", id: "values", menu: "Values" },
  { kind: "leadership", id: "leadership", menu: "Leadership" },
  { kind: "contact", id: "contact" }, // no menu name: the top bar's "Enquire" button already leads here
];

/**
 * The opening (components/Opening.tsx, 31 Dec 2026): the preloader, about 7 s. Full-screen photographs of new buildings
 * come one by one, in time with a short voiceover whose words show on screen. A browser plays sound only after the
 * visitor's tap or click, so it runs silent with a small "Tap for sound"; on a tap the voice joins at the point the
 * preloader has reached. The words are Ekam's own, from the deck.
 */
export const OPENING = {
  /* AI voiceover (Higgsfield, ElevenLabs voice "Celine", a warm female voice; picked 31 Dec 2026 as the closest to the calm female read of Rustomjee's brand film, not a copy of it), a stand-in until Ekam records its own.
     Every word is the client's own: the name, the last line of Ekam's Commitment and the deck's tagline (the user asked for the client's text only, 31 Dec 2026):
     "Ekam Signature Developments... We don't just develop spaces. We create the foundations for tomorrow's landmarks... Building landmarks. Creating legacies." (about 10.8 s)
     The lines come up as she says them. group 0 is the name, which stays; each later group takes the middle of the screen in turn.
     A word between underscores is set in rose gold. "sub" and "note" lines (also the client's) are shown, not spoken. */
  voice: "/audio/voice-ekam.mp3",
  length: 10.8,
  lines: [
    { text: "Ekam Signature Developments", at: 0.3, group: 0, kind: "name" },
    { text: "A Mehra & Rathod Venture", at: 1.0, group: 0, kind: "sub" },
    { text: "We don't just develop _spaces._", at: 2.3, group: 1, kind: "say" },
    { text: "We create the foundations", at: 4.35, group: 1, kind: "say" },
    { text: "for tomorrow's _landmarks._", at: 5.9, group: 1, kind: "say" },
    { text: "Vision · Development · Execution", at: 6.4, group: 1, kind: "note" },
    { text: "Building _landmarks._", at: 7.75, group: 2, kind: "say" },
    { text: "Creating _legacies._", at: 9.15, group: 2, kind: "say" },
  ],
  shots: [
    { src: "/opening/b1.webp", at: 0, x: 48, kind: "Residential" },
    { src: "/opening/b2.webp", at: 1.95, x: 50, kind: "Plotted" },
    { src: "/opening/b3.webp", at: 3.7, x: 50, kind: "Commercial" },
    { src: "/opening/b4.webp", at: 5.3, x: 50, kind: "Interiors" },
    { src: "/opening/b5.webp", at: 7.2, x: 52, kind: "Landmarks" },
  ],
};

export const BRAND = {
  /** the short name */
  short: "Ekam Signature",
  /** the full name, used as the quote's credit */
  full: "Ekam Signature Developments",
  /** the legal name */
  legal: "Ekam Signature Developments LLP",
  /** from the deck's cover */
  venture: "A Mehra & Rathod Venture",
  /** the main line, from the deck's cover (to be confirmed by Ekam: see docs/POSITIONING.md) */
  tagline: "Building Landmarks. Creating Legacies.",
  /** the small mark set beside the values' title */
  mark: "/brand/ekam-emblem-md.webp",
};

/**
 * The home page's About, after BCG Building Design: Ekam's three words held in the middle, then a photo slides in
 * across them and their own sentence lights up beside it, word by word, with small photos set inside it (after Made Good).
 * inline: a small photo set in the sentence straight after the word named.
 */
export const ABOUT = {
  tag: "About Ekam",
  lead: "Vision. Development. Execution.",
  inline: [
    { after: "residential", image: "/photos/pill-house.webp" },
    { after: "commercial", image: "/house/biz-front.webp" },
  ],
  text: "We are a real estate development and construction company focused on transforming land opportunities into thoughtfully planned residential and commercial developments.",
  more: { href: "/about", label: "Read our story" },
  image: "/photos/about-lawn.webp",
  alt: "A white modern house on a green lawn among trees, in soft morning light.",
};

/** The tagline from the deck's cover, after Realevate's Rare Gems: its words run past behind a photo, which then opens to fill the screen. */
export const SIGNATURE = {
  words: ["Building Landmarks", "Creating Legacies"],
  image: "/photos/sign-white-villa.webp", // a white modern villa on a lawn: calmer than the orange-wood one (Pexels 7501130, 29 Dec 2026)
  alt: "A white modern two-storey villa with large glass windows and a stepping-stone path up a green lawn.",
};

/** Ekam's own text, word for word, for the About page. */
export const STORY = {
  lead: "Vision. Development. Execution.",
  about: [
    "At Ekam Signature Developments, we believe that exceptional developments are built on a foundation of vision, strategic planning and execution excellence.",
    "We are a real estate development and construction company focused on transforming land opportunities into thoughtfully planned residential and commercial developments. Our approach encompasses the entire development journey, from land acquisition and project conceptualisation to design coordination, development management, construction and execution.",
    "With an emphasis on architectural distinction, efficient planning, construction quality and responsible development, we strive to create spaces that deliver lasting value and contribute meaningfully to the evolving urban landscape.",
    "Driven by a shared vision and a hands-on approach to development, our leadership brings together strategic thinking, project management and execution capabilities to turn development opportunities into enduring landmarks.",
  ],
  services: "Real Estate Development | Construction | Project Execution",
  vision:
    "To establish Ekam Signature Developments as a distinguished name in real estate development and construction, recognised for architectural distinction, strategic development, execution excellence and the creation of enduring landmarks.",
  commitment: [
    "We believe that every development is an opportunity to create something meaningful.",
    "From the first vision to the final structure, we are committed to thoughtful planning, responsible development and uncompromising dedication to quality.",
    "We don't just develop spaces. We create the foundations for tomorrow's landmarks.",
  ],
};

/** Ekam's four values, from the deck, after Realevate: each a photo, its name and its line, stepping from side to side down the page. The photos are stock until Ekam sends their own. */
export const REASONS = {
  tag: "Our values",
  title: "Building with purpose,",
  titleAccent: "developing with vision",
  /** best when it is the view the section before ends on, so the two meet without a cut */
  image: "/photos/home-reasons.webp",
  items: [
    { title: "Quality", text: "Uncompromising structural integrity.", image: "/photos/value-kitchen.webp" },
    { title: "Innovation", text: "Contemporary architectural design.", image: "/photos/value-villa.webp" },
    { title: "Trust", text: "Transparent development governance.", image: "/photos/value-living.webp" },
    { title: "Commitment", text: "Client-centric project delivery.", image: "/photos/value-bedroom.webp" },
  ],
};

/** Where Ekam builds and what, from the deck. */
export const FOOTPRINT = {
  tag: "Strategic footprint",
  title: "Where we build",
  places: ["Panvel", "Navi Mumbai periphery", "Pen", "Ahilyanagar"], // Pen added 29 Dec 2026 for Bougainville (the deck said Jite)
  kinds: ["Residential", "Commercial", "Industrial", "Plotted"],
  line: "Luxury residential, commercial, industrial and master-planned plotted developments.",
};

/**
 * Ekam's projects, word for word from the deck (Corporate Builder Profile, slides 3–6), in the deck's own order. Koynavale and Bhoomi Anant were taken off the site on 29 Dec 2026 (user's ask).
 * Nothing here that the deck does not state: no prices, sizes, dates or RERA numbers of our own.
 *   slug: the page's address, /projects/<slug>
 *   kind: the deck's group; place: as the deck gives it ("" when it gives none)
 *   line: the deck's one line for the project; quote: its longer line, where it has one
 *   facts: the figures the deck states; highlights: its other lines
 *   rera: the project's RERA number, when Ekam gives it (the page shows it only when set)
 *   illustration: the photos are pictures of an invented building, not of the real one; every picture is labelled so
 *   film: a short looping clip of the project, with the still it opens on
 *   photos: the project's own photos, when Ekam sends them. Until then each has one stand-in from Pexels (marked so),
 *     chosen to match the deck's words: swap them for Ekam's photos before the site goes out as final
 */
export type ProjectKind = "Residential" | "Plotted" | "Commercial & industrial";

export type Project = {
  slug: string;
  name: string;
  place: string;
  kind: ProjectKind;
  line: string;
  quote?: string;
  flagship?: boolean;
  facts: { label: string; value: string }[];
  highlights: string[];
  rera: string;
  illustration?: boolean;
  film?: { src: string; poster: string; label: string };
  photos: { src: string; alt: string }[];
};

export const PROJECTS: Project[] = [
  {
    slug: "vihighar",
    name: "Vihighar",
    place: "Panvel",
    kind: "Residential",
    line: "Capsule lifts and signature elevation.",
    facts: [
      { label: "Land", value: "1.5 Acres" },
      { label: "Floors", value: "G+14" },
    ],
    highlights: ["G+14 configuration", "Distinctive architectural elevation", "Innovative capsule lifts"],
    rera: "",
    /* photo-like illustrations of the site's own 3D tower (model/tower.py), made with Higgsfield on 31 Dec 2026; the
       design is invented, so each is labelled as an illustration. Swap them for Ekam's renders when they arrive. */
    illustration: true,
    film: {
      src: "/projects/vihighar-orbit.mp4",
      poster: "/projects/vihighar-orbit.webp",
      label: "Illustration of Vihighar: the camera moves slowly round the tower on a clear morning.",
    },
    photos: [
      { src: "/projects/vihighar-main.webp", alt: "Illustration of Vihighar: a white G+14 residential tower with glass balconies, a bronze fin wall and two glass capsule lifts, among palms on a clear morning." },
      { src: "/projects/vihighar-dusk.webp", alt: "Illustration of Vihighar at dusk, with lights on in many flats and the capsule lifts glowing." },
      { src: "/projects/vihighar-floors.webp", alt: "Illustration of Vihighar's upper floors close up: balconies with glass railings, bamboo blinds and plants." },
      { src: "/projects/vihighar-plot.webp", alt: "Illustration of Vihighar from the air: the tower in its walled plot with a tree-lined drive and parking, open land beyond." },
      { src: "/projects/vihighar-rear.webp", alt: "Illustration of Vihighar's back corner in soft morning shade, with the tall bronze fin wall." },
    ],
  },
  {
    slug: "bougainville",
    name: "Bougainville",
    place: "Pen, Maharashtra", // the deck says Jite; the user corrected it to Pen on 29 Dec 2026
    kind: "Plotted",
    flagship: true,
    line: "Planned plots of 1,200 to 2,000 sq. ft.",
    quote: "An expansive vision of planned community living.",
    facts: [
      { label: "Land", value: "14.5 Acres" },
      { label: "Residential plots", value: "360+" },
      { label: "Plot sizes", value: "1,200–2,000 sq. ft." },
    ],
    highlights: [
      "High-growth corridor with seamless regional transit access",
      "Road network: planned internal avenues and utilities",
      "Township design: organised, community-oriented development",
    ],
    rera: "",
    photos: [{ src: "/projects/bougainville-2.webp", alt: "A planned community from above: curving roads, homes, lakes and green open space." }], // stand-in from Pexels until Ekam sends its own
  },
  {
    slug: "gulmohar-society",
    name: "Gulmohar Society",
    place: "Savedi, Ahilyanagar",
    kind: "Residential",
    line: "A G+7 residential society in Savedi.",
    facts: [{ label: "Floors", value: "G+7" }],
    highlights: ["G+7 residential society", "In the established centre of Ahilyanagar"],
    rera: "",
    photos: [{ src: "/projects/gulmohar-society-2.webp", alt: "A residential society of mid-rise buildings round a garden with a gazebo." }], // stand-in from Pexels until Ekam sends its own
  },
  {
    slug: "sh-interiors",
    name: "SH Interiors",
    place: "Tilak Nagar Road, Ahilyanagar",
    kind: "Commercial & industrial",
    line: "Manufacturing and retail infrastructure.",
    quote: "Integrated industrial and commercial infrastructure.",
    facts: [
      { label: "Land", value: "2 Acres" },
      { label: "Facility", value: "Factory + showroom" },
    ],
    highlights: [
      "A modern commercial facility purpose-built for trade and production",
      "Manufacturing: dedicated interior production floors",
      "Showroom: premium architectural display suites",
      "Integration: direct factory-to-retail supply workflow",
    ],
    rera: "",
    photos: [{ src: "/projects/sh-interiors-2.webp", alt: "A wood-finish interior display: a fitted kitchen with tall cabinets and a marble wall." }], // stand-in from Pexels until Ekam sends its own
  },
];

/** The projects section on the home page and the top of /projects, in the deck's words (slide 3). */
export const PORTFOLIO = {
  tag: "Active portfolio",
  title: "Four projects.",
  titleAccent: "Residential, plotted, commercial and industrial.",
  line: "Diversified across Panvel, Navi Mumbai periphery, Pen and Ahilyanagar.",
  groups: ["Residential", "Plotted", "Commercial & industrial"] as ProjectKind[],
};

/** The two co-founders, in Ekam's own words. photo: their portrait, when Ekam sends it (until then their initials are shown). */
export const LEADERS = [
  {
    name: "Shashank Mehra",
    initials: "SM",
    role: "Co-Founder & Director",
    focus: "Strategy, Land Acquisition & Execution",
    photo: "",
    short:
      "Shashank brings extensive experience in the real estate industry, with a strong understanding of development strategy, land acquisition, project conceptualisation, business planning and execution management.",
    bio: [
      "Shashank brings extensive experience in the real estate industry, with a strong understanding of development strategy, land acquisition, project conceptualisation, business planning and execution management.",
      "His professional journey across multiple real estate organisations has provided him with comprehensive exposure to the real estate development ecosystem, spanning land evaluation, development feasibility, project structuring, strategic planning and execution.",
      "At Ekam Signature Developments, he spearheads strategic growth, land acquisition initiatives, project development and execution, while driving stakeholder relationships and development opportunities. His approach combines commercial understanding with a strong focus on project viability, structured planning and effective execution.",
      "With a vision to build a distinguished development enterprise, he is focused on creating projects that reflect architectural individuality, development efficiency and long-term value.",
    ],
  },
  {
    name: "Rutuja Ashok Rathod",
    initials: "RR",
    role: "Co-Founder & Director",
    focus: "Project Development, Design & Management",
    photo: "",
    short:
      "Rutuja plays a pivotal role in shaping the project development, design coordination and management framework of Ekam Signature Developments.",
    bio: [
      "Rutuja plays a pivotal role in shaping the project development, design coordination and management framework of Ekam Signature Developments.",
      "With a focus on project conceptualisation, development planning, design coordination and operational management, she contributes to translating development visions into structured and executable project plans.",
      "Her approach brings together design sensibilities, systematic planning and effective coordination of resources and stakeholders, ensuring that every stage of development progresses with clarity, consistency and purpose.",
      "At Ekam Signature Developments, she drives project development and management initiatives, with an emphasis on architectural identity, functional design, operational efficiency and development standards.",
      "As a co-founder, she is committed to building an organisation that values thoughtful design, quality, accountability and excellence in every aspect of development.",
    ],
  },
];

export const LEADERSHIP = {
  tag: "Our leadership",
  title: "The people behind Ekam",
  more: { href: "/about#leadership", label: "Read full profiles" },
};

/** One line the developer stands by: the last line of Ekam's Commitment. Its credit is BRAND.full. Never a made-up customer review. */
/** The last line of Ekam's Commitment, after Realevate: a small photo above a large centred quote. */
export const QUOTE = {
  image: "/photos/quote-room.webp",
  text: "We don't just develop spaces. We create the foundations for tomorrow's landmarks.",
};

/**
 * A strip of photographs under the quote, sliding sideways as the page scrolls. Six to eight reads best.
 * Empty for now: the stock photos showed a sample villa's rooms, not Ekam's projects. Fill it with Ekam's own photos.
 */
export const STRIP: { image: string; label: string; tall?: boolean }[] = [];

/** Not in the flow (a sample villa's amenities); kept for a project page that has real ones. */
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

/** Not in the flow; kept for later. The last word before the footer: a dome rises over a picture, the final words in the script hand. */
export const CLOSING = {
  lines: ["The space", "to"],
  script: "live in",
  image: "/photos/estate-space.webp",
  alt: "A warm, open living room with a grey sofa, leather stools and tall windows onto greenery.",
};

/*
  How to reach Ekam (Day 5, 29 Dec 2026): used by the enquiry section, the footer and the
  WhatsApp button. None of these are known yet: fill them in and each one shows as soon as it
  is there. Until then the enquiry section says the details are on their way, and the WhatsApp
  button takes the visitor to the enquiry form instead of WhatsApp.
*/
export const CONTACT = {
  phone: "", // e.g. "+91 00000 00000"
  whatsapp: "", // the WhatsApp number with country code, e.g. "+91 00000 00000"
  email: "", // e.g. "hello@example.com"
  address: "", // the office address, one line
};

/* the enquiry section's words; the line under the heading is a draft */
export const ENQUIRE = {
  tag: "Enquire",
  word: "Enquire",
  title: "Let's talk.",
  line: "Tell us what you are looking for and the Ekam team will get back to you.",
  tabs: [
    { key: "enquiry", label: "Project enquiry" },
    { key: "visit", label: "Site visit" },
  ],
  whatsappText: "Hello Ekam, I would like to know more about your projects.",
};
