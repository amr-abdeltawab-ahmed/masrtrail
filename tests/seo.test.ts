import { describe, expect, it, vi } from "vitest";
import sitemap from "../src/app/sitemap";
import { absolute, ldJson, placeTitle } from "../src/lib/seo";
import type { Place } from "../src/types";

// The real module reads the dataset
vi.mock("@/lib/places", () => ({
  places: [{ slug: "karnak", importedAt: "2026-12-29" }],
  hasCategoryPage: (id: string) => id === "temple",
  hasGovernoratePage: (id: string) => id === "luxor",
}));

describe("sitemap", () => {
  it("lists exactly the indexable pages", () => {
    expect(sitemap().map((entry) => entry.url)).toEqual(
      [
        "/",
        "/explore",
        "/about",
        "/categories/temples",
        "/governorates/luxor",
        "/places/karnak",
      ].map(absolute),
    );
  });
});

describe("ldJson", () => {
  it("cannot close its script element and keeps the value", () => {
    const value = { name: "</script><!--<script>" };
    expect(ldJson(value)).not.toContain("<");
    expect(JSON.parse(ldJson(value))).toEqual(value);
  });
});

describe("placeTitle", () => {
  it("tells namesakes apart", () => {
    const place = (id: string, governorate: string, nameAr?: string) =>
      ({ id, name: "Abusir", governorate, nameAr }) as Place;
    const all = [place("Q1", "giza", "أبو صير"), place("Q2", "alexandria"), place("Q3", "giza")];
    expect(all.map((p) => placeTitle(p, all))).toEqual([
      "Abusir, Giza (أبو صير)",
      "Abusir, Alexandria",
      "Abusir, Giza (Q3)",
    ]);
    expect(placeTitle(all[0]!, [all[0]!])).toBe("Abusir");
  });
});
