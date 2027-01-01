import { describe, expect, it } from "vitest";
import {
  assignSlugs,
  buildPlaces,
  coordinateProblem,
  findDuplicates,
  publish,
  refusal,
  usefulAliases,
  type Overrides,
  type StagePlace,
} from "../../scripts/build-data.ts";
import { categoryOf, labelMismatches, CLASSES } from "../../scripts/categories.ts";
import type { Place } from "../../src/types.ts";
import { checkPlaces } from "../../scripts/validate-data.ts";
import type { Candidate, ImportData } from "../../scripts/import-places.ts";

const EARTH = "http://www.wikidata.org/entity/Q2";
const point = (latitude: number, longitude: number, precision = 0.001, globe = EARTH) => ({
  latitude,
  longitude,
  precision,
  globe,
});

function candidate(id: string, name: string): Candidate {
  return {
    id,
    roots: ["Q839954"],
    fame: 3,
    entity: {
      id,
      labels: { en: { value: name } },
      claims: {
        P625: [
          {
            rank: "normal",
            mainsnak: { snaktype: "value", datavalue: { value: point(25.7, 32.6) } },
          },
        ],
      },
    },
  };
}

const data = (...candidates: Candidate[]): ImportData => ({
  candidates,
  failed: [],
  governorates: { Q30797: "Luxor Governorate" },
  chain: Object.fromEntries(candidates.map((c) => [c.id, ["Q30797"]])),
  labels: {},
  boundaries: { features: [] },
});

const none: Overrides = { include: [], exclude: {}, fields: {} };

describe("coordinates", () => {
  it("accepts a point in Egypt, offshore included", () => {
    expect(coordinateProblem(point(26.3, 34.85), false)).toBeUndefined();
  });

  it("rejects missing, foreign, swapped, other-globe and coarse points", () => {
    expect(coordinateProblem(undefined, false)).toBe("no coordinates");
    expect(coordinateProblem(point(40.4, -3.7), false)).toBe("coordinates outside Egypt");
    expect(coordinateProblem(point(32.6, 25.7), false)).toBe("coordinates outside Egypt");
    expect(coordinateProblem(point(26, 32, 0.001, "moon"), false)).toBe(
      "coordinates on another globe",
    );
    expect(coordinateProblem(point(26, 32, 0.1), false)).toBe("coordinates too coarse");
    expect(coordinateProblem(point(26, 32, 0.1), true)).toBeUndefined();
  });
});

describe("slugs", () => {
  it("strips accents and resolves collisions by governorate, then ID", () => {
    const slugs = assignSlugs(
      [
        { id: "Q1", name: "Abūṣīr", governorate: "giza" },
        { id: "Q2", name: "Abusir", governorate: "alexandria" },
        { id: "Q3", name: "Abusir", governorate: "alexandria" },
      ],
      {},
    );
    expect(slugs).toEqual({ Q1: "abusir", Q2: "abusir-alexandria", Q3: "abusir-alexandria-q3" });
  });

  it("keeps a locked slug after a rename and never gives it to another place", () => {
    const slugs = assignSlugs(
      [
        { id: "Q1", name: "New name", governorate: "giza" },
        { id: "Q2", name: "Old name", governorate: "giza" },
      ],
      { Q1: "old-name" },
    );
    expect(slugs).toEqual({ Q1: "old-name", Q2: "old-name-giza" });
  });
});

describe("duplicates", () => {
  const place = (id: string, name: string) =>
    ({ id, name, lat: 25.7, lng: 32.6, sources: {} }) as StagePlace;

  it("reports the same name nearby, but not a shared point with different names", () => {
    expect(findDuplicates([place("Q1", "Tomb A"), place("Q2", "tomb a")])).toHaveLength(1);
    expect(findDuplicates([place("Q1", "Tomb A"), place("Q2", "Tomb B")])).toEqual([]);
  });
});

describe("validation", () => {
  it("reports an ID or a slug used twice", () => {
    const place = { id: "Q1", slug: "one" } as Place;
    const problems = checkPlaces([place, place]);
    expect(problems).toContain("Q1: ID used twice");
    expect(problems).toContain('Q1: slug "one" used twice');
  });
});

describe("categories", () => {
  it("takes the first match in priority order", () => {
    expect(categoryOf(["Q839954", "Q381885", "Q12516"])).toBe("pyramid");
    expect(categoryOf(["Q4989906", "Q33506"])).toBe("museum");
  });

  it("does not treat a Greek temple as an Egyptian temple", () => {
    expect(categoryOf(["Q267596"])).toBeUndefined();
    expect(categoryOf(["Q855747"])).toBe("temple");
  });

  it("notices a class whose label changed", () => {
    const labels = Object.fromEntries(CLASSES.map((c) => [c.id, c.label]));
    expect(labelMismatches(labels)).toEqual([]);
    expect(labelMismatches({ ...labels, Q855747: "ancient Greek temple" })).toHaveLength(1);
  });
});

describe("build", () => {
  it("applies overrides last and keeps a replaced name searchable", () => {
    const overrides: Overrides = {
      include: [],
      exclude: { Q2: "not a place" },
      fields: { Q1: { name: "Karnak", governorate: "qena", category: "temple" } },
    };
    const input = data(candidate("Q1", "Label"), candidate("Q2", "Other"));
    const { places } = buildPlaces(input, overrides);
    expect(places.map((p) => [p.name, p.governorate, p.category, p.aliases])).toEqual([
      ["Karnak", "qena", "temple", ["Label"]],
    ]);
  });
});

describe("publishing", () => {
  const stage = buildPlaces(
    data(candidate("Q1", "One"), candidate("Q2", "Two"), candidate("Q3", "Three")),
    none,
  ).places.map((p) => ({
    ...p,
    imageFile: `${p.id}.jpg`,
    sources: { ...p.sources, wikipediaTitle: p.name },
  }));
  const article = (text: string) => ({ text, revision: 1, url: "https://x", title: "x" });
  const texts = {
    en: {
      Q1: article("A".repeat(150)),
      Q2: article("Too short."),
      Q3: article("B".repeat(150)),
    },
    ar: {},
    failed: [],
  };
  const image = (id: string) => ({
    wanted: `${id}.jpg`,
    source: `${id}.jpg`,
    width: 960,
    height: 640,
    color: "#000000",
    license: "CC0",
    sourceUrl: "https://x",
  });
  const images = {
    records: { Q1: image("Q1") },
    rejected: { Q3: "author missing" },
    failed: [],
  };
  const run = (previous: Parameters<typeof publish>[3], failed: string[], today: string) =>
    publish(stage, texts, images, previous, { Q2: "two", Q9: "gone" }, {}, failed, today);

  it("publishes only complete records, and only they hold a slug", () => {
    const { places, slugs, rejected } = run([], [], "2026-01-01");
    expect(places.map((p) => p.id)).toEqual(["Q1"]);
    expect(slugs).toEqual({ Q1: "one" });
    expect(rejected).toEqual({
      "introduction under 120 characters": ["Q2 Two"],
      "image: author missing": ["Q3 Three"],
    });
  });

  it("is stable on a second run and keeps the old version of a failed record", () => {
    const first = run([], [], "2026-01-01").places;
    expect(run(first, [], "2026-02-02").places).toEqual(first);
    expect(run(first, ["Q1"], "2026-03-03").places).toEqual(first);
  });

  it("refuses to write after many failures or a large loss", () => {
    const report = { candidates: 20, accepted: 9, failed: [] };
    expect(refusal(report, 10)).toBeUndefined();
    expect(refusal(report, 11)).toMatch("total fell");
    expect(refusal({ ...report, failed: ["Q8", "Q9"] }, 0)).toMatch("failed");
  });
});

describe("aliases in the search index", () => {
  it("leaves out those already contained in a name or a longer alias", () => {
    const place = {
      name: "Karnak Temple",
      nameAr: "معبد الكرنك",
      aliases: ["Karnak", "Ipet-isut", "Temple of Ipet-isut", "الكرنك", "KARNAK temple"],
    } as Place;
    expect(usefulAliases(place)).toEqual(["Temple of Ipet-isut"]);
    expect(usefulAliases({ ...place, aliases: ["Karnak"] })).toBeUndefined();
  });
});
