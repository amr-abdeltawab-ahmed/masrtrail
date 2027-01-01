import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { normalise as searchable } from "../src/lib/search.ts";
import type { CategoryId, GovernorateId, Place, SearchEntry } from "../src/types.ts";
import { categoryOf, isModernCity } from "./categories.ts";
import { IMAGES_FILE, PLACES_DIR, type Images } from "./import-images.ts";
import { IMPORT_FILE, type Candidate, type ImportData } from "./import-places.ts";
import { cleanText, TEXT_FILE, type Texts } from "./import-text.ts";
import { CACHE_DIR } from "./wikimedia.ts";

const ROOT = path.join(import.meta.dirname, "..");
const PLACES_FILE = path.join(ROOT, "data", "places.json");
const REJECTED_FILE = path.join(CACHE_DIR, "rejected.json");
const SLUGS_FILE = path.join(ROOT, "data", "slugs.json");
const EARTH = "http://www.wikidata.org/entity/Q2";
const LAKE = "Q23397";
const MAX_PRECISION = 0.02;
const DUPLICATE_METRES = 300;
const MIN_TEXT = 120;

/** A place before its text and photo are joined. */
export type StagePlace = Omit<
  Place,
  "slug" | "text" | "shortened" | "image" | "sources" | "importedAt"
> & {
  imageFile?: string;
  sources: {
    wikidata: string;
    wikipediaTitle?: string;
    arwikiTitle?: string;
    commonsCategory?: string;
  };
};

export type Overrides = {
  include: string[];
  exclude: Record<string, string>;
  fields: Record<
    string,
    Partial<
      Pick<StagePlace, "name" | "nameAr" | "governorate" | "category" | "lat" | "lng" | "imageFile">
    >
  >;
};

export type Slugs = Record<string, string>;

export type Report = {
  candidates: number;
  withCoordinates: number;
  accepted: number;
  rejected: Record<string, string[]>;
  governorateSources: Record<"chain" | "polygon" | "override", number>;
  disagreements: string[];
  duplicates: string[];
  failed: string[];
};

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\p{M}'’ʼʻʿʾ`]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function assignSlugs(
  places: { id: string; name: string; governorate: string }[],
  locked: Slugs,
): Slugs {
  const slugs = { ...locked };
  const taken = new Set(Object.values(slugs));
  for (const { id, name, governorate } of places) {
    if (slugs[id]) continue;
    const base = slugify(name) || id.toLowerCase();
    const choices = [base, `${base}-${governorate}`, `${base}-${governorate}-${id.toLowerCase()}`];
    const slug = choices.find((choice) => !taken.has(choice))!;
    slugs[id] = slug;
    taken.add(slug);
  }
  return slugs;
}

type Point = {
  latitude: number;
  longitude: number;
  precision: number | null;
  globe: string;
};

export function coordinateProblem(
  point: Point | undefined,
  coarseAllowed: boolean,
): string | undefined {
  if (!point) return "no coordinates";
  if (point.globe !== EARTH) return "coordinates on another globe";
  const { latitude, longitude, precision } = point;
  if (latitude < 21.9 || latitude > 31.8 || longitude < 24.6 || longitude > 37) {
    return "coordinates outside Egypt";
  }
  if (!coarseAllowed && precision !== null && precision > MAX_PRECISION) {
    return "coordinates too coarse";
  }
}

export function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const x = (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180);
  return 111_320 * Math.hypot(x, a.lat - b.lat);
}

type Named = { id: string; name: string; lat: number; lng: number };

export function findDuplicates(places: (StagePlace | Place)[]): string[] {
  const groups = new Map<string, Named[]>();
  for (const { id, name, lat, lng, sources } of places) {
    const article = "wikipedia" in sources ? sources.wikipedia : sources.wikipediaTitle;
    const place = { id, name, lat, lng };
    const keys = [`name:${slugify(name)}`];
    if (article) keys.push(`article:${article}`);
    for (const key of keys) groups.set(key, [...(groups.get(key) ?? []), place]);
  }
  const found: string[] = [];
  for (const [key, group] of groups) {
    for (const [i, a] of group.entries()) {
      for (const b of group.slice(i + 1)) {
        const distance = metres(a, b);
        if (key.startsWith("article:")) found.push(`${a.id} / ${b.id}: same article (${a.name})`);
        else if (distance <= DUPLICATE_METRES) {
          found.push(`${a.id} / ${b.id}: "${a.name}", ${Math.round(distance)} m apart`);
        }
      }
    }
  }
  return found;
}

export const governorateId = (name: string): GovernorateId => {
  const id = slugify(name.replace(/ Govern(or)?ate$/, "").replace(/^Al /, ""));
  const spelling: Record<string, string> = { matrouh: "matruh", gharbiyya: "gharbia" };
  return spelling[id] ?? id;
};

function inRing(x: number, y: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as [number, number];
    const [xj, yj] = ring[j] as [number, number];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function polygonAt(
  lat: number,
  lng: number,
  boundaries: ImportData["boundaries"],
): GovernorateId | undefined {
  const feature = boundaries.features.find(({ geometry }) => {
    const polygons = (
      geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates
    ) as number[][][][];
    return polygons.some(
      (rings) => rings.filter((ring) => inRing(lng, lat, ring)).length % 2 === 1,
    );
  });
  return feature && governorateId(feature.properties.shapeName);
}

/** Values of the best rank: preferred when there is one, never deprecated. */
function values<T>(candidate: Candidate, property: string): T[] {
  const claims = (candidate.entity.claims?.[property] ?? []).filter(
    (c) => c.rank !== "deprecated" && c.mainsnak.snaktype === "value",
  );
  const preferred = claims.filter((c) => c.rank === "preferred");
  return (preferred.length ? preferred : claims).map((c) => c.mainsnak.datavalue!.value as T);
}

function built(candidate: Candidate): Place["built"] {
  const [value] = values<{ time: string; precision: number }>(candidate, "P571");
  if (!value || value.precision < 6) return undefined;
  const precisions = { 6: "millennium", 7: "century", 8: "decade" } as const;
  return {
    year: Number.parseInt(value.time, 10),
    precision: precisions[value.precision as 6 | 7 | 8] ?? "year",
  };
}

function normalise(
  candidate: Candidate,
  data: ImportData,
  overrides: Overrides,
  report: Report,
): StagePlace | string {
  const { id, entity, roots, fame } = candidate;
  if (overrides.exclude[id]) return "excluded by override";

  const types = values<{ id: string }>(candidate, "P31").map((v) => v.id);
  if (!overrides.include.includes(id) && isModernCity(types)) return "modern city";

  const fields = overrides.fields[id] ?? {};
  const name = fields.name ?? entity.labels?.en?.value;
  if (!name) return "no English name";

  const category: CategoryId | undefined =
    fields.category ??
    (overrides.include.includes(id) && isModernCity(types)
      ? "city"
      : categoryOf([...roots, ...types]));
  if (!category) return "no category";

  const [point] = values<Point>(candidate, "P625");
  const lat = fields.lat ?? point?.latitude;
  const lng = fields.lng ?? point?.longitude;
  if (fields.lat === undefined || fields.lng === undefined) {
    const coarseAllowed = category === "oasis" || category === "reserve" || roots.includes(LAKE);
    const problem = coordinateProblem(point, coarseAllowed);
    if (problem) return problem;
  }

  const chain = (data.chain[id] ?? []).map((g) => governorateId(data.governorates[g]!));
  const polygon = polygonAt(lat!, lng!, data.boundaries);
  const single = chain.length === 1 ? chain[0] : undefined;
  const governorate = fields.governorate ?? single ?? polygon;
  if (!governorate) return "no governorate";
  report.governorateSources[fields.governorate ? "override" : single ? "chain" : "polygon"]++;
  if (!fields.governorate && polygon && chain.length && single !== polygon) {
    report.disagreements.push(
      `${id} ${name}: chain ${chain.join(" + ")}, polygon ${polygon}, used ${governorate}`,
    );
  }

  const label = (property: string) => {
    const [value] = values<{ id: string }>(candidate, property);
    return value && data.labels[value.id];
  };
  // A name replaced by an override stays searchable.
  const label_en = entity.labels?.en?.value;
  const aliases = [
    ...new Set([
      ...(label_en && label_en !== name ? [label_en] : []),
      ...["en", "ar"].flatMap((l) => (entity.aliases?.[l] ?? []).map((a) => a.value)),
    ]),
  ].filter((alias) => alias !== name);

  return {
    id,
    name,
    nameAr: fields.nameAr ?? entity.labels?.ar?.value,
    aliases: aliases.length ? aliases : undefined,
    summary: entity.descriptions?.en?.value,
    category,
    governorate,
    lat: Number(lat!.toFixed(6)),
    lng: Number(lng!.toFixed(6)),
    built: built(candidate),
    culture: label("P2596"),
    period: label("P2348"),
    website: values<string>(candidate, "P856")[0],
    fame,
    imageFile: fields.imageFile ?? values<string>(candidate, "P18")[0],
    sources: {
      wikidata: `https://www.wikidata.org/wiki/${id}`,
      wikipediaTitle: entity.sitelinks?.enwiki?.title,
      arwikiTitle: entity.sitelinks?.arwiki?.title,
      commonsCategory: values<string>(candidate, "P373")[0],
    },
  };
}

export function buildPlaces(
  data: ImportData,
  overrides: Overrides,
): { places: StagePlace[]; report: Report } {
  const report: Report = {
    candidates: data.candidates.length,
    withCoordinates: data.candidates.filter((c) => values(c, "P625").length).length,
    accepted: 0,
    rejected: {},
    governorateSources: { chain: 0, polygon: 0, override: 0 },
    disagreements: [],
    duplicates: [],
    failed: [...data.failed],
  };

  const places: StagePlace[] = [];
  for (const candidate of data.candidates) {
    try {
      const result = normalise(candidate, data, overrides, report);
      if (typeof result === "string") {
        (report.rejected[result] ??= []).push(
          `${candidate.id} ${candidate.entity.labels?.en?.value ?? ""}`,
        );
      } else places.push(result);
    } catch (error) {
      console.warn(`${candidate.id} failed: ${(error as Error).message}`);
      report.failed.push(candidate.id);
    }
  }
  places.sort((a, b) => byNumber(a.id, b.id));
  return { places, report };
}

const byNumber = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1));

/** Joins texts and images and applies the publishing rules. */
export function publish(
  stage: StagePlace[],
  texts: Texts,
  images: Images,
  previous: Place[],
  lockedSlugs: Slugs,
  excluded: Overrides["exclude"],
  failed: string[],
  today: string,
): { places: Place[]; slugs: Slugs; rejected: Record<string, string[]>; keptPrevious: string[] } {
  const rejected: Record<string, string[]> = {};
  const failures = new Set(failed);
  const ready: Omit<Place, "slug" | "importedAt">[] = [];

  for (const record of stage) {
    const { imageFile, sources, ...facts } = record;
    const reject = (reason: string) => (rejected[reason] ??= []).push(`${facts.id} ${facts.name}`);
    if (failures.has(facts.id)) continue;
    const article = texts.en[facts.id];
    if (!sources.wikipediaTitle) reject("no English article");
    else if (!article) reject("no introduction");
    else {
      const { text, shortened } = cleanText(article.text);
      const image = images.records[facts.id];
      if (text.length < MIN_TEXT) reject(`introduction under ${MIN_TEXT} characters`);
      else if (images.rejected[facts.id]) reject(`image: ${images.rejected[facts.id]}`);
      else if (!image) reject("no image");
      else if (image.wanted !== (imageFile ?? "")) reject("image not imported yet");
      else {
        const { width, height, color, author, license, licenseUrl, sourceUrl } = image;
        ready.push({
          ...facts,
          text,
          shortened: shortened || undefined,
          image: {
            file: facts.id,
            width,
            height,
            color,
            author,
            license,
            licenseUrl,
            sourceUrl,
          },
          sources: {
            wikidata: sources.wikidata,
            wikipedia: article.url,
            revision: article.revision,
            commonsCategory: sources.commonsCategory,
          },
        });
      }
    }
  }

  const before = new Map(previous.map((p) => [p.id, p]));
  const keptPrevious = [...failures].filter((id) => before.has(id) && !excluded[id]);
  const all = [...ready, ...keptPrevious.map((id) => before.get(id)!)];

  // Only published places hold a slug; the better known get the plain one.
  const locked = Object.fromEntries(
    all.flatMap(({ id }) => (lockedSlugs[id] ? [[id, lockedSlugs[id]]] : [])),
  );
  const slugs = assignSlugs(
    [...all].sort((a, b) => b.fame - a.fame || byNumber(a.id, b.id)),
    locked,
  );

  const places = all
    .map((record) => {
      const old = before.get(record.id);
      if (keptPrevious.includes(record.id)) return old!;
      const { id, ...rest } = record;
      // A round trip drops the undefined keys, so that old and new compare and print alike.
      const place = JSON.parse(
        JSON.stringify({ id, slug: slugs[id], ...rest, importedAt: old?.importedAt ?? today }),
      ) as Place;
      if (old && JSON.stringify(old) !== JSON.stringify(place)) place.importedAt = today;
      return place;
    })
    .sort((a, b) => byNumber(a.id, b.id));

  return {
    places,
    slugs: Object.fromEntries(Object.entries(slugs).sort(([a], [b]) => byNumber(a, b))),
    rejected,
    keptPrevious,
  };
}

/** Aliases that can find something the names cannot: search matches any part of a name. */
export function usefulAliases({ name, nameAr, aliases }: Place): string[] | undefined {
  const known = [name, nameAr ?? ""].map(searchable);
  const useful = [...(aliases ?? [])]
    .sort((a, b) => b.length - a.length)
    .filter((alias) => {
      const text = searchable(alias);
      if (!text || known.some((k) => k.includes(text))) return false;
      known.push(text);
      return true;
    });
  return useful.length ? useful : undefined;
}

const metres10 = (degrees: number) => Math.round(degrees * 1e4) / 1e4;

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Similar entries stand together, which makes the compressed file smaller. */
export const searchIndex = (places: Place[]): SearchEntry[] =>
  places
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      nameAr: p.nameAr,
      aliases: usefulAliases(p),
      category: p.category,
      governorate: p.governorate,
      lat: metres10(p.lat),
      lng: metres10(p.lng),
      fame: p.fame,
    }))
    .sort((a, b) => compare(a.category, b.category) || compare(a.slug, b.slug));

/** Places whose photo may show a building still under the architect's rights. */
export function modernBuildings(places: Place[]): Place[] {
  const buildings = new Set<CategoryId>([
    "church",
    "fortress",
    "market",
    "monument",
    "mosque",
    "museum",
    "palace",
    "synagogue",
  ]);
  const recent =
    /\b(?:built|constructed|completed|opened|inaugurated|erected|designed)\b[^.]{0,60}?\b(?:19[0-9][1-9]|19[1-9]0|20[0-2]\d)\b/;
  return places
    .filter((p) =>
      p.built ? p.built.year > 1900 : buildings.has(p.category) && recent.test(p.text),
    )
    .sort((a, b) => b.fame - a.fame || byNumber(a.id, b.id));
}

export function refusal(
  report: Pick<Report, "candidates" | "accepted" | "failed">,
  previousTotal: number,
): string | undefined {
  if (report.failed.length > report.candidates * 0.05) {
    return `${report.failed.length} of ${report.candidates} records failed (limit 5%)`;
  }
  if (report.accepted < previousTotal * 0.9) {
    return `total fell from ${previousTotal} to ${report.accepted} (limit 10%)`;
  }
}

async function readJson<T>(file: string, fallback?: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (error) {
    if (fallback !== undefined && (error as NodeJS.ErrnoException).code === "ENOENT") {
      return fallback;
    }
    throw error;
  }
}

async function writeText(file: string, content: string) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(`${file}.tmp`, content);
  await rename(`${file}.tmp`, file);
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

const readOverrides = () => readJson<Overrides>(path.join(ROOT, "data", "overrides.json"));

export async function loadStage() {
  return buildPlaces(await readJson<ImportData>(IMPORT_FILE), await readOverrides());
}

const DATA_LICENCE = `# Licences of the data

The code of this project and its data are licensed separately. The data is **not** covered by the
licence of the code.

| Material | Where | Licence |
|---|---|---|
| Facts from Wikidata (names, coordinates, classes, dates) | \`places.json\`, \`../public/search-index.json\` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Introductions from Wikipedia (\`text\`) | \`places.json\` | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each record links to its article and names the revision. Phonetic strings and empty brackets were removed; records with \`shortened\` were cut |
| Photos from Wikimedia Commons | \`../public/places/\` | Per file: see \`image.license\`, \`image.licenseUrl\`, \`image.author\` and \`image.sourceUrl\` of the record. Resized and converted to AVIF |
| Governorates of places without one in Wikidata | \`places.json\` | Decided with [geoBoundaries](https://www.geoboundaries.org/) polygons, [ODbL](https://opendatacommons.org/licenses/odbl/) |

Anyone who reuses the introductions must credit them and share them under CC BY-SA 4.0. Anyone who
reuses a photo must follow the licence of that file.
`;

function printReport(report: Report, places: Place[]) {
  const count = (key: (p: Place) => string) => {
    const counts: Record<string, number> = {};
    for (const place of places) counts[key(place)] = (counts[key(place)] ?? 0) + 1;
    return Object.entries(counts)
      .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
      .map(([k, n]) => `${k} ${n}`)
      .join(", ");
  };
  const list = (title: string, lines: string[]) =>
    console.log(`\n${title}: ${lines.length}${lines.map((l) => `\n  ${l}`).join("")}`);

  console.log(`Candidates: ${report.candidates}, with coordinates: ${report.withCoordinates}`);
  console.log(
    `Published: ${places.length}, shortened texts: ${places.filter((p) => p.shortened).length}`,
  );
  console.log(`  categories: ${count((p) => p.category)}`);
  console.log(`  governorates: ${count((p) => p.governorate)}`);
  console.log("\nRejected by reason (IDs in .cache/rejected.json):");
  for (const [reason, ids] of Object.entries(report.rejected).sort()) {
    console.log(`  ${reason}: ${ids.length}`);
  }
  const { chain, polygon, override } = report.governorateSources;
  console.log(`\nGovernorate source: chain ${chain}, polygon ${polygon}, override ${override}`);
  list("Governorate disagreements", report.disagreements);
  list("Duplicates for review", report.duplicates);
  list("Failed", report.failed);

  const shared = new Map<string, string[]>();
  for (const { id, name, image } of places) {
    shared.set(image.sourceUrl, [...(shared.get(image.sourceUrl) ?? []), `${id} ${name}`]);
  }
  list(
    "Images used by several places",
    [...shared.values()].filter((ids) => ids.length > 1).map((ids) => ids.join("; ")),
  );
  list(
    "Buildings from after 1900, photo rights to review (best known first)",
    modernBuildings(places).map((p) => `${p.id} ${p.name} (${p.built?.year ?? "year from text"})`),
  );
}

async function main() {
  const { places: stage, report } = await loadStage();
  const overrides = await readOverrides();
  const texts = await readJson<Texts>(TEXT_FILE);
  const images = await readJson<Images>(IMAGES_FILE);
  const previous = await readJson<Place[]>(PLACES_FILE, []);
  report.failed = [...new Set([...report.failed, ...texts.failed, ...images.failed])];

  const { places, slugs, rejected, keptPrevious } = publish(
    stage,
    texts,
    images,
    previous,
    await readJson<Slugs>(SLUGS_FILE, {}),
    overrides.exclude,
    report.failed,
    new Date().toISOString().slice(0, 10),
  );
  Object.assign(report.rejected, rejected);
  report.accepted = places.length;
  report.duplicates = findDuplicates(places);
  printReport(report, places);
  console.log(`Kept from the previous run: ${keptPrevious.length}`);
  await writeText(REJECTED_FILE, json(report.rejected));

  const reason = refusal(report, previous.length);
  if (reason) {
    console.error(`\nNothing written: ${reason}.`);
    process.exitCode = 1;
    return;
  }
  await writeText(PLACES_FILE, json(places));
  await writeText(SLUGS_FILE, json(slugs));
  await writeText(
    path.join(ROOT, "public", "search-index.json"),
    JSON.stringify(searchIndex(places)),
  );
  await writeText(path.join(ROOT, "data", "LICENSE.md"), DATA_LICENCE);

  const used = new Set(places.flatMap((p) => [480, 960].map((w) => `${p.image.file}-${w}.avif`)));
  for (const file of await readdir(PLACES_DIR)) {
    if (/^Q\d+-(480|960)\.avif(\.tmp)?$/.test(file) && !used.has(file)) {
      await rm(path.join(PLACES_DIR, file));
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
