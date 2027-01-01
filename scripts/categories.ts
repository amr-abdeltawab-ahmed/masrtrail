import type { CategoryId } from "../src/types.ts";

type ClassRule = { id: string; label: string; category: CategoryId | null };

// Order is priority: the first matching class gives the category. A null category only finds candidates.
export const CLASSES: readonly ClassRule[] = [
  { id: "Q175582", label: "Egyptian pyramids", category: "pyramid" },
  { id: "Q12516", label: "pyramid", category: "pyramid" },
  { id: "Q855747", label: "Egyptian temple", category: "temple" },
  { id: "Q32815", label: "mosque", category: "mosque" },
  { id: "Q16970", label: "church building", category: "church" },
  { id: "Q44613", label: "monastery", category: "church" },
  { id: "Q34627", label: "synagogue", category: "synagogue" },
  { id: "Q33506", label: "museum", category: "museum" },
  { id: "Q57821", label: "fortification", category: "fortress" },
  { id: "Q16560", label: "palace", category: "palace" },
  { id: "Q381885", label: "tomb", category: "tomb" },
  { id: "Q43742", label: "oasis", category: "oasis" },
  { id: "Q473972", label: "protected area", category: "reserve" },
  { id: "Q179049", label: "nature reserve", category: "reserve" },
  { id: "Q46169", label: "national park", category: "reserve" },
  { id: "Q8502", label: "mountain", category: "mountain" },
  { id: "Q150784", label: "canyon", category: "mountain" },
  { id: "Q40080", label: "beach", category: "coast" },
  { id: "Q23442", label: "island", category: "coast" },
  { id: "Q23397", label: "lake", category: "coast" },
  { id: "Q2141554", label: "recreational dive site", category: "coast" },
  { id: "Q79007", label: "street", category: "market" },
  // Khan el-Khalili's class. It also covers resort districts, so it gives no category.
  { id: "Q2983893", label: "quarter", category: null },
  { id: "Q15661340", label: "ancient city", category: "ancient-site" },
  { id: "Q839954", label: "archaeological site", category: "ancient-site" },
  { id: "Q4989906", label: "monument", category: "monument" },
  { id: "Q39715", label: "lighthouse", category: "monument" },
  { id: "Q132834", label: "madrasa", category: "monument" },
  { id: "Q170980", label: "obelisk", category: "monument" },
  { id: "Q7075", label: "library", category: "monument" },
  { id: "Q12518", label: "tower", category: "monument" },
  { id: "Q22698", label: "park", category: null },
  { id: "Q570116", label: "tourist attraction", category: null },
];

export function categoryOf(classes: readonly string[]): CategoryId | undefined {
  return CLASSES.find((rule) => rule.category && classes.includes(rule.id))?.category ?? undefined;
}

export function labelMismatches(labels: Record<string, string | undefined>): string[] {
  return CLASSES.filter((rule) => labels[rule.id] !== rule.label).map(
    (rule) => `${rule.id}: expected "${rule.label}", found "${labels[rule.id] ?? "nothing"}"`,
  );
}

const CITY = ["Q515", "Q1549591", "Q3957"]; // city, big city, town
const BIG_CITY = "Q1549591";
// ancient city, ancient Egyptian archaeological site, tell
const ANCIENT = ["Q15661340", "Q125866553", "Q755017"];

export function isModernCity(classes: readonly string[]): boolean {
  if (!CITY.some((id) => classes.includes(id))) return false;
  return classes.includes(BIG_CITY) || !ANCIENT.some((id) => classes.includes(id));
}

/** A place on at most this many Wikimedia pages counts as little known (the "Hidden gems" filter). */
export const GEM_MAX_FAME = 5;
