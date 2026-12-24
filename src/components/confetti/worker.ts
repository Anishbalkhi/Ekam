/// <reference lib="webworker" />
import { startConfetti, type Confetti } from "./core";

/* the glitter, drawn here on the canvas the page handed over (see components/Glitter.tsx) */
let confetti: Confetti | undefined;

self.onmessage = (ev: MessageEvent) => {
  const m = ev.data;
  if (m.type === "start")
    confetti = startConfetti(m.canvas, m.w, m.h, m.dpr, m.still);
  else if (m.type === "resize") confetti?.resize(m.w, m.h, m.dpr);
  else if (m.type === "line") confetti?.setLine(m.line);
  else if (m.type === "load") confetti?.setLoad(m.load);
  else if (m.type === "mark") confetti?.setMark(m.mark);
  else if (m.type === "leave") confetti?.leave();
  else if (m.type === "stop") {
    confetti?.stop();
    self.close();
  }
};
