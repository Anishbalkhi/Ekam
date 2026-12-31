/* Turns model/out/tex/tw_*.png (and the leaf atlas) into the small webp pictures the page loads from public/tower/.
   node model/towerpack.cjs   (run from the Ekam folder, after model/towertex.py and model/towerbake.py) */
const sharp = require("sharp");
const path = require("path");
const IN = path.join(__dirname, "out", "tex");
const OUT = path.join(__dirname, "..", "public", "tower");
const JOBS = [
  // [source, served name, longest side, quality, keep alpha]
  ["tw_plaster_c", "plaster", 1024, 80],
  ["tw_stone_c", "stone", 1024, 80],
  ["tw_paver_c", "paver", 1024, 78],
  ["tw_asphalt_c", "asphalt", 1024, 74],
  ["tw_lawn_c", "lawn", 1024, 74],
  ["tw_roof_c", "roof", 512, 76],
  ["tw_solar_c", "solar", 512, 78],
  ["tw_scrub_c", "scrub", 1024, 72],
  ["tw_city_c", "city", 1024, 74],
  ["tw_city_e", "city_e", 512, 80],
  ["tw_frond", "frond", 512, 82, true],
  ["twigs", "twigs", 1024, 82, true],
  ["tw_light_tower", "light_tower", 4096, 84],
  ["tw_light_site", "light_site", 4096, 80],
  ["tw_light_cars", "light_cars", 1024, 84],
];
(async () => {
  let total = 0;
  for (const [src, name, size, q, alpha] of JOBS) {
    const img = sharp(path.join(IN, src + ".png")).resize(size, size, { fit: "inside", withoutEnlargement: true });
    const info = await (alpha ? img : img.removeAlpha()).webp({ quality: q, alphaQuality: 90, effort: 5 }).toFile(path.join(OUT, name + ".webp"));
    total += info.size;
    console.log(name.padEnd(12), `${info.width}x${info.height}`, Math.round(info.size / 1024) + " KB");
  }
  console.log("all", Math.round(total / 1024) + " KB");
})();
