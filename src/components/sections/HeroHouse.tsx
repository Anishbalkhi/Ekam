import Image from "next/image";
import CardFold from "@/components/CardFold";
import WalkButton from "@/components/WalkButton";
import HouseCanvas from "@/components/three/HouseCanvas";
import { RUN_SCREENS, type Stop } from "@/lib/walk";
import HousePages from "./HousePages";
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
  rooms (see three/houseStage.ts). At each room a card comes up with a line
  about it, a button to walk on and one to go back. Between rooms a short line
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
  /* the headline: a big word, small words beside it, then small words and a big word on the next line */
  head: [string, string, string, string];
  /* the main button walks on; after the last room it goes to the contact block instead */
  next: { to: Stop; label: string } | null;
  back: { to: Stop; label: string };
}[] = [
  {
    id: "lounge",
    title: "The lounge",
    count: "Room 1 of 3",
    text: "Glass on two sides, a wood stove in the corner and sofas around a low table.",
    head: ["Glass", "on two sides,", "and a", "Fire"],
    next: { to: "kitchen", label: "Walk to the kitchen" },
    back: { to: "home", label: "Back outside" },
  },
  {
    id: "kitchen",
    title: "The kitchen",
    count: "Room 2 of 3",
    text: "A long table for six under one lamp, and a window that runs along the worktop.",
    head: ["Long", "table for six,", "under one", "Lamp"],
    next: { to: "suite", label: "Walk to the suite" },
    back: { to: "lounge", label: "Back to the lounge" },
  },
  {
    id: "suite",
    title: "The suite",
    count: "Room 3 of 3",
    text: "A low bed beside a wide window that looks out to the hills.",
    head: ["Wake", "by a wide window,", "out to the", "Hills"],
    next: null,
    back: { to: "kitchen", label: "Back to the kitchen" },
  },
];

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const Back = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export default function HeroHouse() {
  return (
    <section
      className={styles.hero}
      id="top"
      aria-label="House walk-through"
      data-room="home"
      data-at="home"
      data-to="lounge"
      style={{ "--screens": RUN_SCREENS + 1 } as React.CSSProperties}
    >
      <div className={styles.pin}>
        <div className={styles.scene}>
          <HouseCanvas />
        </div>

        {/* a still of the first view: shown when the 3D picture cannot start, or while a slow line is still fetching it */}
        <div className={styles.fallback} aria-hidden="true" />

        {/* darkens the picture behind the top bar and behind the heading, so the words stay readable */}
        <div className={styles.shade} aria-hidden="true">
          <i />
        </div>

        {/* a fine grid over the picture in the rooms, with a small star where two lines cross */}
        <div className={styles.grid} aria-hidden="true">
          <i />
          <i />
          <i />
          <b />
          <b />
        </div>

        {/* the whole logo, shown while the page loads */}
        <div className={styles.seal} aria-hidden="true">
          <Image src="/brand/ekam-logo.jpg" alt="" width={1200} height={1200} sizes="(max-width: 700px) 62vw, 420px" preload />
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
        <p className={styles.script} aria-hidden="true">
          <span>signature</span>
        </p>

        {WAYS.map((w) => (
          <p key={w.to} className={styles.way} data-to={w.to}>
            {w.label}
          </p>
        ))}

        {ROOMS.map((room, i) => (
          <article key={room.id} className={styles.card} data-for={room.id}>
            {/* which room of the three and its name, then the headline; under it, what is in the room and where to go next */}
            <div className={styles.title}>
              <header className={styles.count}>
                <span className={styles.reader}>{room.count}: </span>
                <b aria-hidden="true">{String(i + 1).padStart(2, "0")}</b>
                <i aria-hidden="true">/ {String(ROOMS.length).padStart(2, "0")}</i>
                <h2>{room.title}</h2>
                <CardFold className={styles.fold} />
              </header>
              <p className={styles.head} aria-hidden="true">
                <span>
                  <em />
                  <b>{room.head[0]}</b>
                  <small>{room.head[1]}</small>
                </span>
                <span>
                  <small>{room.head[2]}</small>
                  <b>
                    {room.head[3]}
                    <u>.</u>
                  </b>
                </span>
              </p>
            </div>
            <div className={styles.more}>
              <p className={styles.text}>{room.text}</p>
              <div className={styles.walks}>
                {room.next ? (
                  <WalkButton to={room.next.to} className={styles.go}>
                    {room.next.label}
                    <Arrow />
                  </WalkButton>
                ) : (
                  <a className={styles.go} href="#contact">
                    Book a visit
                    <Arrow />
                  </a>
                )}
                <WalkButton to={room.back.to} className={styles.back}>
                  <Back />
                  {room.back.label}
                </WalkButton>
              </div>
            </div>
          </article>
        ))}

        {/* a page rises over the walk at the lounge, another at the kitchen */}
        <HousePages />
      </div>
    </section>
  );
}
