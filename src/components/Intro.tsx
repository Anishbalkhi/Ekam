"use client";

import { useEffect } from "react";
import { mark, when } from "@/lib/boot";

const MIN_MS = 1000; // let the logo be seen for a moment
const MAX_MS = 8000; // never hold the page longer than this for the 3D picture

/*
  Runs the opening: the page starts in its "loading" look (the logo alone in the
  middle). Once the 3D picture has drawn its first frame, the page is switched
  to "revealed": the logo leaves, the camera settles in and the words ease in.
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
    let waitTimer = 0;
    let drawn = false; // the 3D picture is there, even if the loading screen has not left yet

    const reveal = () => {
      if (root.dataset.stage === "revealed") return;
      root.classList.remove("lock");
      root.dataset.stage = "revealed";
      mark("reveal");
    };

    const stopWaiting = when("scene", () => {
      drawn = true;
      waitTimer = window.setTimeout(reveal, Math.max(0, MIN_MS - (performance.now() - t0)));
    });
    const failsafe = window.setTimeout(() => {
      if (root.dataset.stage === "revealed") return;
      if (!drawn) document.getElementById("top")?.setAttribute("data-still", ""); // a still of the house stands in until the 3D one is here
      reveal();
    }, MAX_MS);

    return () => {
      stopWaiting();
      window.clearTimeout(waitTimer);
      window.clearTimeout(failsafe);
      root.classList.remove("lock");
    };
  }, []);

  return null;
}
