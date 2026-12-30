"use client";

import { useEffect } from "react";
import { mark } from "@/lib/boot";

/*
  Until the new opening (logo, music and voice: stage 5 of the redesign) is built, the home page
  opens straight away: the page is marked revealed, so the sound switch and the WhatsApp button
  show, and anything waiting on the opening starts. The old opening (components/Intro.tsx) waited
  for the 3D house, which is no longer on the page.
*/
export default function OpenNow() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("lock");
    root.dataset.stage = "revealed";
    mark("scene");
    mark("reveal");
  }, []);
  return null;
}
