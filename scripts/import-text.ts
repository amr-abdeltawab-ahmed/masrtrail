import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadStage } from "./build-data.ts";
import { CACHE_DIR, createClient, type Client } from "./wikimedia.ts";

export const TEXT_FILE = path.join(CACHE_DIR, "text.json");
const BATCH = 20;
const TARGET = 1200;

export type Article = { text: string; revision: number; url: string; title: string };
export type Texts = {
  en: Record<string, Article>;
  ar: Record<string, Article>;
  failed: string[];
};

// IPA letters and stress marks. The ayin and hamza of transliterated Arabic lie outside this range.
const PHONETIC = /[ɐ-ʯˈˌːˤⓘ]|\b(?:pronounced|pronunciation|IPA|listen)\b/;

// A spelled-out pronunciation such as "TAY-niss".
const RESPELLING = /^(?=.*[A-Z]{2})[A-Za-z]+(?:-[A-Za-z]+)+$/;

/** Drops phonetic and emptied parts of one bracketed remark; returns "" when nothing is left. */
function cleanRemark(inside: string): string {
  const parts = inside.split(/([;,])/);
  let kept = "";
  for (let i = 0; i < parts.length; i += 2) {
    const part = parts[i]!.trim();
    // Nothing but punctuation, or a label such as "Arabic:" whose value is gone.
    if (
      /^[\p{P}\p{Z}]*$/u.test(part) ||
      /^[\p{L} ]+:$/u.test(part) ||
      PHONETIC.test(part) ||
      RESPELLING.test(part)
    ) {
      continue;
    }
    kept += kept ? `${parts[i - 1]} ${part}` : part;
  }
  return kept;
}

function cleanParagraph(paragraph: string): string {
  let text = paragraph
    .replace(/\[[^[\]]*\]/g, (m) => (PHONETIC.test(m) || /^\[\W*\]$/.test(m) ? "" : m))
    .replace(/\/[^/\n]{1,80}\//g, (m) => (/[ɐ-ʯˈˌːˤ]/.test(m) ? "" : m));
  // Innermost brackets first; kept ones are set aside as ⟨ ⟩ so that the outer pair can match.
  for (let before = ""; before !== text;) {
    before = text;
    text = text.replace(/\(([^()]*)\)/g, (_, inside: string) => {
      const kept = cleanRemark(inside);
      return kept && `⟨${kept}⟩`;
    });
  }
  return text
    .replaceAll("⟨", "(")
    .replaceAll("⟩", ")")
    .replace(/,?\s*\b(?:pronounced|pronunciation:)\s*(?=[,;.])/g, "")
    .replace(/\s+/g, " ")
    .replace(/ (?=[,.;:!?](?:\s|$))/g, "")
    .replace(/([,;:])(?:\s*[,;:])+/g, "$1")
    .replace(/,\./g, ".")
    .trim();
}

const ABBREVIATION = /(?:^|[\s(.])(?:c|ca|r|b|d|fl|St|Mt|Dr|Mr|Mrs|Prof|Gen|No|vs|cf|[A-Z])\.$/;

function sentenceEnds(text: string): number[] {
  const ends: number[] = [];
  for (const match of text.matchAll(/[.!?]["”'’)]?(?=\s+["“'‘(]?[\p{Lu}\d]|\s*$)/gu)) {
    const end = match.index + match[0].length;
    if (!ABBREVIATION.test(text.slice(0, match.index + 1))) ends.push(end);
  }
  return ends;
}

export function cleanText(raw: string): { text: string; shortened: boolean } {
  const whole = raw.split(/\n+/).map(cleanParagraph).filter(Boolean).join("\n\n");
  if (whole.length <= TARGET * 1.1) return { text: whole, shortened: false };
  const ends = sentenceEnds(whole);
  const early = ends.findLast((end) => end <= TARGET);
  const late = ends.find((end) => end > TARGET);
  let cut = early && early >= TARGET / 2 ? early : late;
  if (!cut || cut > TARGET * 1.5) cut = undefined;
  const text = cut
    ? whole.slice(0, cut)
    : `${whole.slice(0, whole.lastIndexOf(" ", TARGET)).replace(/[,;:]$/, "")}…`;
  return { text, shortened: text.length < whole.length };
}

type Page = { title: string; extract?: string; lastrevid?: number; canonicalurl?: string };
type Answer = {
  query: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages: Page[];
  };
};

async function articles(client: Client, language: "en" | "ar", titles: Map<string, string>) {
  const found: Record<string, Article> = {};
  const failed: string[] = [];
  const entries = [...titles];
  for (let i = 0; i < entries.length; i += BATCH) {
    const batch = entries.slice(i, i + BATCH);
    const query = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      prop: "extracts|info",
      exintro: "1",
      explaintext: "1",
      exlimit: String(BATCH),
      inprop: "url",
      redirects: "1",
      titles: batch.map(([, title]) => title).join("|"),
    });
    try {
      const { query: answer } = await client.getJson<Answer>(
        `https://${language}.wikipedia.org/w/api.php?${query}`,
      );
      const renamed = (list: { from: string; to: string }[] | undefined, title: string) =>
        list?.find((r) => r.from === title)?.to ?? title;
      for (const [id, asked] of batch) {
        const title = renamed(answer.redirects, renamed(answer.normalized, asked));
        const page = answer.pages.find((p) => p.title === title);
        if (page?.extract && page.lastrevid && page.canonicalurl) {
          found[id] = {
            title: page.title,
            text: page.extract,
            revision: page.lastrevid,
            url: page.canonicalurl,
          };
        }
      }
    } catch (error) {
      console.warn(`${language} batch failed: ${(error as Error).message}`);
      failed.push(...batch.map(([id]) => id));
    }
  }
  return { found, failed };
}

async function main() {
  const client = createClient({ refresh: process.argv.includes("--refresh") });
  const { places } = await loadStage();
  const titles = (key: "wikipediaTitle" | "arwikiTitle") =>
    new Map(places.flatMap((p) => (p.sources[key] ? [[p.id, p.sources[key]!] as const] : [])));
  const en = await articles(client, "en", titles("wikipediaTitle"));
  const ar = await articles(client, "ar", titles("arwikiTitle"));

  const texts: Texts = { en: en.found, ar: ar.found, failed: en.failed };
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(TEXT_FILE, JSON.stringify(texts));
  console.log(
    `Introductions: ${Object.keys(en.found).length} English, ${Object.keys(ar.found).length} Arabic; ` +
      `failed ${en.failed.length} + ${ar.failed.length}; requests ${client.stats.network} ` +
      `(${client.stats.retries} retries), from cache ${client.stats.cached}`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
