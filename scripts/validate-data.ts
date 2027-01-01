import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import type { Place } from "../src/types.ts";
import { CLASSES } from "./categories.ts";
import { licenceAllowed } from "./import-images.ts";

const ROOT = path.join(import.meta.dirname, "..");
const MAX_IMAGE_BYTES = 90 * 1024 * 1024;
const MAX_INDEX_GZIP_BYTES = 40 * 1024;
const CATEGORIES = new Set<string>(["city", ...CLASSES.flatMap((c) => c.category ?? [])]);

export function checkPlaces(places: Place[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const place of places) {
    const report = (problem: string) => problems.push(`${place.id}: ${problem}`);
    for (const key of [
      "id",
      "slug",
      "name",
      "governorate",
      "category",
      "text",
      "importedAt",
    ] as const) {
      if (!place[key]) report(`missing ${key}`);
    }
    if (ids.has(place.id)) report("ID used twice");
    if (slugs.has(place.slug)) report(`slug "${place.slug}" used twice`);
    ids.add(place.id);
    slugs.add(place.slug);
    if (!CATEGORIES.has(place.category)) report(`unknown category "${place.category}"`);
    if (!(place.lat >= 21.9 && place.lat <= 31.8 && place.lng >= 24.6 && place.lng <= 37)) {
      report("coordinates outside Egypt");
    }
    if ((place.text?.length ?? 0) < 120) report("introduction under 120 characters");
    if (!place.sources?.wikidata || !place.sources.wikipedia || !place.sources.revision) {
      report("missing source");
    }
    const image = place.image;
    if (place.fame === undefined) report("missing fame");
    if (!image?.file || !image.sourceUrl) {
      report("missing image or its source link");
      continue;
    }
    if (!licenceAllowed(image.license ?? "")) report(`licence "${image.license}" not allowed`);
    if (/^cc by/i.test(image.license ?? "") && (!image.author || !image.licenseUrl)) {
      report("missing author or licence link");
    }
    if (!(image.width > 0 && image.height > 0 && /^#[0-9a-f]{6}$/.test(image.color))) {
      report("missing image size or colour");
    }
  }
  return problems;
}

/** Expects `image.file` to be the base name of `public/places/<file>-<width>.avif`. */
async function checkFiles(places: Place[]): Promise<string[]> {
  const problems: string[] = [];
  const folder = path.join(ROOT, "public", "places");
  const present = new Set(await readdir(folder).catch(() => []));
  const used = new Set<string>();
  for (const { id, image } of places) {
    if (!image?.file) continue;
    for (const width of [480, 960]) {
      const file = `${image.file}-${width}.avif`;
      if (!present.has(file)) problems.push(`${id}: ${file} does not exist`);
      used.add(file);
    }
    used.add(`${image.file}-1920.avif`);
  }
  let bytes = 0;
  for (const file of present) {
    if (!used.has(file)) problems.push(`unused image ${file}`);
    bytes += (await stat(path.join(folder, file))).size;
  }
  if (bytes > MAX_IMAGE_BYTES) problems.push(`images take ${bytes} bytes, over 90 MB`);

  const index = await readFile(path.join(ROOT, "public", "search-index.json")).catch(() => null);
  if (!index) problems.push("public/search-index.json does not exist");
  else {
    const listed = (JSON.parse(index.toString()) as { id: string; slug: string }[]).map(
      (e) => `${e.id} ${e.slug}`,
    );
    const expected = places.map((p) => `${p.id} ${p.slug}`);
    if (listed.sort().join() !== expected.sort().join()) {
      problems.push("search index does not match data/places.json");
    }
    const size = gzipSync(index).length;
    console.log(`Images: ${(bytes / 1024 / 1024).toFixed(1)} MB, index: ${size} bytes gzip.`);
    if (size > MAX_INDEX_GZIP_BYTES) problems.push("search index is over 40 KB gzip");
  }
  return problems;
}

async function main() {
  let json: string;
  try {
    json = await readFile(path.join(ROOT, "data", "places.json"), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    console.log("data/places.json does not exist yet: nothing to validate.");
    return;
  }
  const places = JSON.parse(json) as Place[];
  const problems = [...checkPlaces(places), ...(await checkFiles(places))];
  for (const problem of problems) console.error(problem);
  console.log(`${places.length} places checked, ${problems.length} problems.`);
  if (problems.length) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
