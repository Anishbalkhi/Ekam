import Image from "next/image";
import WalkButton from "@/components/WalkButton";
import HouseCanvas from "@/components/three/HouseCanvas";
import type { Stop } from "@/lib/walk";
import styles from "./HeroHouse.module.css";

/*
  Section 1: the house walk-through.

  One full-screen picture: a dark timber house with its lights on, the word
  EKAM standing huge in the land behind it (the word is part of the 3D picture,
  so the house really is in front of it) and "signature" written beside it in
  script. Top left is the tour control (outside and the three rooms), top
  middle the logo, top right "Book a visit". Bottom left is the heading and how
  to start.

  The section is several screens tall and the picture stays pinned. Scrolling
  walks the camera up to the house, in through the glass and on through three
  rooms (see three/houseStage.ts). At each room its name comes up in big words
  with a line about it. Between rooms a short line
  says where the walk is heading.

  The house is a stand-in drawn in code, and the words about its rooms describe
  that stand-in: they are placeholder copy until the real home and brand copy
  are ready.
*/

const STOPS_MENU: { stop: Stop; label: string }[] = [
  { stop: "home", label: "Outside" },
  { stop: "lounge", label: "Lounge" },
  { stop: "kitchen", label: "Kitchen" },
  { stop: "suite", label: "Suite" },
];

/* shown between rooms: where the walk is heading */
const WAYS: { to: Stop; label: string }[] = [
  { to: "home", label: "On the way back outside" },
  { to: "lounge", label: "On the way to the lounge" },
  { to: "kitchen", label: "On the way to the kitchen" },
  { to: "suite", label: "On the way to the suite" },
];

const ROOMS: {
  id: Stop;
  title: string;
  count: string;
  text: string;
  /* the headline: two big words, the second on the next line, set in a step */
  head: [string, string];
}[] = [
  {
    id: "lounge",
    title: "The lounge",
    count: "Room 1 of 3",
    text: "Two pale sofas round a low table, a reading chair, and the stove in the corner for when it gets dark.",
    head: ["Glass", "Fire"],
  },
  {
    id: "kitchen",
    title: "The kitchen",
    count: "Room 2 of 3",
    text: "Cook facing the garden, through a window that runs the length of the worktop.",
    head: ["Long", "Lamp"],
  },
  {
    id: "suite",
    title: "The suite",
    count: "Room 3 of 3",
    text: "Oak boards underfoot, the bed set low, and a freestanding bath through the doorway.",
    head: ["Wake", "Hills"],
  },
];

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function HeroHouse() {
  return (
    <section className={styles.hero} id="top" aria-label="House walk-through" data-room="home" data-at="home" data-to="lounge">
      <div className={styles.pin}>
        <div className={styles.scene}>
          <HouseCanvas />
        </div>

        {/* a still of the first view: shown when the 3D picture cannot start, or while a slow line is still fetching it */}
        <div className={styles.fallback} aria-hidden="true" />

        {/* darkens the picture behind the top bar and behind the heading, so the words stay readable */}
        <div className={styles.shade} data-follow aria-hidden="true">
          <i />
        </div>

        {/* the whole logo, shown while the page loads */}
        <div className={styles.seal} aria-hidden="true">
          <div className={styles.mark}>
            {/* the logo with its dark ground taken out (made from ekam-logo.jpg): only the gold shows, so no square can show over the house as this leaves */}
            <Image src="/brand/ekam-logo-clear.webp" alt="" width={840} height={840} sizes="(max-width: 700px) 62vw, 420px" preload />
            <i className={styles.glint} />
          </div>
          <p className={styles.wait}>
            <span>Preparing the walk-through</span>
            <i />
          </p>
        </div>

        <header className={styles.bar}>
          <nav className={styles.pills} aria-label="House tour">
            {STOPS_MENU.map((p) => (
              <WalkButton key={p.stop} to={p.stop} className={styles.pill}>
                {p.label}
              </WalkButton>
            ))}
          </nav>

          <WalkButton to="home" href="#top" className={styles.logo} label="Ekam Signature Developments LLP, back to the start">
            <span className={styles.emblem} />
            <span className={styles.name}>
              <b>EKAM</b>
              <i>
                Signature <span>Developments LLP</span>
              </i>
            </span>
          </WalkButton>

          <a className={styles.visit} href="#contact">
            Book a visit
            <Arrow />
          </a>
        </header>

        {/* the big word EKAM is in the 3D picture; the heading names the company for readers who cannot see it */}
        <div className={styles.lead}>
          <h1>
            <span className={styles.reader}>Ekam Signature Developments: </span>
            Walk through the house
          </h1>
          <p className={styles.how}>
            <i aria-hidden="true" />
            Scroll to step inside, or pick a room. Drag to look around.
          </p>
          <p className={styles.cannot}>The 3D walk-through cannot run in this browser.</p>
        </div>
        <p className={styles.script} data-follow aria-hidden="true">
          <span>signature</span>
        </p>

        {WAYS.map((w) => (
          <p key={w.to} className={styles.way} data-to={w.to}>
            {w.label}
          </p>
        ))}

        {ROOMS.map((room) => (
          <article key={room.id} className={styles.card} data-for={room.id}>
            {/* the room's name for screen readers, then the headline; under it, what is in the room */}
            <div className={styles.title}>
              <h2 className={styles.reader}>
                {room.count}: {room.title}
              </h2>
              <p className={styles.head} aria-hidden="true">
                <span>
                  <b>{room.head[0]}</b>
                </span>
                <span>
                  <b>{room.head[1]}</b>
                </span>
              </p>
            </div>
            <div className={styles.more}>
              <p className={styles.text}>{room.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
