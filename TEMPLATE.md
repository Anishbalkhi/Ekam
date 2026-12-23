# Real-estate site template

This site is built so the same page can be made for another home or project.
All the words, pictures and the order of the page live in one file,
`src/content/site.ts`. The section components read from it, and stay as they are.

## The flow

A visitor should feel they are meeting a real-estate company and its homes,
not taking a house tour. The page moves one chapter at a time:

| # | Chapter | Section (`kind`) | What it does | Modelled on |
|---|---------|------------------|--------------|-------------|
| 01 | Show home | `walkthrough` | The company's name and line over a 3D show home. Scrolling walks you in. | — |
| 02 | About | `about` | Who the developer is, in a few large lines. A project photo grows under them to fill the screen. | Realevate, About |
| 03 | Our homes | `rooms` | How every home is planned, room by room, on two rolling boxes. | — |
| 04 | Architecture | `flyover` | A flight round the show home, each view naming something the company designs for. | — |
| 05 | Why Ekam | `reasons` | A project photo held on screen; a straight title on its dark side, the three reasons lighting one by one in a glass panel. | Era Residence (adapted) |
| 06 | Amenities | `highlights` | Numbered amenities and features (01–04) stepping down the page from side to side. | Realevate, highlights |
| 07 | Promise | `quote` | One line the developer stands by, then the name running across the screen. | Realevate |
| 08 | Last word | `closing` | "The space to *live in*" in a dome that rises over a home's interior. | Era Residence |
| 09 | Enquire | footer | "Book a site visit". It always ends the page. | — |

**Rules that keep it flowing**

- **Dark, then light, then dark.** The 3D chapters are dark, the chapters about the developer are on warm paper, and the footer is dark again.
- **Rounded joins.** The dome is the one shape that recurs: About rises over the show home, the reasons dome rises over a project photo, the closing dome rises over an interior, and the footer rises over the closing.
- **Real photographs** for the chapters about the company (`public/photos`, free Unsplash stock as stand-ins until the developer's own project photos arrive). The 3D model belongs to the show-home chapters only.
- **One idea per screen.** Each chapter says one thing. Add a chapter rather than crowding one.

## Making it for another project

1. **Words and pictures.** Edit `src/content/site.ts`: `BRAND`, `ABOUT`, `REASONS`, `HIGHLIGHTS`, `QUOTE`, `CLOSING`. Put the pictures in `public/` (about 2000×1250, `.webp`) and point to them there.
2. **Order.** Reorder, remove or repeat entries in `FLOW`. Each entry is `{ kind, id, menu }`. `id` is the link target (`#about`), and `menu` is the chapter's name in the top bar and footer menus (leave it out to keep a chapter out of the menus).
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
