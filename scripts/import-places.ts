import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CLASSES, labelMismatches } from "./categories.ts";
import { CACHE_DIR, createClient, type Client } from "./wikimedia.ts";

const SPARQL = "https://query-next.wikidata.org/sparql";
const API = "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json";
const BOUNDARIES = "https://www.geoboundaries.org/api/current/gbOpen/EGY/ADM1/";
const ABOLISHED_GOVERNORATE = "Q328134";
const CLAIMS = ["P18", "P31", "P131", "P373", "P571", "P625", "P856", "P2348", "P2596"];
const PREFIXES = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX schema: <http://schema.org/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
`;

export type Claim = {
  rank: "preferred" | "normal" | "deprecated";
  mainsnak: { snaktype: string; datavalue?: { value: unknown } };
};

export type Entity = {
  id: string;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  aliases?: Record<string, { value: string }[]>;
  claims?: Record<string, Claim[]>;
  sitelinks?: Record<string, { title: string }>;
};

export type Candidate = { id: string; roots: string[]; fame: number; entity: Entity };

export type ImportData = {
  candidates: Candidate[];
  failed: string[];
  governorates: Record<string, string>;
  chain: Record<string, string[]>;
  labels: Record<string, string>;
  boundaries: {
    features: {
      properties: { shapeName: string };
      geometry: { type: string; coordinates: unknown };
    }[];
  };
};

export const IMPORT_FILE = path.join(CACHE_DIR, "import.json");

const byNumber = (a: string, b: string) => Number(a.slice(1)) - Number(b.slice(1));
const idOf = (uri: string) => uri.slice(uri.lastIndexOf("/") + 1);

type Binding = Record<string, { value: string }>;

async function sparql(client: Client, query: string): Promise<Binding[]> {
  const answer = await client.getJson<{ results: { bindings: Binding[] } }>(SPARQL, {
    form: { query: PREFIXES + query },
  });
  return answer.results.bindings;
}

async function entities(
  client: Client,
  ids: string[],
  params: string,
): Promise<{ found: Map<string, Entity>; failed: string[] }> {
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += 50) batches.push(ids.slice(i, i + 50));
  const found = new Map<string, Entity>();
  const failed: string[] = [];
  await Promise.all(
    batches.map(async (batch) => {
      try {
        const answer = await client.getJson<{ entities: Record<string, Entity> }>(
          `${API}&${params}&ids=${batch.join("|")}`,
        );
        // A redirected ID comes back under its target, so look it up by the ID we asked for.
        for (const id of batch) {
          const entity = answer.entities[id];
          if (entity && !("missing" in entity)) found.set(id, entity);
          else failed.push(id);
        }
      } catch (error) {
        console.warn(`Entity batch failed: ${(error as Error).message}`);
        failed.push(...batch);
      }
    }),
  );
  return { found, failed };
}

function itemValues(entity: Entity, property: string): string[] {
  return (entity.claims?.[property] ?? [])
    .filter((c) => c.rank !== "deprecated" && c.mainsnak.datavalue)
    .map((c) => (c.mainsnak.datavalue!.value as { id: string }).id);
}

async function main() {
  const client = createClient({ refresh: process.argv.includes("--refresh") });
  const overrides = JSON.parse(
    await readFile(path.join(import.meta.dirname, "..", "data", "overrides.json"), "utf8"),
  ) as { include: string[] };

  const classLabels = await entities(
    client,
    CLASSES.map((c) => c.id),
    "props=labels&languages=en",
  );
  const mismatches = labelMismatches(
    Object.fromEntries([...classLabels.found].map(([id, e]) => [id, e.labels?.en?.value])),
  );
  if (mismatches.length) throw new Error(`Class labels changed:\n${mismatches.join("\n")}`);

  const found = new Map<
    string,
    { roots: Set<string>; fame: number; image: boolean; en: boolean }
  >();
  await Promise.all(
    CLASSES.map(async ({ id: root, label }) => {
      const rows = await sparql(
        client,
        `SELECT ?i ?n (COUNT(DISTINCT ?im) AS ?img) (COUNT(DISTINCT ?a) AS ?en) WHERE {
          ?i wdt:P17 wd:Q79; wdt:P31/wdt:P279* wd:${root}; wikibase:sitelinks ?n.
          OPTIONAL { ?i wdt:P18 ?im }
          OPTIONAL { ?a schema:about ?i; schema:isPartOf <https://en.wikipedia.org/> }
        } GROUP BY ?i ?n`,
      );
      console.log(`${label}: ${rows.length}`);
      for (const row of rows) {
        const id = idOf(row.i!.value);
        const item = found.get(id) ?? { roots: new Set(), fame: 0, image: false, en: false };
        item.roots.add(root);
        item.fame = Number(row.n!.value);
        item.image ||= Number(row.img!.value) > 0;
        item.en ||= Number(row.en!.value) > 0;
        found.set(id, item);
      }
    }),
  );

  const included = new Set(overrides.include);
  const ids = [
    ...new Set([
      ...[...found].filter(([, item]) => item.image || item.en).map(([id]) => id),
      ...included,
    ]),
  ].sort(byNumber);

  const unclassed = ids.filter((id) => !found.has(id));
  const fame = new Map([...found].map(([id, item]) => [id, item.fame]));
  if (unclassed.length) {
    const rows = await sparql(
      client,
      `SELECT ?i ?n WHERE { VALUES ?i { ${unclassed.map((id) => `wd:${id}`).join(" ")} }
        ?i wikibase:sitelinks ?n }`,
    );
    for (const row of rows) fame.set(idOf(row.i!.value), Number(row.n!.value));
  }

  const main = await entities(
    client,
    ids,
    "props=labels|descriptions|aliases|claims|sitelinks&languages=en|ar&sitefilter=enwiki|arwiki",
  );
  const candidates: Candidate[] = [];
  for (const id of ids) {
    const entity = main.found.get(id);
    if (!entity) continue;
    entity.claims = Object.fromEntries(
      CLAIMS.flatMap((p) => (entity.claims?.[p] ? [[p, entity.claims[p]]] : [])),
    );
    // An included item may match no class query; its direct classes then stand in.
    const roots = [...(found.get(id)?.roots ?? itemValues(entity, "P31"))].sort(byNumber);
    candidates.push({ id, roots, fame: fame.get(id) ?? 0, entity });
  }

  const referenced = [
    ...new Set(
      candidates.flatMap((c) => [
        ...itemValues(c.entity, "P2348"),
        ...itemValues(c.entity, "P2596"),
      ]),
    ),
  ].sort(byNumber);
  const named = await entities(client, referenced, "props=labels&languages=en");
  const labels: Record<string, string> = {};
  for (const id of referenced) {
    const label = named.found.get(id)?.labels?.en?.value;
    if (label) labels[id] = label;
  }

  const rows = await sparql(
    client,
    `SELECT DISTINCT ?i ?g ?l WHERE {
      ?g wdt:P31 wd:Q204910; rdfs:label ?l FILTER(lang(?l) = "en")
      ?i wdt:P17 wd:Q79; wdt:P131+ ?g
    }`,
  );
  const governorates: Record<string, string> = {};
  const chain: Record<string, string[]> = {};
  for (const row of rows) {
    const id = idOf(row.i!.value);
    const governorate = idOf(row.g!.value);
    if (governorate === ABOLISHED_GOVERNORATE) continue;
    governorates[governorate] = row.l!.value;
    (chain[id] ??= []).push(governorate);
  }
  for (const list of Object.values(chain)) list.sort(byNumber);

  const boundaryInfo = await client.getJson<{ simplifiedGeometryGeoJSON: string }>(BOUNDARIES);
  const boundaries = await client.getJson<ImportData["boundaries"]>(
    boundaryInfo.simplifiedGeometryGeoJSON,
  );

  const data: ImportData = {
    candidates,
    failed: main.failed,
    governorates,
    chain,
    labels,
    boundaries,
  };
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(IMPORT_FILE, JSON.stringify(data));
  console.log(
    `Candidates: ${candidates.length}, failed: ${main.failed.length}, ` +
      `requests: ${client.stats.network} (${client.stats.retries} retries), ` +
      `from cache: ${client.stats.cached}`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
