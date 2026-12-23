/*
  The camera's flight in section 3, as plain numbers (no three.js), so it can
  also be checked on its own: scripts can test it against the trees.

  The camera always looks at the house. Each place is given as a view of it:
  where round the house it stands (0 = in front, 90 = the tall block's end,
  180 = behind, 330 = the front corner by the glass lounge), how much width it
  takes in (so a phone simply stands further back), how far it looks down,
  and where the house should sit in the picture.

  It starts straight above the roof, then turns a quarter round as it sinks,
  so the roof swings into a three-quarter view and settles on the terrace.
  From there it comes down to the front and goes round the outside, resting
  at every view, and comes to rest for good on the front corner, near enough
  that the house fills the picture, for the last stretch of the scroll.
*/

export type ViewId = "above" | "terrace" | "front" | "side" | "back" | "glass" | "dusk";

/** The views the camera rests at, as shares of the section's scroll. */
export const VIEWS: { id: ViewId; at: number }[] = [
  { id: "above", at: 0 },
  { id: "terrace", at: 0.25 },
  { id: "front", at: 0.42 },
  { id: "side", at: 0.575 },
  { id: "back", at: 0.73 },
  { id: "glass", at: 0.855 },
  { id: "dusk", at: 1 },
];

/** The camera moves during these stretches of the scroll and rests between them. */
export const LEGS = [
  { from: 0.04, to: 0.21 }, // turns and sinks from straight above to the terrace
  { from: 0.29, to: 0.39 }, // down to the front
  { from: 0.45, to: 0.545 }, // round to the tall block's end
  { from: 0.6, to: 0.7 }, // up over the trees and round to the back
  { from: 0.76, to: 0.83 }, // round to the glass end
  { from: 0.88, to: 0.95 }, // round to the front corner, where it stays
] as const;

/** The view whose words show at p: the nearest one, so there are always words on screen. */
export function viewAt(p: number): ViewId {
  if (p > 0.95) return "dusk";
  let best = VIEWS[0];
  for (const v of VIEWS) if (Math.abs(v.at - p) < Math.abs(best.at - p)) best = v;
  return best.id;
}

/** A camera place: round the house (degrees), distance out, height, lens (degrees, up and down), the height it looks at, and how far to the side of the house it looks (metres; negative puts the house right of the middle). */
export type Orbit = [angle: number, out: number, up: number, lens: number, aim: number, shift: number];

/** A view of the house: angle round it, width of land taken in across the picture (metres), how far it looks down (degrees). */
type Shot = { angle: number; width: number; down: number };

export const CENTRE = { x: -0.25, z: 0.65 }; // the middle of the house, on the ground

const rad = (d: number) => (d * Math.PI) / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
function smooth(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** The flight for a screen of this shape (width / height). */
export function flightFor(aspect: number): Orbit[][] {
  const tall = aspect < 0.9;
  const lens = tall ? 50 : 32;
  const tanH = Math.tan(rad(lens) / 2) * aspect;
  /* a narrow screen takes in less land round the house, so the house stays large */
  const narrow = tall ? 0.8 : 1;
  const aim = tall ? -5 : 3; // on a phone the house sits higher, clear of the words at the bottom
  const shift = tall ? 0 : -2.6; // on a wide screen it sits right of the middle, clear of the words at the bottom left
  const at = (s: Shot, look = aim, side = shift): Orbit => {
    const d = (s.width * narrow) / (2 * tanH);
    return [s.angle, d * Math.cos(rad(s.down)), Math.max(1.6, d * Math.sin(rad(s.down)) + Math.max(0, look)), lens, look, side];
  };

  const above = at({ angle: 0, width: tall ? 37 : 46, down: tall ? 70 : 79 }, 0, tall ? 0 : -3);
  /* the terrace, from above its front corner: the deck sits right of the middle on a wide screen */
  const terrace = at({ angle: -34, width: tall ? 24 : 27, down: 34 }, 4.3, tall ? -1.2 : -4.6);
  const front = at({ angle: 0, width: 29, down: 5 });
  const side = at({ angle: tall ? 34 : 48, width: 31, down: 6 }); // a phone, standing further back, sees past the trees from a little further round
  const back = at({ angle: 210, width: 32, down: 10 }, 3.5);
  const glass = at({ angle: 284, width: 28, down: 5 });
  /* the last view: the front corner by the glass lounge, a little above eye height, the house filling the picture */
  const dusk = at({ angle: tall ? 342 : 334, width: tall ? 25 : 27, down: tall ? 13 : 7 }, 2.8, tall ? 0 : -4.6); // a phone looks over the shrubs in front
  return [
    /* straight down, then the roof turns under the camera as it sinks */
    [above, at({ angle: -10, width: tall ? 31 : 38, down: 62 }, 2, tall ? -0.6 : -3.8), terrace],
    [terrace, at({ angle: -18, width: 30, down: 16 }, 3), front],
    [front, at({ angle: 24, width: 31, down: 6 }), side],
    /* well above the treetops (under 10 m) on the way round the far end */
    [side, at({ angle: 100, width: 40, down: 24 }), at({ angle: 155, width: 38, down: 22 }), back],
    [back, at({ angle: 250, width: 32, down: 9 }), glass],
    [glass, at({ angle: 310, width: 32, down: 7 }, 2.6), dusk],
  ];
}

/* a smooth curve through the keys of one leg, coming to rest at both ends */
function along(keys: Orbit[], u: number, out: Orbit) {
  const n = keys.length - 1;
  const x = clamp01(u) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const f = x - i;
  const f2 = f * f;
  const f3 = f2 * f;
  for (let c = 0; c < 6; c++) {
    const a = keys[i][c];
    const b = keys[i + 1][c];
    const before = i === 0 ? 0 : (b - keys[i - 1][c]) / 2;
    const after = i + 1 === n ? 0 : (keys[i + 2][c] - a) / 2;
    out[c] = (2 * f3 - 3 * f2 + 1) * a + (f3 - 2 * f2 + f) * before + (-2 * f3 + 3 * f2) * b + (f3 - f2) * after;
  }
}

/** Where the camera is once the flight has got as far as p. */
export function orbitAt(flight: Orbit[][], p: number, out: Orbit) {
  for (let i = 0; i < LEGS.length; i++) {
    const leg = LEGS[i];
    if (p < leg.from) {
      for (let c = 0; c < 6; c++) out[c] = flight[i][0][c];
      return;
    }
    if (p <= leg.to) {
      /* eased, so each leg sets off and arrives gently */
      along(flight[i], smooth(leg.from, leg.to, p), out);
      return;
    }
  }
  const last = flight[flight.length - 1];
  for (let c = 0; c < 6; c++) out[c] = last[last.length - 1][c];
}

/** The camera's position, heading and tilt (radians) for a place. */
export function cameraFor(o: Orbit) {
  const [angle, out, up, , aim, shift] = o;
  const a = rad(angle);
  /* it faces straight in towards the house's middle, then slides sideways (without turning) to put the house off centre */
  const x = CENTRE.x + Math.sin(a) * out + Math.cos(a) * shift;
  const z = CENTRE.z + Math.cos(a) * out - Math.sin(a) * shift;
  return { x, y: up, z, heading: a, tilt: Math.atan2(aim - up, Math.max(0.01, out)) };
}
