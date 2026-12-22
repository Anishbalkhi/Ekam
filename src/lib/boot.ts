/*
  The hand-off between the loader and the 3D hero.
  The loader waits for "scene" (first 3D frame is on screen) before it leaves.
  The hero waits for "reveal" (loader is leaving) before it starts the camera move.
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
