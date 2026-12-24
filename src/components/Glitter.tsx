"use client";

import { useEffect, useRef } from "react";
import { startConfetti, type Confetti } from "./confetti/core";

/*
  The loading screen's gold confetti (drawn by confetti/core.ts). The canvas is
  handed to a worker where the browser allows, so the confetti keeps its pace
  while the page's own thread builds the 3D house; otherwise it is drawn here.
  It is told when the page is revealed, falls on while the doors open, then stops.
*/
export default function Glitter({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box0 = ref.current;
    if (!box0) return;
    // a new canvas each time: one handed to a worker can never be drawn on again
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    box0.appendChild(canvas);
    const root = document.documentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5); // sharper costs more pixels and cannot be told apart on falling pieces
    const box = () => ({
      w: canvas.clientWidth,
      h: canvas.clientHeight,
      dpr: dpr(),
    });

    let worker: Worker | undefined;
    let here: Confetti | undefined;
    if (
      "transferControlToOffscreen" in canvas &&
      typeof Worker !== "undefined"
    ) {
      try {
        worker = new Worker(new URL("./confetti/worker.ts", import.meta.url), {
          type: "module",
        });
        const off = canvas.transferControlToOffscreen();
        worker.postMessage({ type: "start", canvas: off, still, ...box() }, [
          off,
        ]);
      } catch {
        worker?.terminate();
        worker = undefined;
      }
    }
    if (!worker) {
      const b = box();
      here = startConfetti(canvas, b.w, b.h, b.dpr, still);
    }

    const send = (m: object) => (worker ? worker.postMessage(m) : undefined);
    const onResize = () => {
      const b = box();
      if (worker) send({ type: "resize", ...b });
      else here?.resize(b.w, b.h, b.dpr);
    };
    window.addEventListener("resize", onResize);

    /* tell it when the page is revealed; stop it once the doors have opened */
    let stopTimer = 0;
    const watch = new MutationObserver(() => {
      if (root.dataset.stage !== "revealed") return;
      watch.disconnect();
      if (worker) send({ type: "leave" });
      else here?.leave();
      stopTimer = window.setTimeout(() => {
        if (worker) {
          send({ type: "stop" });
          worker = undefined;
        } else here?.stop();
      }, 2600);
    });
    watch.observe(root, { attributes: true, attributeFilter: ["data-stage"] });

    return () => {
      watch.disconnect();
      window.clearTimeout(stopTimer);
      window.removeEventListener("resize", onResize);
      if (worker) {
        worker.postMessage({ type: "stop" });
        worker.terminate();
      }
      here?.stop();
      canvas.remove();
    };
  }, []);

  return <div ref={ref} className={className} aria-hidden="true" />;
}
