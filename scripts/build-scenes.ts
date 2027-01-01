import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.join(import.meta.dirname, "..");
const SOURCES = path.join(ROOT, ".cache", "scenes");
const OUT = path.join(ROOT, "public", "scenes");
const WIDTHS = [800, 1920];
const MAX_BYTES = 350_000;

// Scene name to source photo number.
const SCENES = {
  dunes: "01",
  columns: "02",
  mashrabiya: "03",
  reef: "04",
  nubia: "05",
  "dunes-giza": "06",
  "gem-hitan": "07",
  "gem-siwa": "08",
  "gem-cath": "09",
  "gem-fayoum": "10",
  "gem-quseir": "11",
  "gem-kharga": "12",
  dusk: "13",
};

await mkdir(OUT, { recursive: true });
for (const [name, number] of Object.entries(SCENES)) {
  const input = path.join(SOURCES, `${number}.jpg`);
  const image = () => sharp(input).rotate().toColourspace("srgb");
  const source = (await sharp(input).metadata()).width;
  const sizes: string[] = [];
  for (const wanted of WIDTHS) {
    const width = Math.min(wanted, source);
    const file = path.join(OUT, `${name}-${width}.avif`);
    let quality = 50;
    let bytes;
    do {
      await image().resize({ width, withoutEnlargement: true }).avif({ quality }).toFile(file);
      bytes = (await stat(file)).size;
      quality -= 6;
    } while (bytes > MAX_BYTES && quality >= 26);
    sizes.push(`${width}: ${Math.round(bytes / 1000)} KB q${quality + 6}`);
  }
  const { channels } = await image().stats();
  const color = channels
    .slice(0, 3)
    .map((c) => Math.round(c.mean).toString(16).padStart(2, "0"))
    .join("");
  console.log(`${name} #${color.toUpperCase()} ${sizes.join(", ")}`);
}
