/*
  The camera's flight in section 3, as plain numbers (no three.js), so it can
  also be checked on its own: scripts can test it against the trees.

  The camera always looks at the house. Each place is given as a view of it:
  where round the house it stands (0 = in front, 90 = the tall block's end,
  180 = behind), how much width it takes in (so a phone simply stands further
  back), how far it looks down, and where the house should sit in the picture.

  Scrolling moves the camera along legs and rests it between them. It rests at
  every view, and once more high up while the white lines are drawn.
*/

export type ViewId = "above" | "front" | "side" | "back" | "glass" | "dusk";

/** The views the camera rests at, as shares of the section's scroll. */
export const VIEWS: { id: ViewId; at: number }[] = [
  { id: "above", at: 0 },
  { id: "front", at: 0.4 },
  { id: "side", at: 0.565 },
  { id: "back", at: 0.745 },
  { id: "glass", at: 0.885 },
  { id: "dusk", at: 1 },
];

/** The camera moves during these stretches of the scroll and rests between them. */
export const LEGS = [
  { from: 0.04, to: 0.22 }, // tips forward, high up, while the lines draw on
  { from: 0.28, to: 0.38 }, // comes down to the front as they fade
  { from: 0.42, to: 0.545 }, // round to the tall block's end
  { from: 0.585, to: 0.725 }, // up over the trees and round to the back
  { from: 0.765, to: 0.865 }, // round to the glass end
  { from: 0.905, to: 0.985 }, // back and up for the last, wide view
] as const;

/** How much of the white line drawing shows at p: drawn on as the camera tips forward, faded as it comes down. */
export const linesAt = (p: number) => smooth(0.06, 0.2, p) * (1 - smooth(0.29, 0.4, p));

/** The view whose words show at p: the nearest one, so there are always words on screen. */
export function viewAt(p: number): ViewId {
  if (p < 0.3) return "above";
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
  const high = at({ angle: 0, width: 36, down: 38 }, 1.5, tall ? 0 : -2);
  const front = at({ angle: 0, width: 29, down: 5 });
  const side = at({ angle: tall ? 34 : 48, width: 31, down: 6 }); // a phone, standing further back, sees past the trees from a little further round
  const back = at({ angle: 210, width: 32, down: 10 }, 3.5);
  const glass = at({ angle: 284, width: 28, down: 5 });
  const dusk = at({ angle: 330, width: tall ? 44 : 70, down: 11 }, 2, tall ? 0 : -9); // a phone stays on the land, short of the meadow's far edge
  return [
    [above, high],
    [high, front],
    [front, at({ angle: 24, width: 31, down: 6 }), side],
    /* well above the treetops (under 10 m) on the way round the far end */
    [side, at({ angle: 100, width: 40, down: 24 }), at({ angle: 155, width: 38, down: 22 }), back],
    [back, at({ angle: 250, width: 32, down: 9 }), glass],
    [glass, at({ angle: 312, width: 46, down: 9 }, 2), dusk],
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
