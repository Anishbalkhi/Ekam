# Placeholder checklist

Every word, picture and detail on the site that is not yet Ekam's own. Tick an item when the real one is in.
Written 28 Dec 2026, from the code on branch `feature/production`.

Who supplies: **Client** = Ekam sends it. **Us** = we write or make it. **Both** = we draft, Ekam approves.

## 1. Opening (loader)

| Done | Item | Where | Replace with | Who | By |
|---|---|---|---|---|---|
| [~] | Music track: stand-in "Luxury Majestic" (Pixabay) in place, see MUSIC.md; client to approve | `public/audio/opening.mp3` | Licensed track, 20–40 s, under 1 MB | Client picks / Us source | Day 2 |
| [ ] | House drawing and coloured photo are our sample show home | `public/photos/loader-house.webp`, `sections/loaderDrawing.json` | Keep, or redraw from a real Ekam project render | Both | Day 6 |
| [ ] | Label "The Ekam show home" | `sections/LoaderDrawing.tsx` | Keep, or the project's name if redrawn | Both | Day 6 |
| [ ] | Tagline "Building Landmarks. Creating Legacies." | `sections/HeroHouse.tsx` | The wording Ekam picks (see positioning note) | Client | Day 1 |
| [ ] | Logo is a JPG from the chat | `public/brand/*` | High-quality PNG (no background) or SVG | Client | Day 1 |

## 2. Hero: 3D show home walk-through

| Done | Item | Where | Replace with | Who | By |
|---|---|---|---|---|---|
| [ ] | The 3D house is invented, not a real Ekam project | `public/house/house.glb`, `model/` | Keep as the brand showpiece (plan), or rebuild from a real project | Both | Decide Day 3 |
| [ ] | Room stops: Home / Lounge / Kitchen / Suite | `sections/HeroHouse.tsx`, `SiteFoot.tsx` (lines 33–35) | Keep, or rename | Both | Day 6 |
| [ ] | Room texts ("Living spaces that bring the family together…", "Kitchens that face the garden…", "Private suites in natural materials…") | `sections/HeroHouse.tsx` lines 54–68 | Lines that fit Ekam's positioning | Both | Day 6 |

## 3. Home page sections

| Done | Item | Where | Replace with | Who | By |
|---|---|---|---|---|---|
| [ ] | About text is our draft ("…honest construction and a clear process from booking to possession") | `content/site.ts` → `ABOUT.text` | Short version of Ekam's own About Us | Both | Day 3 |
| [ ] | About photo (stock) | `/photos/home-about.webp` | Ekam project photo | Client | Day 6 |
| [ ] | "Our homes" four cards: Master-planned, Designed for daylight, Made for every day, Quiet where it matters | `sections/Rooms.tsx` lines 36–68 | Rework or remove (they describe the sample villa) | Both | Day 3 |
| [ ] | Flyover's seven captions (Roof Line, Roof Terrace, Glass Front…) | `sections/Flyover.tsx` lines 27–33 | New words for the brand showpiece | Both | Day 6 |
| [ ] | "Three reasons to choose Ekam" (Design-led, Quality construction, Transparent process) | `content/site.ts` → `REASONS` | Ekam's four values: Quality, Innovation, Trust, Commitment | Us (from deck) | Day 3 |
| [ ] | Reasons photo (stock) | `/photos/home-reasons.webp` | Ekam project photo | Client | Day 6 |
| [ ] | "Amenities" section with 4 stock photos (Light-filled residences, Landscaped open spaces, Modern kitchens, Welcoming after dark) | `content/site.ts` → `HIGHLIGHTS`, `sections/Highlights.tsx` | **Remove** (sample villa, not Ekam's projects) | Us | Day 3 |
| [ ] | Quote "We don't just build houses. We build homes people are proud to come back to." | `content/site.ts` → `QUOTE` | A line from Ekam's Commitment, e.g. "We don't just develop spaces. We create the foundations for tomorrow's landmarks." | Both | Day 3 |
| [ ] | Photo strip, 8 stock photos (Entrances, Living rooms, Bathrooms…) | `content/site.ts` → `STRIP` | Ekam project photos, or remove | Client | Day 6 |
| [ ] | Closing "The space to live in" + stock photo | `content/site.ts` → `CLOSING`, `sections/Space.tsx` | **Remove** (plan) | Us | Day 3 |
| [x] | Projects section and pages: four projects from the deck (Koynavale and Bhoomi Anant removed 29 Dec) (built 28 Dec 2026) | new | Plain steel-blue panels stand in for photos | Us | Day 4 |
| [ ] | Project photos (full size) for the four projects | /projects, home Projects | Stand-in Pexels photos (public/projects/*.webp, marked in site.ts) until they arrive: replace before going final | Ekam | Day 4 |
| [ ] | RERA numbers (where registered) | /projects/... | Hidden until given | Ekam | Day 4 |
| [ ] | Missing: Footprint (Panvel, Navi Mumbai periphery, Ahilyanagar) | new | From the deck | Us | Day 3 |
| [ ] | Missing: Leadership in short | new | Two founders + photos | Client (photos) | Day 3 |
| [x] | Enquiry form, call and WhatsApp buttons (built 29 Dec: section #contact, /api/enquiry, WhatsApp button) | `sections/Contact.tsx`, `WhatsApp.tsx` | Their numbers | Both | Day 5 |
| [ ] | Email service for the form (form answers "not connected" until set) | Vercel settings RESEND_API_KEY, ENQUIRY_TO, ENQUIRY_FROM | Choose a service, verify a sending domain | Both | Day 5 |

## 4. Footer and contact

| Done | Item | Where | Replace with | Who | By |
|---|---|---|---|---|---|
| [ ] | Phone (empty) | `content/site.ts` → `CONTACT.phone` | Ekam's number | Client | Day 5 |
| [ ] | Email (empty) | `CONTACT.email` | Ekam's email | Client | Day 5 |
| [ ] | Office address (empty) | `CONTACT.address` | Ekam's address | Client | Day 5 |
| [ ] | WhatsApp number (missing; the button leads to the form until then) | `CONTACT.whatsapp` | Ekam's WhatsApp | Client | Day 5 |
| [ ] | Social links (missing) | new | Instagram / LinkedIn if any | Client | Day 5 |
| [ ] | Footer night photo is our render | `/photos/home-night*.webp`, `/house/foot-night*.webp` | Keep, or a real project photo | Both | Day 6 |
| [ ] | Menu names follow the old flow (Show home, About, Our homes, Architecture, Why Ekam, Amenities) | `content/site.ts` → `FLOW` | New page list | Us | Day 3 |
| [ ] | GST / registered address (if wanted) | footer | From client | Client | Day 8 |

## 5. Page titles and sharing

| Done | Item | Where | Replace with | Who | By |
|---|---|---|---|---|---|
| [ ] | Description says "building thoughtfully planned residential projects" (they also do commercial, industrial, plotted) | `src/app/layout.tsx` lines 27, 32 | From the positioning note | Us | Day 8 |
| [ ] | Sharing image | `src/app/opengraph-image.jpg` | New image with the gold opening look | Us | Day 8 |

## 6. Pages not built yet

About · Projects · Project page ×3 (Vihighar, Bougainville, SH Interiors) · Contact · Privacy and Disclaimer (with RERA line). See `PAGES.md`.

## 7. Facts we must not invent

Nothing goes on the site unless it comes from Ekam: prices, sizes beyond the deck, RERA numbers, possession dates, amenities, testimonials, awards, numbers of homes delivered.

## Unused files (kept, not shown)

`sections/Hero.tsx` (arch gate: never use), `sections/HeroRing.tsx`, `SideNav.tsx`, `public/photos/estate-*` (older stock). Can be deleted before launch.
