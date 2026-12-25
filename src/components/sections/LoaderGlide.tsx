"use client";

import { useEffect } from "react";

/*
  Works out the loading drawing's last glide, towards where the house stands in the live picture
  (32.2% across, 33.7% down, 62.4vw wide), as one move and one scale (--gx, --gy, --gs on the
  loading screen; HeroHouse.module.css uses them as a transform). Moving it by top, left and width
  instead would lay the page out again on every frame of the glide. On tall screens the drawing
  stays where it is.
*/
const TALL = "(max-aspect-ratio: 9 / 10), (max-width: 760px)";

export default function LoaderGlide() {
  useEffect(() => {
    const seal = document.querySelector<HTMLElement>("[data-load]");
    const plate = seal?.firstElementChild as HTMLElement | null | undefined;
    if (!seal || !plate) return;
    const tall = window.matchMedia(TALL);
    const work = () => {
      if (tall.matches || !plate.offsetWidth) {
        seal.style.setProperty("--gx", "0px");
        seal.style.setProperty("--gy", "0px");
        seal.style.setProperty("--gs", "1");
        return;
      }
      seal.style.setProperty("--gx", `${seal.clientWidth * 0.322 - plate.offsetLeft}px`);
      seal.style.setProperty("--gy", `${seal.clientHeight * 0.337 - plate.offsetTop}px`);
      seal.style.setProperty("--gs", String((window.innerWidth * 0.624) / plate.offsetWidth));
    };
    work();
    const watch = new ResizeObserver(work);
    watch.observe(seal);
    tall.addEventListener("change", work);
    return () => {
      watch.disconnect();
      tall.removeEventListener("change", work);
    };
  }, []);

  return null;
}
