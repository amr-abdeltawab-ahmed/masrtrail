import { describe, expect, it } from "vitest";
import { normalise, prepare, readFilters, search, type Filters } from "../src/lib/search";
import type { SearchEntry } from "../src/types";

const entry = (name: string, extra: Partial<SearchEntry> = {}): SearchEntry => ({
  id: name,
  slug: name,
  name,
  category: "temple",
  governorate: "luxor",
  lat: 26,
  lng: 32,
  fame: 10,
  ...extra,
});

const list = prepare([
  entry("Karnak", { nameAr: "معبد الكرنك", fame: 80 }),
  entry("al-Azhar Mosque", {
    nameAr: "الجامع الأزهر",
    category: "mosque",
    governorate: "cairo",
    lat: 30,
    fame: 60,
  }),
  entry("Karnak Open Air Museum", { category: "museum", fame: 4 }),
  entry("Obelisk in Karnak", { category: "monument", fame: 90 }),
  entry("Ipet-sut", { aliases: ["Karnak precinct"], fame: 99 }),
  entry("Newkarnakville", { fame: 100 }),
]);

const find = (filters: Partial<Filters>) =>
  search(list, { q: "", category: "", governorate: "", sort: "fame", ...filters }).map(
    (e) => e.name,
  );

describe("normalise", () => {
  it("drops case, accents and the article in Latin script", () => {
    expect(normalise("Al-Azhar")).toBe("azhar");
    expect(normalise("El Azhar")).toBe("azhar");
    expect(normalise("al-‘Amārnah")).toBe("amarnah");
    expect(normalise("Wadi El-Hitan")).toBe("wadi hitan");
    expect(normalise("Wadi El")).toBe("wadi");
    expect(normalise("Alexandria Elephantine")).toBe("alexandria elephantine");
    expect(normalise("al")).toBe("al");
  });

  it("joins Arabic letter forms and drops diacritics, tatweel and the article", () => {
    expect(normalise("الأَزْهَــر")).toBe("ازهر");
    expect(normalise("إ أ آ ٱ")).toBe("ا ا ا ا");
    expect(normalise("مكتبة")).toBe("مكتبه");
    expect(normalise("منى")).toBe("مني");
    expect(normalise("الكرنك")).toBe("كرنك");
  });
});

describe("search", () => {
  it("finds the same places however the name is written", () => {
    for (const q of ["الكرنك", "كرنك", "karnak", "KARNAK"]) expect(find({ q })).toContain("Karnak");
    for (const q of ["al azhar", "al-azhar", "el azhar", "azhar", "الأزهر", "ازهر"])
      expect(find({ q })).toEqual(["al-Azhar Mosque"]);
  });

  it("orders name start, word start, contains, then alias", () => {
    expect(find({ q: "karnak" })).toEqual([
      "Karnak",
      "Karnak Open Air Museum",
      "Obelisk in Karnak",
      "Newkarnakville",
      "Ipet-sut",
    ]);
  });

  it("orders by fame without a query, or as asked", () => {
    expect(find({})[0]).toBe("Newkarnakville");
    expect(find({ sort: "name" })[0]).toBe("al-Azhar Mosque");
    expect(find({ sort: "north" })[0]).toBe("al-Azhar Mosque");
  });

  it("filters by collection, single category, governorate and hidden gems", () => {
    expect(find({ category: "historical-architecture" })).toEqual([
      "Obelisk in Karnak",
      "al-Azhar Mosque",
    ]);
    expect(find({ category: "museum" })).toEqual(["Karnak Open Air Museum"]);
    expect(find({ category: "hidden-gems" })).toEqual(["Karnak Open Air Museum"]);
    expect(find({ governorate: "cairo" })).toEqual(["al-Azhar Mosque"]);
    expect(find({ governorate: "cairo", category: "temple" })).toEqual([]);
  });

  it("reads the filters that the address holds", () => {
    const address = "q=karnak&category=temple&governorate=luxor&sort=name";
    const filters = readFilters(new URLSearchParams(address));
    expect(new URLSearchParams(filters).toString()).toBe(address);
  });

  it("ignores unknown values from the URL", () => {
    const filters = readFilters(
      new URLSearchParams("category=constructor&governorate=nowhere&sort=x&q=a"),
    );
    expect(filters).toEqual({ q: "a", category: "", governorate: "", sort: "fame" });
  });
});
