/*
  Gold confetti for the loading screen, after the reference the client sent:
  four-point stars and thin foil strips tumbling down, each turning and flipping
  so it narrows to an edge and widens again, flashing bright as it faces the
  light; nearer pieces are bigger and fall faster.

  This runs in a worker (confetti/worker.ts) on a canvas handed over to it, so
  it keeps moving while the page's own thread is busy building the 3D house;
  where a browser cannot do that, components/Glitter.tsx runs it on the page.
*/
const LEVELS = 6; // how many brightnesses each piece is drawn at, from its face turned away to full on

type Piece = {
  x: number;
  y: number;
  size: number; // 0.4 (far) to 1.6 (near)
  kind: number; // 0 star, 1 strip, 2 small fleck
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  vx: number;
  vy: number;
  sway: number;
};

type Surface = OffscreenCanvas | HTMLCanvasElement;

/** one piece at every brightness: index [kind][level] */
function makeSprites(): OffscreenCanvas[][] {
  const shapes = [
    (g: OffscreenCanvasRenderingContext2D) => {
      // a puffy four-point star
      g.beginPath();
      g.moveTo(32, 3);
      g.bezierCurveTo(36, 24, 40, 28, 61, 32);
      g.bezierCurveTo(40, 36, 36, 40, 32, 61);
      g.bezierCurveTo(28, 40, 24, 36, 3, 32);
      g.bezierCurveTo(24, 28, 28, 24, 32, 3);
      g.closePath();
    },
    (g: OffscreenCanvasRenderingContext2D) => {
      // a foil strip
      g.beginPath();
      g.roundRect(24, 6, 16, 52, 3);
    },
    (g: OffscreenCanvasRenderingContext2D) => {
      // a small square fleck
      g.beginPath();
      g.roundRect(20, 20, 24, 24, 4);
    },
  ];
  return shapes.map((shape) =>
    Array.from({ length: LEVELS }, (_, level) => {
      const c = new OffscreenCanvas(64, 64);
      const g = c.getContext("2d")!;
      const lit = level / (LEVELS - 1);
      shape(g);
      // the gold body, lighter towards the top left as if lit from there
      const body = g.createLinearGradient(8, 8, 56, 56);
      body.addColorStop(
        0,
        `rgb(${255}, ${Math.round(206 + 26 * lit)}, ${Math.round(110 + 50 * lit)})`,
      );
      body.addColorStop(
        0.45,
        `rgb(${Math.round(226 + 25 * lit)}, ${Math.round(170 + 40 * lit)}, ${Math.round(60 + 60 * lit)})`,
      );
      body.addColorStop(
        1,
        `rgb(${Math.round(150 + 60 * lit)}, ${Math.round(98 + 50 * lit)}, ${Math.round(28 + 30 * lit)})`,
      );
      g.fillStyle = body;
      g.fill();
      // a soft highlight in the middle (the puffiness), stronger as the face turns to the light
      g.save();
      g.clip();
      const shine = g.createRadialGradient(28, 26, 0, 30, 30, 26);
      shine.addColorStop(0, `rgba(255, 232, 170, ${0.3 + 0.5 * lit})`);
      shine.addColorStop(1, "rgba(255, 232, 170, 0)");
      g.fillStyle = shine;
      g.fillRect(0, 0, 64, 64);
      g.restore();
      // a glint round a piece turned full to the light
      if (lit > 0.75) {
        g.globalCompositeOperation = "lighter";
        const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        glow.addColorStop(0, `rgba(255, 210, 120, ${(lit - 0.75) * 1.3})`);
        glow.addColorStop(1, "rgba(255, 210, 120, 0)");
        g.fillStyle = glow;
        g.fillRect(0, 0, 64, 64);
      }
      return c;
    }),
  );
}

export type Confetti = {
  resize: (w: number, h: number, dpr: number) => void;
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
  if (!ctx) return { resize() {}, leave() {}, stop() {} };
  const sprites = makeSprites();
  let w = 0;
  let h = 0;
  let dpr = 1;
  let pieces: Piece[] = [];
  let raf = 0;
  let last = 0;
  let leftAt = 0;
  let gone = false;
  const start = performance.now() / 1000;

  const piece = (anywhere: boolean): Piece => {
    const size = 0.4 + Math.pow(Math.random(), 1.8) * 1.2;
    const r = Math.random();
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -20 - Math.random() * 60,
      size,
      kind: r < 0.42 ? 0 : r < 0.8 ? 1 : 2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 2.4,
      flip: Math.random() * Math.PI * 2,
      flipSpeed: 2 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 16,
      vy: 22 + size * 50 + Math.random() * 16,
      sway: Math.random() * Math.PI * 2,
    };
  };

  const draw = (dt: number, t: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const unit = 8; // a piece's half-size in CSS pixels at size 1
    for (const p of pieces) {
      if (!still) {
        p.sway += dt * 1.3;
        p.x += (p.vx + Math.sin(p.sway) * 12) * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        p.flip += p.flipSpeed * dt;
        if (p.y > h + 30)
          Object.assign(p, piece(false), { size: p.size, kind: p.kind });
      }
      const face = Math.cos(p.flip); // -1 to 1: how far the piece is turned towards us
      const across = Math.max(0.12, Math.abs(face));
      const level = Math.min(
        LEVELS - 1,
        Math.floor(Math.pow(Math.abs(face), 2) * LEVELS),
      );
      const s = (p.size * unit * (p.kind === 2 ? 0.55 : 1) * dpr) / 32;
      const c = Math.cos(p.angle);
      const sn = Math.sin(p.angle);
      // turn by its angle, then squash along one side for the flip
      ctx.setTransform(
        c * s,
        sn * s,
        -sn * s * across,
        c * s * across,
        p.x * dpr,
        p.y * dpr,
      );
      ctx.globalAlpha =
        Math.min(1, 0.55 + p.size * 0.4) * (t < 0.8 ? t / 0.8 : 1);
      ctx.drawImage(sprites[p.kind][level], -32, -32);
    }
    ctx.globalAlpha = 1;
  };

  const loop = (now: number) => {
    if (gone) return;
    if (!last) last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    draw(dt, now / 1000 - start);
    if (leftAt && now - leftAt > 2400) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return; // the loading screen has gone: stop drawing
    }
    raf = frame(loop);
  };

  const resize = (nw: number, nh: number, ndpr: number) => {
    w = nw;
    h = nh;
    dpr = ndpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const count = Math.round(Math.min(480, Math.max(180, (w * h) / 2600)));
    pieces = Array.from({ length: count }, () => piece(true));
    pieces.sort((a, b) => a.size - b.size); // the nearest drawn last, over the far ones
    if (still) draw(0, 10);
  };

  resize(w0, h0, dpr0);
  if (!still) raf = frame(loop);
  return {
    resize,
    leave() {
      leftAt ||= performance.now();
    },
    stop() {
      gone = true;
      cancel(raf);
    },
  };
}
