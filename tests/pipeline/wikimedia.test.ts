import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createClient, userAgent } from "../../scripts/wikimedia.ts";

let cacheDir: string;

beforeEach(async () => {
  cacheDir = await mkdtemp(path.join(tmpdir(), "masrtrail-"));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(cacheDir, { recursive: true, force: true });
});

it("waits for Retry-After, then answers from the cache", async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockResolvedValueOnce(new Response("", { status: 429, headers: { "Retry-After": "55" } }))
    .mockResolvedValueOnce(new Response('{"ok":true}'));
  const sleep = vi.fn<(ms: number) => Promise<void>>(async () => {});
  const client = createClient({ fetch, sleep, cacheDir });

  expect(await client.getJson("https://example.org/x")).toEqual({ ok: true });
  expect(sleep.mock.calls).toHaveLength(1);
  expect(sleep.mock.calls[0]![0]).toBeGreaterThan(54_000);
  expect(sleep.mock.calls[0]![0]).toBeLessThanOrEqual(55_000);

  await client.getJson("https://example.org/x");
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("doubles from 5 s without Retry-After and gives up after 5 tries", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response("", { status: 503 }));
  const sleep = vi.fn<(ms: number) => Promise<void>>(async () => {});
  const client = createClient({ fetch, sleep, cacheDir });

  await expect(client.getJson("https://example.org/w/api.php")).rejects.toThrow("HTTP 503");
  expect(fetch).toHaveBeenCalledTimes(5);
  expect(String(fetch.mock.calls[0]![0])).toContain("maxlag=5");
  expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([5_000, 10_000, 20_000, 40_000]);
});

it("sends no contact unless one is given", () => {
  expect(userAgent("")).toBe("MasrTrailImporter/0.1");
  expect(userAgent("https://example.org")).toBe("MasrTrailImporter/0.1 (https://example.org)");
});
