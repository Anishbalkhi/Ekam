// Shrinks the finished pictures into public/house.  node model/pack.cjs
const sharp = require("sharp"), fs = require("fs"), path = require("path");
const from = path.join(__dirname, "out", "tex"), to = path.join(__dirname, "..", "public", "house");
fs.mkdirSync(to, { recursive: true });
const jobs = [];
const add = (name, size, quality, extra = {}) => { const f = path.join(from, name + ".png"); if (fs.existsSync(f)) jobs.push(sharp(f).resize(size ? { width: size, withoutEnlargement: true } : undefined).webp({ quality, effort: 5, smartSubsample: true, ...extra }).toFile(path.join(to, name + ".webp")).then((i) => [name, Math.round(i.size / 1024)])); };
add("oak_floor_c", 2048, 82); add("oak_floor_n", 1024, 80); add("oak_floor_r", 1024, 60);
for (const n of ["oak", "clad", "deck"]) { add(n + "_c", 1024, 80); add(n + "_n", 1024, 78); }
for (const n of ["plaster", "slate", "rug", "linen"]) { add(n + "_c", 1024, 80); add(n + "_n", n === "rug" ? 768 : 512, 72); }
add("gravel_c", 768, 74);
add("stone_c", 1024, 78); add("ground_c", 1024, 78); add("art_c", 1024, 84); add("drawing_c", 1024, 84);
add("twigs", 1024, 82, { alphaQuality: 90 }); add("grass", 1024, 82, { alphaQuality: 90 });
for (const n of ["in", "out", "goods", "ground"]) add("light_" + n, 0, 92);
add("strip_front", 4096, 84); add("strip_rest", 4096, 80); add("dome", 1024, 82);
Promise.all(jobs).then((r) => { console.log(r.map((x) => x.join(" ")).join(", ")); console.log("total KB", r.reduce((s, x) => s + x[1], 0)); });
