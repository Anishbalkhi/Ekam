/*
  Whether this device has the memory to keep both 3D sections (the walk-through
  and the flight round the outside) on its graphics chip at once. Then neither
  is put away when the visitor scrolls past it, and nothing has to be rebuilt,
  with a pause, when they come back.

  Phones that say they have under 4 GB, and touch devices that do not say
  (iPhones and iPads, whose browsers close pages that hold too much), put the
  far section away instead.
*/
export function roomyDevice() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory !== undefined) return memory >= 4;
  return !window.matchMedia("(pointer: coarse)").matches;
}
