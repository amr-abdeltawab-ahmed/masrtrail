import { afterEach, expect, test, vi } from "vitest";
import { getSnapshot, KEY, parse, savedCount, toggle, update } from "@/lib/storage";

afterEach(() => vi.unstubAllGlobals());

test("broken or foreign JSON becomes an empty store", () => {
  for (const raw of [null, "{", "null", "7", '{"favorites":"Q1","prefs":{"theme":"pink"}}']) {
    expect(parse(raw)).toMatchObject({ favorites: [], prefs: { view: "grid", theme: "system" } });
  }
});

test("writes to storage and keeps what was there", () => {
  const data = new Map([[KEY, '{"favorites":["Q37200"]}']]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  update((s) => ({ ...s, prefs: { ...s.prefs, theme: "dark" } }));
  expect(parse(data.get(KEY)!)).toMatchObject({ favorites: ["Q37200"], prefs: { theme: "dark" } });
});

function stubStorage(initial: object) {
  const data = new Map([[KEY, JSON.stringify(initial)]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  return {
    read: () => parse(data.get(KEY)!),
    write: (value: object) => data.set(KEY, JSON.stringify(value)),
  };
}

test("toggle adds and removes, and keeps unknown ids", () => {
  const storage = stubStorage({ favorites: ["not-a-place"] });
  toggle("favorites", "Q1");
  expect(storage.read().favorites).toEqual(["not-a-place", "Q1"]);
  toggle("favorites", "Q1");
  expect(storage.read().favorites).toEqual(["not-a-place"]);
});

test("visiting removes from the bucket list, and only visiting does", () => {
  const storage = stubStorage({ bucket: ["Q1", "Q2"] });
  toggle("favorites", "Q1");
  expect(storage.read().bucket).toEqual(["Q1", "Q2"]);
  toggle("visited", "Q1");
  expect(storage.read()).toMatchObject({ visited: ["Q1"], bucket: ["Q2"] });
  toggle("bucket", "Q1");
  toggle("visited", "Q1", true);
  expect(storage.read().bucket).toEqual(["Q2", "Q1"]);
  expect(savedCount(storage.read())).toBe(2);
});

test("a write keeps what another tab wrote in between", () => {
  const storage = stubStorage({});
  toggle("favorites", "Q1");
  getSnapshot();
  storage.write({ favorites: ["Q1", "Q2"], visited: ["Q3"] });
  toggle("favorites", "Q4");
  expect(storage.read()).toMatchObject({ favorites: ["Q1", "Q2", "Q4"], visited: ["Q3"] });
});

test("blocked storage falls back to memory", () => {
  vi.stubGlobal("localStorage", {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  });
  update((s) => ({ ...s, visited: ["Q522862"] }));
  expect(getSnapshot().visited).toEqual(["Q522862"]);
});
