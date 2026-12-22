/*
  The walk through the house in section 1, as shares of the section's scroll
  (0 = the view from outside, 1 = the end of the walk). Kept apart from the 3D
  code so the buttons on the page can use it without loading three.js.
*/

/** Where the camera stands still. */
export const STOPS = { home: 0, lounge: 0.405, kitchen: 0.685, suite: 1 } as const;

export type Stop = keyof typeof STOPS;

/** The stops in the order they are walked. */
export const ORDER: Stop[] = ["home", "lounge", "kitchen", "suite"];

/** The camera moves during these stretches of the scroll and rests briefly between them. */
export const LEGS = [
  { from: 0, to: 0.37 }, // outside -> lounge
  { from: 0.44, to: 0.65 }, // lounge -> kitchen
  { from: 0.72, to: 0.96 }, // kitchen -> suite
] as const;

/** The room whose card is on screen, or "" while the camera is between rooms. */
export function roomAt(p: number): Stop | "" {
  if (p < 0.02) return "home";
  if (p > 0.345 && p < 0.47) return "lounge";
  if (p > 0.625 && p < 0.75) return "kitchen";
  if (p > 0.93) return "suite";
  return "";
}

/** The place the camera is in; lights up the matching step in the tour control. */
export function nearestStop(p: number): Stop {
  if (p < 0.31) return "home"; // still outside until it steps through the glass
  if (p < 0.56) return "lounge";
  if (p < 0.9) return "kitchen"; // until it is through the suite's doorway
  return "suite";
}

/** The stop the walk is heading for from p: the next one down the scroll, or the one before when going back. */
export function headingFor(p: number, forward: boolean): Stop {
  if (forward) return ORDER.find((s) => STOPS[s] > p + 0.001) ?? "suite";
  return [...ORDER].reverse().find((s) => STOPS[s] < p - 0.001) ?? "home";
}
