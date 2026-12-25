import type { CSSProperties } from "react";
import styles from "./HeroHouse.module.css";
import drawing from "./loaderDrawing.json";

/*
  The loading screen's drawing: an elevation of the show home in clean pen lines, traced by hand
  over the 3D house (loaderDrawing.json, in the 1400 x 640 space of /photos/loader-house.webp).
  Each line has its own moment in the drawing (a to b, 0 to 1), so the house is drawn stroke by
  stroke as the page loads: ground line, outline, glazing, railings, then the fine work. The colour
  shows only inside the house's outline.
*/
const WEIGHT: Record<string, string> = { h: styles.penHeavy, m: styles.penMid, l: styles.penFine };

export default function LoaderDrawing() {
  return (
    <svg className={styles.drawingSvg} viewBox="0 0 1400 640" aria-hidden="true">
      <defs>
        <clipPath id="ekam-loader-house">
          <path d={drawing.fill.join("")} />
        </clipPath>
      </defs>
      <image
        className={styles.drawColour}
        href="/photos/loader-house.webp"
        width="1400"
        height="640"
        clipPath="url(#ekam-loader-house)"
      />
      <g className={styles.drawLines}>
        {drawing.lines.map((l, i) => (
          <path
            key={i}
            d={l.d}
            pathLength={1}
            className={WEIGHT[l.k]}
            style={{ "--a": l.a, "--b": l.b } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}
