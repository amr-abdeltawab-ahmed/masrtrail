// Runs after every build: one page per place, and the sitemap, 404 and robots files
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..");
const out = path.join(root, "out");
const places = JSON.parse(readFileSync(path.join(root, "data", "places.json"), "utf8")) as {
  slug: string;
}[];
const pages = new Set(readdirSync(path.join(out, "places")).filter((f) => f.endsWith(".html")));

const problems = [
  ...places.filter((p) => !pages.has(`${p.slug}.html`)).map((p) => `no page for ${p.slug}`),
  ...["sitemap.xml", "404.html", "robots.txt"]
    .filter((file) => !existsSync(path.join(out, file)))
    .map((file) => `no ${file}`),
];
if (pages.size !== places.length) problems.push(`${pages.size} pages for ${places.length} places`);

for (const problem of problems) console.error(problem);
console.log(`${pages.size} place pages, ${problems.length} route problems.`);
if (problems.length) process.exitCode = 1;
