"use client";

import { useEffect } from "react";
import { mark, task, watchLoading, when } from "@/lib/boot";
import { seenBefore } from "@/lib/sound";

const MIN_MS = 4400; // let the drawing finish and the rooms light up before the name comes in
const MIN_MS_AGAIN = 1200; // a visitor who has been in before gets the short opening
const AFTER_SCENE_MS = 2000; // once the house is drawn, wait at most this long for the rest of the loading
const MAX_MS = 9000; // never hold the page longer than this
const READY_HOLD_MS = 1800; // once ready, the light passes and the tagline shows, then the page opens by itself (no Enter button)

/*
  Runs the opening. The page starts in its "loading" look: the logo, the glitter
  and a fine bar that fills as the work signs off (lib/boot task()): the house's
  model and pictures, its first frame, the flight's set-up and every photograph
  on the page, fetched and decoded now so none stalls the first scroll. Once
  the house is drawn and that work is done (or has had long enough), the bar
  fills and the page is switched to "ready": a light passes over the drawing,
  the tagline shows, and a moment later the page switches itself to "revealed"
  (there is no Enter button since 28 Dec 2026; music waits for the first tap,
  components/OpeningGate.tsx). A visitor who has been in before skips the
  pause: the page opens as soon as it is ready.
*/
export default function Intro() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.stage === "revealed") {
      /* the page was slow and the rescue line in app/layout.tsx got there first: still let the 3D picture start */
      mark("reveal");
      return;
    }

    root.classList.add("lock");
    window.scrollTo(0, 0);
    const t0 = performance.now();
    const bar = document.querySelector<HTMLElement>("[data-load]");
    const counts = [...document.querySelectorAll<HTMLElement>("[data-load-count]")];
    const line = document.querySelector<HTMLElement>("[data-load-line]");
    let drawn = false; // the 3D picture is there, even if the loading screen has not left yet
    let left = 1;
    let target = 0;
    let shown = 0;
    let raf = 0;
    let gone = false;
    let sceneAt = 0;
    const again = seenBefore();
    let holdTimer = 0;

    /* every photograph further down: fetch and decode it now (each is one task) */
    const photosAsked = task();
    const askPhotos = () => {
      for (const img of document.querySelectorAll<HTMLImageElement>("main img, footer img")) {
        if (!img.offsetParent && getComputedStyle(img).position !== "fixed") continue; // not shown on this screen
        const over = task();
        img.loading = "eager";
        img.decode().then(over, over);
      }
      photosAsked();
    };

    const words = (share: number) => (share < 0.45 ? "Loading the sample home" : share < 0.85 ? "Preparing the rooms" : "Almost ready");

    const reveal = () => {
      if (root.dataset.stage === "revealed") return;
      target = shown = 1;
      bar?.style.setProperty("--load", "1");
      for (const c of counts) c.textContent = "100";
      if (line) line.textContent = "Ready";
      root.classList.remove("lock");
      root.dataset.stage = "revealed";
      performance.mark("ekam:reveal");
      mark("reveal");
    };

    /* the house is drawn: show the emblem, the name and the way in, and wait for the tap */
    const ready = () => {
      if (root.dataset.stage) return;
      target = shown = 1;
      bar?.style.setProperty("--load", "1");
      root.dataset.stage = "ready";
      performance.mark("ekam:ready");
      holdTimer = window.setTimeout(reveal, READY_HOLD_MS);
    };
    const open = () => (again ? reveal() : ready());
    window.addEventListener("ekam:enter", reveal);

    const maybeReveal = () => {
      if (!drawn || gone) return;
      const now = performance.now();
      if (now - t0 < (again ? MIN_MS_AGAIN : MIN_MS)) return;
      if (left > 0 && now - sceneAt < AFTER_SCENE_MS) return;
      open();
    };

    /* the bar eases towards the work done, never going back, and only fills once the page is ready */
    const step = () => {
      /* the first lines draw straight away, before the 3D code has started and signed in its work */
      const early = Math.min(0.22, (performance.now() - t0) / 9000);
      shown += (Math.min(Math.max(target, early), 0.96) - shown) * 0.08;
      bar?.style.setProperty("--load", shown.toFixed(4));
      const n = String(Math.round(shown * 100)).padStart(2, "0");
      const w = words(shown);
      if (line && line.textContent !== w) line.textContent = w;
      for (const c of counts) if (c.textContent !== n) c.textContent = n;
      maybeReveal();
      if (root.dataset.stage) return;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    const stopWatching = watchLoading((share, open) => {
      left = open;
      target = Math.max(target, share);
    });

    /* the photographs are asked for once the house is drawn, so they never slow its loading */
    const stopWaiting = when("scene", () => {
      drawn = true;
      sceneAt = performance.now();
      performance.mark("ekam:scene");
      askPhotos();
    });
    const failsafe = window.setTimeout(() => {
      if (root.dataset.stage) return;
      if (!drawn) document.getElementById("top")?.setAttribute("data-still", ""); // a still of the house stands in until the 3D one is here
      open();
    }, MAX_MS);

    return () => {
      gone = true;
      stopWaiting();
      stopWatching();
      cancelAnimationFrame(raf);
      window.clearTimeout(failsafe);
      window.clearTimeout(holdTimer);
      window.removeEventListener("ekam:enter", reveal);
      root.classList.remove("lock");
    };
  }, []);

  return null;
}
