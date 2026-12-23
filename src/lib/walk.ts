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

/*
  Two pages pass over the walk (see sections/HousePages.tsx). At the lounge a
  page rises from the bottom, passes up at the pace of the scroll and leaves at
  the top. At the kitchen a page rises, slides sideways through three screens
  and leaves. While a page is passing, the camera stands still.

  So the section's scroll is longer than the walk: lengths below are in screen
  heights of scrolling. The walk's own shares (STOPS, LEGS, roomAt) are kept;
  walkAt() turns a share of the section's scroll into a share of the walk.
*/
export const WALK_SCREENS = 4.4;

export const PAGES = [
  { id: "lounge", at: STOPS.lounge, screens: 2.6 }, // the page is 1.6 screens tall; 1 more to come up from below
  { id: "kitchen", at: STOPS.kitchen, screens: 5 }, // 1 to rise, 3 sideways, 1 to leave
] as const;

export type PageId = (typeof PAGES)[number]["id"];

/** How many screens the whole section scrolls: the walk plus the pages. */
export const RUN_SCREENS = WALK_SCREENS + PAGES.reduce((sum, page) => sum + page.screens, 0);

/** How far the camera has walked (0 to 1) once the section has been scrolled a share s of the way. */
export function walkAt(s: number): number {
  let left = Math.min(1, Math.max(0, s)) * RUN_SCREENS;
  let p = 0;
  for (const page of PAGES) {
    const before = (page.at - p) * WALK_SCREENS;
    if (left <= before) return p + left / WALK_SCREENS;
    left -= before;
    p = page.at;
    if (left <= page.screens) return p;
    left -= page.screens;
  }
  return Math.min(1, p + left / WALK_SCREENS);
}

/** How far one page has got (0 = waiting below, 1 = gone) at a share s of the section's scroll. */
export function pageAt(s: number, id: PageId): number {
  let start = 0;
  let p = 0;
  for (const page of PAGES) {
    start += (page.at - p) * WALK_SCREENS;
    p = page.at;
    if (page.id === id) return Math.min(1, Math.max(0, (s * RUN_SCREENS - start) / page.screens));
    start += page.screens;
  }
  return 0;
}

/** The share of the section's scroll at which the camera reaches p; at a stop with a page, the moment it arrives, before the page comes up. */
export function scrollFor(p: number): number {
  const pages = PAGES.filter((page) => page.at < p - 0.0001).reduce((sum, page) => sum + page.screens, 0);
  return (p * WALK_SCREENS + pages) / RUN_SCREENS;
}
