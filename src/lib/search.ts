import { categories, collections, GEM_MAX_FAME, governorates } from "../content/taxonomy.ts";
import type { CategoryId, SearchEntry } from "../types.ts";

export function normalise(text: string): string {
  return (
    text
      .toLowerCase()
      // NFKD also splits the hamza off أ إ آ ؤ ئ, so it goes with the other marks
      .normalize("NFKD")
      .replace(/[\p{M}\u0640'’‘`ʿʾ]/gu, "")
      .replace(/ٱ/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/(?<=^| )(?:(?:al|el) |ال(?=[^ ]))/g, "")
      // an article typed just before the next word: "wadi el"
      .replace(/ (?:al|el|ال)$/, "")
  );
}

export const SORTS = ["fame", "name", "north"] as const;
export type Sort = (typeof SORTS)[number];

export type Filters = { q: string; category: string; governorate: string; sort: Sort };

export function readFilters(params: { get(name: string): string | null }): Filters {
  const category = params.get("category") ?? "";
  const governorate = params.get("governorate") ?? "";
  const sort = params.get("sort") as Sort;
  return {
    q: params.get("q") ?? "",
    category:
      Object.hasOwn(categories, category) || collections.some((c) => c.id === category)
        ? category
        : "",
    governorate: Object.hasOwn(governorates, governorate) ? governorate : "",
    sort: SORTS.includes(sort) ? sort : "fame",
  };
}

function inCategory(entry: SearchEntry, id: string): boolean {
  if (id === "hidden-gems") return entry.fame <= GEM_MAX_FAME;
  const collection = collections.find((c) => c.id === id);
  return collection
    ? collection.categories.includes(entry.category)
    : entry.category === (id as CategoryId);
}

export type Prepared = { entry: SearchEntry; names: string[]; aliases: string[] };

export const prepare = (entries: SearchEntry[]): Prepared[] =>
  entries.map((entry) => ({
    entry,
    names: [entry.name, entry.nameAr ?? ""].map(normalise).filter(Boolean),
    aliases: (entry.aliases ?? []).map(normalise).filter(Boolean),
  }));

// 0: a name starts with the query, 1: a word does, 2: a name contains it, 3: only an alias does
function rank({ names, aliases }: Prepared, q: string): number {
  if (names.some((n) => n.startsWith(q))) return 0;
  if (names.some((n) => n.includes(` ${q}`))) return 1;
  if (names.some((n) => n.includes(q))) return 2;
  return aliases.some((a) => a.includes(q)) ? 3 : -1;
}

const collator = new Intl.Collator("en");

const ORDER: Record<Sort, (a: SearchEntry, b: SearchEntry) => number> = {
  fame: (a, b) => b.fame - a.fame || collator.compare(a.name, b.name),
  name: (a, b) => collator.compare(a.name, b.name),
  north: (a, b) => b.lat - a.lat || collator.compare(a.name, b.name),
};

export const byFame = ORDER.fame;

export function search(list: Prepared[], { q, category, governorate, sort }: Filters) {
  const query = normalise(q);
  const found: { entry: SearchEntry; rank: number }[] = [];
  for (const item of list) {
    if (governorate && item.entry.governorate !== governorate) continue;
    if (category && !inCategory(item.entry, category)) continue;
    const r = query ? rank(item, query) : 0;
    if (r >= 0) found.push({ entry: item.entry, rank: r });
  }
  // "Best known" means best match while there is a query
  found.sort((a, b) => (sort === "fame" ? a.rank - b.rank : 0) || ORDER[sort](a.entry, b.entry));
  return found.map((f) => f.entry);
}
