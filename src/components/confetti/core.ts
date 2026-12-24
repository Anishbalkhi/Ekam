/*
  The loading screen's glitter, and its loading line. Specks of gold fall
  slowly past the emblem and settle on the line under the name, at the part of
  the line the loading has reached, so the line is built of glitter as the page
  loads; settled specks twinkle, and now and then one flashes as a small
  four-point glint. A few faint motes drift up round it all. When the page is
  revealed the settled glitter lifts off the line and floats away.

  This runs in a worker (confetti/worker.ts) on a canvas handed over to it, so
  it keeps moving while the page's own thread builds the 3D house; where a
  browser cannot do that, components/Glitter.tsx runs it on the page. The page
  tells it how far loading has got (setLoad) and where the line is (setLine).
*/
type Speck = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number; // where on the line it will land
  y0: number; // where it appeared
  r: number; // radius in CSS pixels
  phase: number;
  speed: number; // how fast it twinkles
  glint: boolean;
  state: 0 | 1 | 2; // falling, settled, floating away
  z?: number; // a drifting flake's depth: 0 far back, 1 close
  tone?: number; // which of the three golds
  spin?: number; // how far the flake has turned
  spinSpeed?: number;
};

/* the three golds of the glitter: pale champagne, warm gold, deep gold (core, body, edge) */
const TONES = [
  ["255, 248, 228", "240, 222, 184", "222, 196, 150"],
  ["255, 240, 206", "236, 200, 130", "214, 172, 100"],
  ["250, 222, 170", "214, 160, 86", "176, 124, 58"],
];

type Line = { x: number; y: number; w: number };
type Box = { x: number; y: number; w: number; h: number };
type Surface = OffscreenCanvas | HTMLCanvasElement;

const sprite = (
  glint: boolean,
  tone = 1,
): OffscreenCanvas | HTMLCanvasElement => {
  const c: OffscreenCanvas | HTMLCanvasElement =
    typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(64, 64)
      : Object.assign(document.createElement("canvas"), {
          width: 64,
          height: 64,
        });
  const g = c.getContext("2d") as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, glint ? 12 : 32);
  if (glint) {
    glow.addColorStop(0, "rgba(255, 240, 204, 1)");
    glow.addColorStop(0.3, "rgba(232, 192, 116, 0.8)");
    glow.addColorStop(1, "rgba(200, 150, 70, 0)");
  } else {
    // a crisp flake of gold with only a thin halo, not a soft blur
    const [core, body, edge] = TONES[tone];
    glow.addColorStop(0, `rgba(${core}, 1)`);
    glow.addColorStop(0.32, `rgba(${body}, 1)`);
    glow.addColorStop(0.44, `rgba(${edge}, 0.9)`);
    glow.addColorStop(0.56, `rgba(${edge}, 0.18)`);
    glow.addColorStop(1, `rgba(${edge}, 0)`);
  }
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  if (glint) {
    // two thin rays crossing: the light caught on a facet
    for (const [w, h] of [
      [64, 2],
      [2, 64],
    ]) {
      const ray = g.createLinearGradient(
        32 - w / 2,
        32 - h / 2,
        32 + w / 2,
        32 + h / 2,
      );
      ray.addColorStop(0, "rgba(255, 236, 190, 0)");
      ray.addColorStop(0.5, "rgba(255, 246, 222, 0.95)");
      ray.addColorStop(1, "rgba(255, 236, 190, 0)");
      g.fillStyle = ray;
      g.fillRect(32 - w / 2, 32 - h / 2, w, h);
    }
  }
  return c;
};

export type Confetti = {
  resize: (w: number, h: number, dpr: number) => void;
  setLine: (line: Line) => void;
  setLoad: (load: number) => void;
  setMark: (mark: Box) => void;
  leave: () => void;
  stop: () => void;
};

const frame = (fn: (t: number) => void): number =>
  typeof requestAnimationFrame === "function"
    ? requestAnimationFrame(fn)
    : (setTimeout(() => fn(performance.now()), 16) as unknown as number);
const cancel = (id: number) =>
  typeof cancelAnimationFrame === "function"
    ? cancelAnimationFrame(id)
    : clearTimeout(id);

export function startConfetti(
  canvas: Surface,
  w0: number,
  h0: number,
  dpr0: number,
  still: boolean,
): Confetti {
  const ctx = canvas.getContext("2d") as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx)
    return {
      resize() {},
      setLine() {},
      setLoad() {},
      setMark() {},
      leave() {},
      stop() {},
    };
  const dot = sprite(false);
  const flakes = [0, 1, 2].map((tone) => sprite(false, tone));
  const star = sprite(true);
  let w = 0;
  let h = 0;
  let dpr = 1;
  let line: Line | undefined;
  let load = 0;
  let specks: Speck[] = []; // falling, settled and floating away
  let motes: Speck[] = []; // the faint drifting dust
  let mark: Box | undefined;
  /* light catching the gold of the emblem: a few points that flash in turn, each somewhere new next time */
  const flashes = Array.from({ length: 6 }, (_, i) => ({
    u: Math.random(),
    v: Math.random(),
    t: i / 6,
    speed: 0.22 + Math.random() * 0.12,
    size: 4 + Math.random() * 3,
  }));
  let raf = 0;
  let last = 0;
  let leftAt = 0;
  let gone = false;
  const start = performance.now();
  const most = () =>
    line ? Math.round(Math.min(200, Math.max(80, line.w * 0.95))) : 0; // specks on a full line

  const twinkle = (glint: boolean) => ({
    phase: Math.random() * Math.PI * 2,
    speed: glint ? 0.8 + Math.random() * 1 : 1 + Math.random() * 2,
    glint,
  });

  /*
    a flake of glitter drifting up: far ones small, faint and slow, near ones
    larger, brighter and quicker; each turns as it goes, bright when it faces
    us and thin and dim edge-on, and now and then one flashes as a sparkle
  */
  const mote = (anywhere: boolean): Speck => {
    const z = Math.random();
    const glint = Math.random() < 0.12 && z > 0.35;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 10,
      vx: 0,
      vy: -(1.5 + z * 6 + Math.random() * 1.5),
      tx: 0,
      y0: 0,
      r: glint ? 1.8 + z * 2.4 : 0.55 + z * z * 1.9 + Math.random() * 0.3,
      ...twinkle(glint),
      state: 0,
      z,
      tone: Math.random() < 0.3 ? 0 : Math.random() < 0.72 ? 1 : 2,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: (0.6 + Math.random() * 2.2) * (Math.random() < 0.5 ? -1 : 1),
    };
  };

  /* a speck that will land on the line, somewhere in the part loaded so far */
  const speck = (settled: boolean): Speck | undefined => {
    if (!line) return;
    const reach = (line.w / 2) * Math.max(0.04, load);
    // nearer the middle more often, so the line reads as filling from the middle out
    const tx =
      line.x + (Math.random() - 0.5) * 2 * reach * Math.sqrt(Math.random());
    const glint = Math.random() < 0.2;
    // they appear just under the name and drift down a short way, so nothing crosses the words
    const fall = 16 + Math.random() * 30;
    const y = settled ? line.y + (Math.random() - 0.5) * 1.6 : line.y - fall;
    return {
      x: settled ? tx : tx + (Math.random() - 0.5) * 24,
      y,
      y0: y,
      vx: 0,
      vy: 9 + Math.random() * 12,
      tx,
      r: glint ? 1.6 + Math.random() * 1 : 0.4 + Math.random() * 0.5,
      ...twinkle(glint),
      state: settled ? 1 : 0,
    };
  };

  const draw = (dt: number, now: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const arrive = Math.min(1, (now - start) / 1200);
    const away = leftAt ? (now - leftAt) / 1000 : 0;
    ctx.globalCompositeOperation = "lighter";

    // more specks fall while the line has room for them
    if (!still && !leftAt && line) {
      const want = Math.round(most() * load);
      let have = 0;
      for (const s of specks) if (s.state !== 2) have++;
      for (let i = 0; i < 3 && have < want; i++, have++) {
        const s = speck(false);
        if (s) specks.push(s);
      }
    }

    const paint = (s: Speck, a: number, grow = 1) => {
      if (a < 0.02) return;
      ctx.globalAlpha = Math.min(1, a);
      const size = s.r * 2 * dpr * (s.glint ? 1 : 3.6) * grow; // the flake is the middle third of its sprite
      ctx.drawImage(
        s.glint ? star : dot,
        s.x * dpr - size / 2,
        s.y * dpr - size / 2,
        size,
        size,
      );
    };

    const fade = arrive * Math.max(0, 1 - away * 1.5);
    for (const m of motes) {
      const z = m.z ?? 0.5;
      if (!still) {
        m.phase += m.speed * dt;
        m.spin = (m.spin ?? 0) + (m.spinSpeed ?? 1) * dt;
        m.x += Math.sin(m.phase * 0.35) * (2 + z * 6) * dt; // a little sway, more for near ones
        m.y += m.vy * dt;
        if (m.y < -12) Object.assign(m, mote(false));
      }
      if (m.glint) {
        paint(m, Math.pow(0.5 + 0.5 * Math.sin(m.phase), 6) * fade); // sparkles flash, then rest
        continue;
      }
      // the flake turning: its face catches the light, its edge does not
      const face = Math.abs(Math.cos(m.spin ?? 0));
      const a = (0.42 + 0.58 * z) * (0.4 + 0.6 * Math.pow(face, 2)) * fade;
      if (a < 0.02) continue;
      const size = m.r * 2 * dpr * 3.6;
      const wide = size * (0.5 + 0.5 * face);
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(
        flakes[m.tone ?? 1],
        m.x * dpr - wide / 2,
        m.y * dpr - size / 2,
        wide,
        size,
      );
    }

    if (mark) {
      for (const f of flashes) {
        if (!still) {
          f.t += f.speed * dt;
          if (f.t >= 1) {
            f.t -= 1;
            f.u = Math.random();
            f.v = Math.random();
          }
        }
        const a =
          Math.pow(Math.max(0, Math.sin(f.t * Math.PI * 2)), 14) *
          arrive *
          (leftAt ? 0 : 1);
        if (a < 0.02) continue;
        ctx.globalAlpha = a;
        const size = f.size * dpr * (0.5 + 0.5 * a);
        const x = mark.x + mark.w * (0.14 + 0.72 * f.u);
        const y = mark.y + mark.h * (0.12 + 0.72 * f.v);
        ctx.drawImage(star, x * dpr - size / 2, y * dpr - size / 2, size, size);
      }
    }

    for (const s of specks) {
      if (!still) {
        s.phase += s.speed * dt;
        if (s.state === 0) {
          // falling: drifting a little, easing in over its landing place
          s.y += s.vy * dt;
          s.x +=
            (s.tx - s.x) * Math.min(1, dt * 1.4) + Math.sin(s.phase) * 3 * dt;
          if (line && s.y >= line.y) {
            s.y = line.y + (Math.random() - 0.5) * 1.6;
            s.x = s.tx;
            s.state = 1;
          }
        } else if (s.state === 2) {
          s.vy -= 18 * dt; // rising, a little faster all the time
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= 1 - dt * 0.6;
        }
      }
      if (leftAt && s.state !== 2) {
        // the page is ready: every speck lifts off and floats away
        s.state = 2;
        s.vx = (Math.random() - 0.5) * 50;
        s.vy = -(10 + Math.random() * 40);
      }
      const sin = 0.5 + 0.5 * Math.sin(s.phase);
      let a = s.glint ? Math.pow(sin, 6) : 0.45 + 0.5 * sin;
      if (s.state === 0) a *= 0.8 * Math.min(1, (s.y - s.y0) / 10); // appearing out of the dark // falling specks stay soft, so the line they build reads strongest
      if (s.state === 2) a *= Math.max(0, 1 - away / 1.1);
      paint(s, a * arrive, s.glint ? 0.6 + 0.4 * Math.pow(sin, 6) : 1);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  };

  const loop = (now: number) => {
    if (gone) return;
    if (!last) last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    draw(dt, now);
    if (leftAt && now - leftAt > 1300) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return; // the loading screen has gone: stop drawing
    }
    raf = frame(loop);
  };

  /* with less motion: no falling, just the line of glitter as far as loading has got */
  const settleAll = () => {
    if (!still || !line) return;
    specks = [];
    const n = Math.round(most() * load);
    for (let i = 0; i < n; i++) {
      const s = speck(true);
      if (s) specks.push(s);
    }
    draw(0, start + 2000);
  };

  const resize = (nw: number, nh: number, ndpr: number) => {
    w = nw;
    h = nh;
    dpr = ndpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const count = Math.round(Math.min(240, Math.max(110, (w * h) / 5400))); // glitter over the whole screen
    motes = Array.from({ length: count }, () => mote(true));
    if (still) draw(0, start + 2000);
  };

  resize(w0, h0, dpr0);
  if (!still) raf = frame(loop);
  return {
    resize,
    setLine(next) {
      // the line moved (a resize): carry the settled specks with it
      if (line && specks.length) {
        const k = next.w / line.w;
        for (const s of specks) {
          s.tx = next.x + (s.tx - line.x) * k;
          if (s.state === 1) {
            s.x = s.tx;
            s.y = next.y + (s.y - line.y);
          }
        }
      }
      line = next;
      settleAll();
    },
    setLoad(next) {
      load = Math.max(load, Math.min(1, next));
      settleAll();
    },
    setMark(next) {
      mark = next;
    },
    leave() {
      leftAt ||= performance.now();
    },
    stop() {
      gone = true;
      cancel(raf);
    },
  };
}
