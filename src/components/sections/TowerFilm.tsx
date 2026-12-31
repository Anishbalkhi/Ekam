"use client";

import { useEffect, useRef } from "react";
import { REST } from "@/components/three/tour";
import { followScroll, screenHeight, scrollPos } from "@/lib/useScrub";

/*
  The hero's film (31 Dec 2026, in place of the 3D tower): one drone shot of the tower, from the treetops in front up
  round it to high above the plot, made with Higgsfield from the site's own illustrations. The scroll drives it: the
  film moves on as the visitor scrolls down and back as they scroll up, and holds still at each stop of the tour
  (three/tour.ts) while its panel shows. The file is fetched whole first, so every frame can be reached at once.
  The section gets data-ready once the film can be shown (the still under it then fades out), or data-no3d when it is
  not used: reduced motion, data saver, a slow connection, or the file fails. Then the still stays.
*/
const HOLD = 0.035;

/* where in the film (0..1) the visitor is: still at each stop, moving evenly between stops */
function filmAt(p: number) {
  const keys: [number, number][] = [[0, 0]];
  REST.forEach((r, i) => {
    const v = i / (REST.length - 1);
    keys.push([Math.max(0, r - HOLD), v], [Math.min(1, r + HOLD), v]);
  });
  keys.push([1, 1]);
  for (let i = 0; i < keys.length - 1; i++) {
    const [p0, v0] = keys[i], [p1, v1] = keys[i + 1];
    if (p <= p1) return p1 > p0 ? v0 + ((v1 - v0) * (p - p0)) / (p1 - p0) : v1;
  }
  return 1;
}

export default function TowerFilm({ className, wide, tall }: { className?: string; wide: string; tall: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    const section = v?.closest<HTMLElement>("section");
    if (!v || !section) return;
    let alive = true, raf = 0, url = "";
    const fail = () => {
      if (alive) section.setAttribute("data-no3d", "");
    };
    const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (net?.saveData || /(^|-)2g|3g/.test(net?.effectiveType ?? "")) return fail();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return fail();
    const src = matchMedia("(max-aspect-ratio: 9 / 10), (max-width: 760px)").matches ? tall : wide;

    /* where the section sits, measured when the page changes size; per frame only the scroll position is read
       (31 Dec 2026: measuring it on every frame forced a layout each frame, even far down the page) */
    followScroll();
    let top = 0, height = 0;
    const measure = () => {
      const r = section.getBoundingClientRect();
      top = r.top + window.scrollY;
      height = r.height;
    };
    measure();
    const sizes = new ResizeObserver(() => {
      measure();
      wake();
    });
    sizes.observe(document.body);
    const progress = () => {
      const run = height - screenHeight();
      return run > 0 ? Math.min(1, Math.max(0, (scrollPos() - top) / run)) : 0;
    };
    let step = -1;
    let said = "";
    const mark = (p: number) => {
      const s4 = p.toFixed(4);
      if (s4 === said) return;
      said = s4;
      section.style.setProperty("--p", s4);
      let s = 0;
      while (s < REST.length - 1 && p >= (REST[s] + REST[s + 1]) / 2) s++;
      if (s !== step) {
        step = s;
        section.dataset.step = String(s);
      }
    };

    let shown = 0;
    const tick = () => {
      raf = 0;
      if (!alive) return;
      const p = progress();
      mark(p);
      if (v.duration) {
        const want = filmAt(p) * (v.duration - 0.05);
        shown += (want - shown) * 0.18; // eases, so a fast flick of the wheel glides
        if (Math.abs(want - shown) < 0.004) shown = want;
        if (Math.abs(v.currentTime - shown) > 0.015 && !v.seeking) v.currentTime = shown;
        if (Math.abs(want - shown) > 0.001) raf = requestAnimationFrame(tick);
      }
    };
    function wake() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    mark(progress());

    /* the film (5 to 11 MB) downloads only once the opening has finished, so it never slows the preloader */
    const opened = () =>
      new Promise<void>((go) => {
        const root = document.documentElement;
        if (root.dataset.stage === "revealed") return go();
        const watch = new MutationObserver(() => {
          if (root.dataset.stage === "revealed") {
            watch.disconnect();
            go();
          }
        });
        watch.observe(root, { attributes: true, attributeFilter: ["data-stage"] });
      });

    (async () => {
      try {
        await opened();
        if (!alive) return;
        const res = await fetch(src);
        if (!res.ok || !res.body) throw new Error();
        const total = Number(res.headers.get("content-length")) || 0;
        const reader = res.body.getReader();
        const parts: BlobPart[] = [];
        let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parts.push(value);
          got += value.length;
          if (total) section.style.setProperty("--load", (got / total).toFixed(3));
        }
        if (!alive) return;
        url = URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
        v.src = url;
        await new Promise<void>((ok, no) => {
          v.addEventListener("loadeddata", () => ok(), { once: true });
          v.addEventListener("error", () => no(), { once: true });
        });
        if (!alive) return;
        shown = filmAt(progress()) * (v.duration - 0.05);
        v.currentTime = shown;
        section.setAttribute("data-ready", "");
        addEventListener("scroll", wake, { passive: true });
        addEventListener("resize", wake);
        wake();
      } catch {
        fail();
      }
    })();

    return () => {
      alive = false;
      sizes.disconnect();
      cancelAnimationFrame(raf);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      if (url) URL.revokeObjectURL(url);
    };
  }, [wide, tall]);

  return <video ref={ref} className={className} muted playsInline preload="none" aria-hidden="true" />;
}
