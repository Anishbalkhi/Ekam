// Draws the see-through pictures of leaves and grass that plants are dressed with.  node model/leaves.cjs
const sharp = require("sharp");
const path = require("path");
let seed = 5;
const R = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const U = (a, b) => a + (b - a) * R();
const hsl = (h, s, l) => `hsl(${h.toFixed(0)} ${s.toFixed(0)}% ${l.toFixed(0)}%)`;

function leaf(x, y, a, len, wid, h, s, l) {
  const d = `M0 0 C ${len * 0.18} ${-wid * 0.62}, ${len * 0.62} ${-wid * 0.6}, ${len} 0 C ${len * 0.62} ${wid * 0.6}, ${len * 0.18} ${wid * 0.62}, 0 0Z`;
  const half = `M0 0 C ${len * 0.18} ${wid * 0.62}, ${len * 0.62} ${wid * 0.6}, ${len} 0 Z`;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})"><path d="${d}" fill="${hsl(h, s, l)}"/><path d="${half}" fill="${hsl(h + 3, s, l * 0.8)}"/><path d="M0 0 L${len * 0.93} 0" stroke="${hsl(h - 6, s * 0.7, l * 1.35)}" stroke-width="1.6" fill="none"/></g>`;
}

function twig(ox, oy, size) {
  let out = "";
  const stems = [];
  const main = { x: size * 0.5, y: size * 0.97, a: -90 + U(-8, 8), n: 11, step: size * 0.074 };
  const run = (st, depth) => {
    let { x, y, a } = st;
    for (let i = 0; i < st.n; i++) {
      const nx = x + Math.cos((a * Math.PI) / 180) * st.step, ny = y + Math.sin((a * Math.PI) / 180) * st.step;
      stems.push(`<path d="M${x} ${y} L${nx} ${ny}" stroke="hsl(28 22% 24%)" stroke-width="${(depth ? 2.2 : 4.2) * (1 - (0.6 * i) / st.n)}" stroke-linecap="round"/>`);
      x = nx; y = ny; a += U(-9, 9);
      if (!depth && i > 0 && i < 9 && R() < 0.72) run({ x, y, a: a + (i % 2 ? 1 : -1) * U(34, 62), n: 2 + Math.floor(R() * 3), step: size * 0.06 }, 1);
      for (const side of [-1, 1]) if (R() < (depth ? 0.95 : 0.6)) out += leaf(x, y, a + side * U(28, 80), size * U(0.085, 0.135), size * U(0.055, 0.085), U(72, 92), U(24, 38), U(25, 42));
    }
    out += leaf(x, y, a, size * 0.13, size * 0.07, 82, 32, 40);
  };
  run(main, 0);
  return `<svg x="${ox}" y="${oy}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${stems.join("")}${out}</svg>`;
}

function tuft(ox, oy, w, h, kind) {
  let out = "";
  const n = kind === "plume" ? 78 : 60;
  for (let i = 0; i < n; i++) {
    const x0 = w * (0.5 + U(-0.17, 0.17)), lean = U(-0.42, 0.42) * w, top = h * (kind === "plume" ? U(0.22, 0.75) : U(0.10, 0.72)), t = U(2.6, 5.2);
    const x1 = x0 + lean, mx = x0 + lean * 0.28, my = h - (h - top) * 0.62;
    const dry = R();
    const c0 = dry > 0.62 ? hsl(U(42, 50), U(26, 40), U(30, 44)) : hsl(U(64, 84), U(24, 38), U(20, 34));
    const c1 = dry > 0.62 ? hsl(46, 38, U(52, 66)) : hsl(U(60, 74), 32, U(38, 52));
    const id = `g${ox}_${oy}_${i}`;
    out += `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient>`;
    out += `<path d="M${x0 - t} ${h} Q ${mx - t * 0.8} ${my} ${x1} ${top} Q ${mx + t * 0.8} ${my} ${x0 + t} ${h}Z" fill="url(#${id})"/>`;
    if (kind === "plume" && i % 4 === 0) for (let k = 0; k < 26; k++) { const s = k / 26, y = top - 6 + s * h * 0.2, xx = x1 - lean * s * 0.24; out += `<ellipse cx="${xx + U(-4, 4) * (0.4 + s)}" cy="${y}" rx="${1.6 + 2.4 * Math.sin(Math.PI * s)}" ry="5" fill="${hsl(38, 34, U(56, 74))}" transform="rotate(${U(-24, 24)} ${xx} ${y})"/>`; }
  }
  return `<svg x="${ox}" y="${oy}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${out}</svg>`;
}

/* colour is carried a little past each edge, so the cut-out has no dark fringe */
async function bleed(svg, w, h, file) {
  const img = await sharp(Buffer.from(svg)).resize(w, h).ensureAlpha().raw().toBuffer();
  const col = Buffer.from(img), has = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) has[i] = img[i * 4 + 3] > 150 ? 1 : 0;
  for (let pass = 0; pass < 14; pass++) {
    const add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (has[i]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (has[j]) { r += col[j * 4]; g += col[j * 4 + 1]; b += col[j * 4 + 2]; n++; } }
      if (n) add.push([i, r / n, g / n, b / n]);
    }
    for (const [i, r, g, b] of add) { col[i * 4] = r; col[i * 4 + 1] = g; col[i * 4 + 2] = b; has[i] = 1; }
  }
  for (let i = 0; i < w * h; i++) { if (!has[i]) { col[i * 4] = 78; col[i * 4 + 1] = 82; col[i * 4 + 2] = 48; } col[i * 4 + 3] = img[i * 4 + 3]; }
  await sharp(col, { raw: { width: w, height: h, channels: 4 } }).png().toFile(path.join(__dirname, "out", "tex", file));
}
(async () => {
  const t = [twig(0, 0, 512), twig(512, 0, 512), twig(0, 512, 512), twig(512, 512, 512)].join("");
  await bleed(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">${t}</svg>`, 1024, 1024, "twigs.png");
  const g = [tuft(0, 0, 512, 512), tuft(512, 0, 512, 512), tuft(0, 512, 512, 512), tuft(512, 512, 512, 512, "plume")].join("");
  await bleed(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">${g}</svg>`, 1024, 1024, "grass.png");
  console.log("drawn");
})();
