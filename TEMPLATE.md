# Real-estate site template

This site is built so the same page can be made for another home or project.
All the words, pictures and the order of the page live in one file,
`src/content/site.ts`. The section components read from it, and stay as they are.

## The flow

A visitor should feel they are visiting one home, not reading a brochure.
The page follows a visit, one chapter at a time:

| # | Chapter | Section (`kind`) | What it does | Modelled on |
|---|---------|------------------|--------------|-------------|
| 01 | Arrive | `walkthrough` | The home in 3D. Scrolling walks you in. | — |
| 02 | About | `about` | A few large lines about who builds it. A picture grows under them to fill the screen. | Realevate, About |
| 03 | Inside | `rooms` | The home room by room, on two rolling boxes. | — |
| 04 | Outside | `flyover` | A flight over the roof and round the home. It ends at dusk. | — |
| 05 | Why us | `reasons` | A dome rises over the view the flight ended on, with the title along its curve and three reasons below. | Era Residence |
| 06 | Details | `highlights` | Numbered entries (01–04) stepping down the page from side to side. | Realevate, highlights |
| 07 | Belief | `quote` | One line the developer stands by, then the name running across the screen. | Realevate |
| 08 | Home | `closing` | "The space to *live in*" in a dome that rises over the lounge. | Era Residence |
| 09 | Visit | footer | "Book a visit". It always ends the page. | — |

**Rules that keep it flowing**

- **Dark, then light, then dark.** The 3D chapters are dark, the chapters about the developer are on warm paper, and the footer is dark again.
- **Rounded joins.** The dome is the one shape that recurs: About rises over the walk-through, the reasons dome rises over the flight, the closing dome rises over the lounge, and the footer rises over the closing.
- **Picture continuity.** Where a chapter starts on a picture, use the view the previous chapter ended on (Reasons uses the dusk front the flight ends on).
- **One idea per screen.** Each chapter says one thing. Add a chapter rather than crowding one.
- **The chapter marker** on the right edge (`components/FlowMarker.tsx`) shows the number and name of the chapter on screen, and how far down the page you are. It takes them from `FLOW`, so it follows any change you make there.

## Making it for another project

1. **Words and pictures.** Edit `src/content/site.ts`: `BRAND`, `ABOUT`, `REASONS`, `HIGHLIGHTS`, `QUOTE`, `CLOSING`. Put the pictures in `public/` (about 2000×1250, `.webp`) and point to them there.
2. **Order.** Reorder, remove or repeat entries in `FLOW`. Each entry is `{ kind, id, chapter }`. `id` is the link target (`#about`), and `chapter` is the word the marker shows.
3. **The 3D chapters** (`walkthrough`, `rooms`, `flyover`) are built around this home's model (`public/house/house.glb`) and keep their own ids: `top`, `rooms`, `outside`. A project without a model can leave them out of `FLOW`. Then start the page with `about`, and give it a picture to open on.
4. **Colours and type** are set once in `src/app/globals.css` (`--logo-ink`, `--gold`, `--paper` in `Business.module.css`) and `src/app/layout.tsx` (the fonts).

## Facts

Every line in `site.ts` for Ekam is a draft written for the layout. Before launch, replace each one with words from the developer.

- Do not put prices, sizes, places, dates, approval numbers or contact details on the page unless they come from the developer.
- Never put a made-up review or testimonial on the page.

## Sections a project may add later

Most real-estate sites also have the sections below. Each would be a new `kind`, a component in `src/components/sections/`, and an entry in `FLOW` and in the `SECTIONS` table in `src/app/page.tsx`.

- **Location:** a line map with travel times (as Era Residence has).
- **Floor plans and sizes:** one tab per unit type.
- **Price and payment plan.**
- **Construction progress:** dated photos.
- **Enquiry form:** linked to a real inbox.

Each of these needs the developer's real data first.
