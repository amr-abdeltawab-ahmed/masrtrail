import { createHash } from "node:crypto";
import { access, mkdir, readFile, rename, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import type { Place } from "../src/types.ts";
import { loadStage } from "./build-data.ts";
import { cleanText, TEXT_FILE, type Texts } from "./import-text.ts";
import { CACHE_DIR, createClient, type Client } from "./wikimedia.ts";

export const IMAGES_FILE = path.join(CACHE_DIR, "images.json");
export const PLACES_DIR = path.join(import.meta.dirname, "..", "public", "places");
const DOWNLOADS = path.join(CACHE_DIR, "images");
const API = "https://commons.wikimedia.org/w/api.php";
const WIDTHS = [480, 960];
const MIN_WIDTH = 500;
const MAX_WIDTH = 960;
const MAX_AUTHOR = 100;
const LICENSES =
  /^(public domain|cc0( 1\.0)?|cc by(-sa)?( \d\.\d(,\d\.\d)*)?( [a-z]{2,3})?|no restrictions|copyrighted free use)$/i;

export const licenceAllowed = (name: string) => LICENSES.test(name.trim());

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function cleanAuthor(html: string): string | undefined {
  const text = html
    .replace(/<(\w+)[^>]*display:\s*none[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/?(?:br|p|div|li|tr|td)\b[^>]*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?)?(\w+);/g, (match, numeric: string | undefined, body: string) => {
      if (!numeric) return ENTITIES[body] ?? match;
      const code = Number.parseInt(body, numeric === "#" ? 10 : 16);
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(/\s+/g, " ")
    .trim();
  if (!text || /^(unknown( author)?|anonymous|n\/a)$/i.test(text)) return undefined;
  if (text.length <= MAX_AUTHOR) return text;
  return `${text.slice(0, text.lastIndexOf(" ", MAX_AUTHOR) || MAX_AUTHOR)}…`;
}

export type ImageInfo = {
  url: string;
  thumburl?: string;
  descriptionurl: string;
  width: number;
  mime: string;
  extmetadata?: Record<string, { value: string | number }>;
};

type Credit = Pick<Place["image"], "author" | "license" | "licenseUrl" | "sourceUrl">;

/** The credit and the file to fetch, or the reason why the image cannot be used. */
export function judgeImage(info: ImageInfo): (Credit & { download: string }) | string {
  const meta = (key: string) => String(info.extmetadata?.[key]?.value ?? "").trim();
  if (!["image/jpeg", "image/png", "image/tiff"].includes(info.mime)) {
    return `file type ${info.mime}`;
  }
  if (info.width < MIN_WIDTH) return `narrower than ${MIN_WIDTH} px`;
  const license = meta("LicenseShortName");
  if (!licenceAllowed(license)) return `licence not allowed (${license || "none"})`;
  const author = cleanAuthor(meta("Artist"));
  const licenseUrl = meta("LicenseUrl") || undefined;
  const isCc = /^cc by/i.test(license);
  if (!author && (isCc || meta("AttributionRequired") === "true")) return "author missing";
  if (isCc && !licenseUrl) return "licence link missing";
  // Never an original larger than the thumbnail. A TIFF needs the rendered thumbnail in any case.
  const original = info.width <= MAX_WIDTH && info.mime !== "image/tiff";
  return {
    author,
    license,
    licenseUrl,
    sourceUrl: info.descriptionurl,
    download: original ? info.url : info.thumburl!,
  };
}

export type ImageRecord = Credit & {
  wanted: string; // the Wikidata or override file asked for, "" when there is none
  source: string; // the file used
  width: number;
  height: number;
  color: string;
};
export type Images = {
  records: Record<string, ImageRecord>;
  rejected: Record<string, string>;
  failed: string[];
};

/** `article` is the title whose lead photo stands in when Wikidata's file is missing or unusable. */
type Wanted = { id: string; wanted: string; file: string; article?: string };
type Fetched = Wanted & Credit & { path: string };
type Answer = {
  query: {
    normalized?: { from: string; to: string }[];
    pages: { title: string; imageinfo?: ImageInfo[] }[];
  };
};

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false,
  );

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

async function metadata(client: Client, wanted: Wanted[], images: Images) {
  const judged = new Map<string, Credit & { download: string }>();
  const files = [...new Set(wanted.map((w) => w.file))].sort();
  for (let i = 0; i < files.length; i += 50) {
    const batch = files.slice(i, i + 50);
    const affected = () => wanted.filter((w) => batch.includes(w.file));
    try {
      const { query } = await client.getJson<Answer>(API, {
        form: {
          action: "query",
          format: "json",
          formatversion: "2",
          prop: "imageinfo",
          iiprop: "url|size|mime|extmetadata",
          iiurlwidth: String(MAX_WIDTH),
          iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|AttributionRequired",
          titles: batch.map((file) => `File:${file}`).join("|"),
        },
      });
      for (const { id, file } of affected()) {
        const asked = `File:${file}`;
        const title = query.normalized?.find((n) => n.from === asked)?.to ?? asked;
        const info = query.pages.find((p) => p.title === title)?.imageinfo?.[0];
        const result = info ? judgeImage(info) : "file not found on Commons";
        if (typeof result === "string") images.rejected[id] = result;
        else judged.set(file, result);
      }
    } catch (error) {
      console.warn(`Metadata batch failed: ${(error as Error).message}`);
      images.failed.push(...affected().map((w) => w.id));
    }
  }
  return judged;
}

// Lead images of articles are often maps or plans; those are not photos of the place.
const NOT_A_PHOTO = /\b(map|plan|locator|location|layout|diagram|logo|flag|hieroglyphs?)\b/i;

async function leadImages(client: Client, wanted: Wanted[]): Promise<Wanted[]> {
  const found: Wanted[] = [];
  for (let i = 0; i < wanted.length; i += 50) {
    const batch = wanted.slice(i, i + 50);
    try {
      const { query } = await client.getJson<{
        query: { pages: { title: string; pageimage?: string }[] };
      }>("https://en.wikipedia.org/w/api.php", {
        form: {
          action: "query",
          format: "json",
          formatversion: "2",
          prop: "pageimages",
          piprop: "name",
          pilimit: "50",
          titles: batch.map((w) => w.article!).join("|"),
        },
      });
      for (const place of batch) {
        const name = query.pages.find((p) => p.title === place.article)?.pageimage;
        const file = name?.replaceAll("_", " ");
        if (
          file &&
          file !== place.file &&
          /\.(jpe?g|tiff?)$/i.test(file) &&
          !NOT_A_PHOTO.test(file)
        ) {
          found.push({ ...place, file });
        }
      }
    } catch (error) {
      console.warn(`Lead image batch failed: ${(error as Error).message}`);
    }
  }
  return found;
}

async function fetchImages(
  wanted: Wanted[],
  images: Images,
  { refresh, cachedOnly }: { refresh: boolean; cachedOnly: boolean },
): Promise<Fetched[]> {
  const api = createClient({ refresh });
  const judged = await metadata(
    api,
    wanted.filter((w) => w.file),
    images,
  );
  const without = wanted.filter((w) => w.article && !judged.has(w.file));
  const stand = await leadImages(api, without);
  const rejected: Record<string, string> = {};
  for (const [file, credit] of await metadata(api, stand, { ...images, rejected })) {
    judged.set(file, credit);
  }
  // The reason reported stays the one for Wikidata's file.
  const files = new Map(wanted.map((w) => [w.id, w.file]));
  for (const { id, file } of stand) {
    if (judged.has(file)) {
      files.set(id, file);
      delete images.rejected[id];
    }
  }
  console.log(`Lead image of the article used: ${stand.filter((w) => judged.has(w.file)).length}`);
  // The image server refuses fast clients.
  const server = createClient({ refresh, maxAtOnce: 2, pauseMs: 700, tries: 8 });
  let done = 0;
  const results = await Promise.all(
    wanted.map(async ({ id, wanted: asked }) => {
      const file = files.get(id)!;
      const found = judged.get(file);
      if (!found) return undefined;
      const { download, ...credit } = found;
      const target = path.join(DOWNLOADS, createHash("sha256").update(download).digest("hex"));
      if (cachedOnly && !(await exists(target))) {
        images.failed.push(id);
        return undefined;
      }
      try {
        await server.download(download, target);
      } catch (error) {
        console.warn(`${id} download failed: ${(error as Error).message}`);
        images.failed.push(id);
        return undefined;
      }
      if (++done % 50 === 0) console.log(`Downloaded ${done}`);
      return { id, wanted: asked, file, ...credit, path: target };
    }),
  );
  console.log(
    `Downloads: ${server.stats.network} requests (${server.stats.retries} retries), ` +
      `${server.stats.cached} already there`,
  );
  return results.filter((r) => r !== undefined);
}

const MAX_PHOTO_BYTES = 80 * 1024;

async function encode(source: Fetched, previous: ImageRecord | undefined): Promise<ImageRecord> {
  const { id, wanted, file, path: input, author, license, licenseUrl, sourceUrl } = source;
  const credit = { author, license, licenseUrl, sourceUrl };
  const outputs = WIDTHS.map((width) => path.join(PLACES_DIR, `${id}-${width}.avif`));
  const within = async (output: string) => {
    const size = await stat(output).then(
      (s) => s.size,
      () => Infinity,
    );
    return size <= MAX_PHOTO_BYTES;
  };
  if (previous?.source === file && (await Promise.all(outputs.map(within))).every(Boolean)) {
    const { width, height, color } = previous;
    return { wanted, source: file, width, height, color, ...credit };
  }
  const image = () =>
    sharp(input).rotate().flatten({ background: "#ffffff" }).toColourspace("srgb");
  let size = { width: 0, height: 0 };
  for (const [i, width] of WIDTHS.entries()) {
    const save = (quality: number) =>
      image()
        .resize({ width, withoutEnlargement: true })
        .avif({ quality })
        .toFile(`${outputs[i]}.tmp`);
    let info = await save(50);
    // A detailed photo at the usual quality is too heavy to appear quickly on a phone
    if (info.size > MAX_PHOTO_BYTES) info = await save(40);
    await rename(`${outputs[i]}.tmp`, outputs[i]!);
    size = { width: info.width, height: info.height };
  }
  const small = await image().resize({ width: 64 }).raw().toBuffer({ resolveWithObject: true });
  const sum = [0, 0, 0];
  for (let p = 0; p < small.data.length; p++) sum[p % small.info.channels]! += small.data[p]!;
  const pixels = small.info.width * small.info.height;
  const color = `#${sum
    .map((s) =>
      Math.round(s / pixels)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
  return { wanted, source: file, ...size, color, ...credit };
}

async function main() {
  const flags = process.argv.slice(2);
  const { places } = await loadStage();
  const texts = JSON.parse(await readFile(TEXT_FILE, "utf8")) as Texts;
  const wanted = places.flatMap(({ id, imageFile }) => {
    const article = texts.en[id];
    if (!article || cleanText(article.text).text.length < 120) return [];
    // An override of "" asks for no photo at all.
    const lead = imageFile === "" ? undefined : article.title;
    return [{ id, wanted: imageFile ?? "", file: imageFile ?? "", article: lead }];
  });
  console.log(`Images wanted: ${wanted.length}`);

  const images: Images = { records: {}, rejected: {}, failed: [] };
  const previous = await readJson<Images>(IMAGES_FILE, images);
  await mkdir(DOWNLOADS, { recursive: true });
  await mkdir(PLACES_DIR, { recursive: true });
  const fetched = await fetchImages(wanted, images, {
    refresh: flags.includes("--refresh"),
    // Leaves out photos not downloaded yet, for a build while the image server refuses us.
    cachedOnly: flags.includes("--cached-only"),
  });
  // Downloading and encoding can be run apart, so that only the second waits for a free slot.
  if (flags.includes("--download-only")) return;

  sharp.concurrency(2);
  let next = 0;
  let done = 0;
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      for (let source = fetched[next++]; source; source = fetched[next++]) {
        try {
          images.records[source.id] = await encode(source, previous.records[source.id]);
        } catch (error) {
          console.warn(`${source.id} encoding failed: ${(error as Error).message}`);
          images.failed.push(source.id);
        }
        if (++done % 50 === 0) console.log(`Encoded ${done} of ${fetched.length}`);
      }
    }),
  );
  images.failed.sort();
  await writeFile(IMAGES_FILE, JSON.stringify(images));
  console.log(
    `Images: ${Object.keys(images.records).length} ready, ` +
      `${Object.keys(images.rejected).length} rejected, ${images.failed.length} failed`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
