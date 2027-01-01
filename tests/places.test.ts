import { describe, expect, it } from "vitest";
import { formatBuilt } from "@/components/place/format";
import { nearest } from "@/lib/places";
import { ldJson } from "@/lib/seo";
import type { Place } from "@/types";

const at = (id: string, lat: number) => ({ id, lat, lng: 31 }) as Place;

describe("nearest", () => {
  const all = [at("a", 30), at("far", 26), at("near", 29.9), at("mid", 29), at("same", 30)];

  it("orders by distance and never returns the place itself", () => {
    expect(nearest(all[0]!, 3, all).map((p) => p.id)).toEqual(["same", "near", "mid"]);
  });

  it("works with fewer places than wanted", () => {
    expect(nearest(all[0]!, 10, all)).toHaveLength(all.length - 1);
    expect(nearest(all[0]!, 3, [all[0]!])).toEqual([]);
  });
});

describe("formatBuilt", () => {
  it.each([
    [-1250, "century", "13th century BCE"],
    [-2500, "millennium", "3rd millennium BCE"],
    [850, "century", "9th century CE"],
    [-1350, "decade", "1350s BCE"],
    [-196, "year", "196 BCE"],
    [641, "year", "641 CE"],
    [1176, "year", "1176"],
    [1100, "century", "11th century CE"],
  ] as const)("%i %s", (year, precision, text) => {
    expect(formatBuilt({ year, precision })).toBe(text);
  });
});

describe("ldJson", () => {
  it("lets no value close the script element", () => {
    const value = { name: "</script><script>alert(1)</script>" };
    expect(ldJson(value)).not.toContain("<");
    expect(JSON.parse(ldJson(value))).toEqual(value);
  });
});
