/*
  The hand-off between the loader and the rest of the page.
  The loader waits for "scene" (first 3D frame is on screen) before it leaves.
  The hero waits for "reveal" (loader is leaving) before it starts the camera move.

  Loading work also signs in here as tasks (each picture of the house, the
  model, the photographs, the second 3D section's set-up), so the loader can
  show a true bar and hold back until the heavy work is done, rather than let
  it fall in the middle of the visitor's first scroll.
*/
type Flag = "scene" | "reveal";

const done: Record<Flag, boolean> = { scene: false, reveal: false };
const waiting: Record<Flag, Set<() => void>> = { scene: new Set(), reveal: new Set() };

export function mark(flag: Flag) {
  if (done[flag]) return;
  done[flag] = true;
  for (const fn of waiting[flag]) fn();
  waiting[flag].clear();
}

/** Runs fn once the flag is set (straight away if it already is). Returns a function that cancels the wait. */
export function when(flag: Flag, fn: () => void): () => void {
  if (done[flag]) {
    fn();
    return () => {};
  }
  waiting[flag].add(fn);
  return () => {
    waiting[flag].delete(fn);
  };
}

let total = 0;
let finished = 0;
const watchers = new Set<(share: number, left: number) => void>();
const tell = () => {
  for (const fn of watchers) fn(total ? finished / total : 0, total - finished);
};

/** Signs one piece of loading work in; call the returned function (once or more) when it is done or has failed. */
export function task(): () => void {
  total++;
  tell();
  let over = false;
  return () => {
    if (over) return;
    over = true;
    finished++;
    tell();
  };
}

/** Hears the share of loading work done (0 to 1) and how many tasks are still open. Returns a function that stops it. */
export function watchLoading(fn: (share: number, left: number) => void): () => void {
  watchers.add(fn);
  fn(total ? finished / total : 0, total - finished);
  return () => {
    watchers.delete(fn);
  };
}
