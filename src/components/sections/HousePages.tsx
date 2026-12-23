import Image from "next/image";
import WalkButton from "@/components/WalkButton";
import styles from "./HousePages.module.css";

/*
  Two pages that pass over the walk in section 1. The stage (three/houseStage.ts)
  stops the camera while each one passes, and writes how far it has got as
  --lounge and --kitchen (0 = waiting below, 1 = gone) on the section.

  At the lounge: a light page rises from the bottom, passes up at the pace of the
  scroll (facts on the left, a tall picture, a few lines and a button on the right,
  then the room's name in big letters) and leaves at the top. The walk goes on.

  At the kitchen: a cream page rises, then slides sideways through three screens
  (what Ekam means; the kitchen in big stacked words beside a tall picture; a
  headline over the walk drawn as one line with its stops) and leaves.

  Everything said here describes the house we modelled. The wording is a draft
  until Ekam approves it.
*/

const Arrow = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" style={back ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

/* the walk's stops along the line on the kitchen page's last screen; x and y are points on the line */
const ROUTE = [
  { label: "Outside", note: "Dusk, lights on", x: 70, y: 112 },
  { label: "The glass doors", note: "Step in", x: 250, y: 72 },
  { label: "The lounge", note: "By the fire", x: 430, y: 96 },
  { label: "The kitchen", note: "You are here", x: 620, y: 60, here: true },
  { label: "The suite", note: "Out to the hills", x: 830, y: 88 },
];

export default function HousePages() {
  return (
    <>
      <div className={styles.rise} data-page="lounge" aria-label="About the lounge" role="region" inert>
        <div className={styles.rail} aria-hidden="true">
          <i />
          <b>01</b>
          <small>Scroll</small>
          <svg viewBox="0 0 10 24">
            <path d="M5 0v22M1 18l4 4 4-4" fill="none" stroke="currentColor" />
          </svg>
        </div>

        <div className={styles.riseBody}>
          <dl className={styles.facts}>
            <div>
              <dt>Walls of glass</dt>
              <dd>2</dd>
            </div>
            <div>
              <dt>Warmth</dt>
              <dd>Wood stove</dd>
            </div>
          </dl>

          <figure className={styles.risePic}>
            <Image src="/rooms/lounge.webp" alt="The lounge at dusk: two pale sofas round a low table, glass on two sides" fill sizes="(max-width: 760px) 70vw, 28vw" />
          </figure>

          <div className={styles.riseSay}>
            <p>The lounge opens to the garden on two sides, so the evening comes inside. A wood stove in the corner keeps it warm once it gets dark.</p>
            <WalkButton to="kitchen" className={styles.outline}>
              Walk on to the kitchen
            </WalkButton>
          </div>

          <h2 className={styles.riseName}>The lounge</h2>

          <nav className={styles.pager} aria-label="Rooms">
            <WalkButton to="home" className={styles.pagerGo} label="Back outside">
              <Arrow back />
            </WalkButton>
            <span>1</span>
            <i aria-hidden="true" />
            <span>3</span>
            <WalkButton to="kitchen" className={styles.pagerGo} label="On to the kitchen">
              <Arrow />
            </WalkButton>
          </nav>

          <p className={styles.riseEnd}>
            <i aria-hidden="true" />
            One house, three rooms.
            <br />
            The walk goes on.
          </p>
        </div>
      </div>

      <div className={styles.slide} data-page="kitchen" aria-label="About the kitchen" role="region" inert>
        <div className={styles.track}>
          <div className={styles.idea}>
            <p className={styles.small}>The idea</p>
            <h2>Ekam means one: one house where the light, the timber, the glass and the view are worked out together</h2>
            <p className={styles.ideaSay}>So nothing in it feels added on. Walk in at dusk and it should simply feel like yours.</p>
            <span className={styles.mark} aria-hidden="true" />
          </div>

          <div className={styles.kitchen}>
            <p className={styles.stack} aria-hidden="true">
              <span>The</span>
              <span>long</span>
              <span>table</span>
            </p>
            <p className={styles.spaced}>Kitchen</p>
            <figure className={styles.kitchenPic}>
              <Image src="/rooms/kitchen-table.webp" alt="The kitchen at dusk: a long table for six under one lamp, the worktop behind it" fill sizes="(max-width: 760px) 60vw, 30vw" />
            </figure>
            <div className={styles.kitchenSay}>
              <h3>A window along the worktop</h3>
              <p>Cook with the garden in front of you, then carry it all to the long table for six, under one lamp.</p>
            </div>
          </div>

          <div className={styles.yours}>
            <h2 className={styles.yoursHead}>
              <span>A home that feels</span>
              <em>yours</em>
              <span>from the door</span>
            </h2>
            <div className={styles.route}>
              <svg viewBox="0 0 900 170" aria-hidden="true">
                <path d="M10 130 C 60 120, 70 108, 70 112 S 180 60, 250 72 S 360 112, 430 96 S 540 40, 620 60 S 760 104, 830 88 S 880 70, 895 76" pathLength={1} />
              </svg>
              <ol>
                {ROUTE.map((r) => (
                  <li key={r.label} data-here={r.here ? "" : undefined} style={{ left: `${(r.x / 900) * 100}%`, top: `${(r.y / 170) * 100}%` }}>
                    <b>{r.label}</b>
                    <small>{r.note}</small>
                  </li>
                ))}
              </ol>
            </div>
            <WalkButton to="suite" className={styles.outline}>
              Walk on to the suite
            </WalkButton>
          </div>
        </div>
      </div>
    </>
  );
}
