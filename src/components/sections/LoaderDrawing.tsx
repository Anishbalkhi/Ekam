import type { CSSProperties } from "react";
import styles from "./HeroHouse.module.css";
import drawing from "./loaderDrawing.json";

/*
  The loading screen's drawing: an elevation of the show home in clean pen lines, traced by hand
  over the 3D house (loaderDrawing.json, in the 1400 x 640 space of /photos/loader-house.webp).
  Each line has its own moment in the drawing (a to b, 0 to 1), so the house is drawn stroke by
  stroke as the page loads: ground line, outline, glazing, the roof railings (r), the trees either side
  and the ground under them (t), the fine work, the wall boards (c) and the hatching (z) and the grass in the planters (p), soft, and
  last the dimension lines (x), as on an architect's sheet. Then the house fills with its
  colour room by room, as if the lights were being switched on (the "ekam-lights" mask), and the
  sheet's two labels show under the ground line. When the drawing is done (html[data-stage="ready"])
  a slanted band of light passes over it once: a brighter copy of the lines, seen only through that
  band (the "ekam-sheen" mask). The few marks drawn on the glass (g) fade out as the colour comes in.
*/
type Line = { k: string; a: number; b: number; d: string; g?: number; t?: number; x?: number; c?: number; z?: number; r?: number; p?: number };

const WEIGHT: Record<string, string> = { h: styles.penHeavy, m: styles.penMid, l: styles.penFine };

function cls(l: Line) {
  return [
    WEIGHT[l.k],
    l.g && styles.penGlint,
    l.t && styles.penTree,
    l.x && styles.penDim,
    l.c && styles.penClad,
    l.z && styles.penHatch,
    l.r && styles.penRail,
    l.p && styles.penPlant,
  ]
    .filter(Boolean)
    .join(" ");
}

/* the rooms, in the order their lights come on: first the whole house, dim, then each room in turn */
const ROOMS: [number, number, number, number, number][] = [
  [0, 100, 1400, 540, 0.8],
  [103, 305, 300, 207, 0.84],
  [400, 305, 300, 207, 0.87],
  [700, 305, 272, 207, 0.9],
  [730, 119, 575, 181, 0.93],
  [972, 300, 333, 256, 0.96],
];

const lines = drawing.lines as Line[];

export default function LoaderDrawing() {
  return (
    <svg className={styles.drawingSvg} viewBox="0 0 1400 640" aria-hidden="true">
      <defs>
        <clipPath id="ekam-loader-house">
          <path d={drawing.fill.join("")} />
        </clipPath>
        <mask id="ekam-lights" maskUnits="userSpaceOnUse" x="0" y="0" width="1400" height="640">
          {ROOMS.map(([x, y, w, h, on], i) => (
            <rect
              key={i}
              className={i ? styles.room : styles.roomDim}
              x={x}
              y={y}
              width={w}
              height={h}
              style={{ "--on": on } as CSSProperties}
            />
          ))}
        </mask>
        <linearGradient id="ekam-sheen-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="ekam-sheen" maskUnits="userSpaceOnUse" x="-200" y="-100" width="1800" height="840">
          <g transform="skewX(-18)">
            <rect className={styles.sheenBand} x="-560" y="-100" width="440" height="840" fill="url(#ekam-sheen-fade)" />
          </g>
        </mask>
      </defs>
      <g mask="url(#ekam-lights)">
        <image
          className={styles.drawColour}
          href="/photos/loader-house.webp"
          width="1400"
          height="640"
          clipPath="url(#ekam-loader-house)"
        />
      </g>
      <g className={styles.drawLines}>
        {lines.map((l, i) => (
          <path key={i} d={l.d} pathLength={1} className={cls(l)} style={{ "--a": l.a, "--b": l.b } as CSSProperties} />
        ))}
      </g>
      <g className={styles.sheetLabels}>
        <text x="18" y="684">
          Front elevation
        </text>
        <text x="1370" y="684" textAnchor="end">
          The Ekam show home
        </text>
      </g>
      <g className={styles.drawShine} mask="url(#ekam-sheen)">
        <rect className={styles.shineGlow} width="1400" height="640" clipPath="url(#ekam-loader-house)" />
        {lines.map((l, i) => (l.g || l.x || l.t || l.z || l.p ? null : <path key={i} d={l.d} className={cls(l)} />))}
      </g>
    </svg>
  );
}
