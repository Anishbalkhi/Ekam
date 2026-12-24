import Glitter from "@/components/Glitter";
import WalkButton from "@/components/WalkButton";
import { FLOW } from "@/content/site";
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

/* the company's menu, from the page's flow: About, Our homes, Why Ekam, Amenities */
const MENU = FLOW.filter((c) => c.menu && c.kind !== "walkthrough" && c.kind !== "flyover");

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
    text: "Living spaces that bring the family together: open to the light by day, warm and close by night.",
    head: ["Glass", "Fire"],
  },
  {
    id: "kitchen",
    title: "The kitchen",
    count: "Room 2 of 3",
    text: "Kitchens that face the garden and the people in it, so cooking is never done alone.",
    head: ["Long", "Lamp"],
  },
  {
    id: "suite",
    title: "The suite",
    count: "Room 3 of 3",
    text: "Private suites in natural materials and soft light, made for slow mornings.",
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

        {/*
          The loading screen: the Ekam lockup, emblem, name and "Signature
          Developments LLP", set exactly as the logo in the top bar, alone on a
          plain deep black in one flat gold. The name is the progress: it fills
          with gold from left to right as the page loads (components/Intro.tsx
          sets --load, 0 to 1), and so does the hairline at the foot. Gold dust
          drifts over the screen.
        */}
        <div className={styles.seal} aria-hidden="true" data-load>
          <Glitter className={styles.glitter} />
          {/* a printed page's margins: a line of words at the top and at the foot, each on a hairline */}
          <div className={styles.sealRows}>
            <p>
              <span>The show home</span>
              <span>Loading the 3D tour</span>
            </p>
            <p>
              <span>Scroll to step inside, drag to look around</span>
            </p>
          </div>
          <div className={styles.lockup}>
            <i className={styles.sealEmblem} data-seal-mark />
            <p className={styles.sealName}>
              <span className={styles.nameDim}>Ekam</span>
              <span className={styles.nameLit}>Ekam</span>
            </p>
            <i className={styles.sealRule} />
            <p className={styles.sealSub}>Signature Developments LLP</p>
          </div>
        </div>

        <header className={styles.bar}>
          <nav className={styles.pills} aria-label="Ekam Signature Developments">
            {MENU.map((c) => (
              <a key={c.id} href={`#${c.id}`} className={styles.pill}>
                {c.menu}
              </a>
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
            Enquire now
            <Arrow />
          </a>
        </header>

        {/* the big word EKAM is in the 3D picture; the heading names the company for readers who cannot see it */}
        <div className={styles.lead}>
          <h1>
            <span className={styles.reader}>Ekam Signature Developments: </span>
            Signature homes, thoughtfully built
          </h1>
          <p className={styles.how}>
            <i aria-hidden="true" />
            Tour our show home: scroll to step inside, drag to look around.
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
