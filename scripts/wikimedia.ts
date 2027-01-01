import { createHash } from "node:crypto";
import { access, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_AT_ONCE = 3;
const PER_MINUTE = 150;
const TRIES = 5;
const FIRST_WAIT_MS = 5_000;
const TIMEOUT_MS = 90_000;

export const CACHE_DIR = path.join(import.meta.dirname, "..", ".cache");

export type ClientOptions = {
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  cacheDir?: string;
  refresh?: boolean;
  maxAtOnce?: number;
  pauseMs?: number;
  tries?: number;
};

export type RequestOptions = { form?: Record<string, string> };

export function userAgent(contact = process.env.MASRTRAIL_CONTACT): string {
  return contact ? `MasrTrailImporter/0.1 (${contact})` : "MasrTrailImporter/0.1";
}

export function retryDelay(retryAfter: string | null, attempt: number): number {
  if (retryAfter) {
    const seconds = Number(retryAfter);
    const ms = Number.isNaN(seconds) ? Date.parse(retryAfter) - Date.now() : seconds * 1000;
    if (ms >= 0) return ms;
  }
  return FIRST_WAIT_MS * 2 ** (attempt - 1);
}

class Retry extends Error {
  retryAfter: string | null;
  constructor(message: string, retryAfter: string | null = null) {
    super(message);
    this.retryAfter = retryAfter;
  }
}

export function createClient(options: ClientOptions = {}) {
  const doFetch = options.fetch ?? fetch;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const cacheDir = options.cacheDir ?? path.join(CACHE_DIR, "raw");
  const refresh = options.refresh ?? false;
  const maxAtOnce = options.maxAtOnce ?? MAX_AT_ONCE;
  const pauseMs = options.pauseMs ?? 0;
  const tries = options.tries ?? TRIES;

  let active = 0;
  const waiting: (() => void)[] = [];
  const starts: number[] = [];
  const stats = { network: 0, cached: 0, retries: 0 };
  let warned = false;
  let pausedUntil = 0;

  async function slot<T>(run: () => Promise<T>): Promise<T> {
    while (active >= maxAtOnce) await new Promise<void>((r) => waiting.push(r));
    active++;
    try {
      // A Retry-After holds back every request, not only the one that was refused.
      if (pausedUntil > Date.now()) await sleep(pausedUntil - Date.now());
      while (starts.length >= PER_MINUTE) {
        const wait = starts[0]! + 60_000 - Date.now();
        if (wait <= 0) starts.shift();
        else await sleep(wait);
      }
      starts.push(Date.now());
      return await run();
    } finally {
      if (pauseMs) await sleep(pauseMs);
      active--;
      waiting.shift()?.();
    }
  }

  async function send(url: string, init: RequestInit) {
    let response: Response;
    let bytes: Buffer;
    try {
      response = await doFetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
      bytes = Buffer.from(await response.arrayBuffer());
    } catch (error) {
      throw new Retry(`network error: ${(error as Error).message}`);
    }
    const retryAfter = response.headers.get("retry-after");
    if (response.status === 429 || response.status >= 500) {
      throw new Retry(`HTTP ${response.status}`, retryAfter);
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${bytes.toString("utf8", 0, 300)}`);
    }
    return { bytes, retryAfter };
  }

  async function attemptJson(url: string, form?: Record<string, string>): Promise<string> {
    const { bytes, retryAfter } = await send(url, {
      method: form ? "POST" : "GET",
      headers: {
        "User-Agent": userAgent(),
        Accept: form ? "application/sparql-results+json" : "application/json",
      },
      body: form ? new URLSearchParams(form) : undefined,
    });
    const text = bytes.toString("utf8");
    let body: { error?: { code?: string; info?: string } };
    try {
      body = JSON.parse(text);
    } catch {
      throw new Retry("response is not complete JSON");
    }
    // The action API reports lag and rate limits inside a 200 answer.
    if (body.error) {
      const { code, info } = body.error;
      if (code === "maxlag" || code === "ratelimited") throw new Retry(code, retryAfter);
      throw new Error(`API error ${code}: ${info}`);
    }
    return text;
  }

  async function withRetries<T>(host: string, run: () => Promise<T>): Promise<T> {
    if (!warned && !process.env.MASRTRAIL_CONTACT) {
      warned = true;
      console.warn(
        "Warning: MASRTRAIL_CONTACT is not set. Wikimedia may throttle the import more.",
      );
    }
    for (let attempt = 1; ; attempt++) {
      try {
        return await slot(() => {
          stats.network++;
          return run();
        });
      } catch (error) {
        if (!(error instanceof Retry) || attempt >= tries) {
          throw new Error(`${(error as Error).message} (${host})`, { cause: error });
        }
        const wait = retryDelay(error.retryAfter, attempt);
        stats.retries++;
        if (error.retryAfter) pausedUntil = Math.max(pausedUntil, Date.now() + wait);
        console.warn(`${host}: ${error.message}, waiting ${Math.round(wait / 1000)} s`);
        if (!error.retryAfter) await sleep(wait);
      }
    }
  }

  async function save(file: string, content: string | Buffer) {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(`${file}.tmp`, content);
    await rename(`${file}.tmp`, file);
  }

  /** Fetches a file unless it is already there. */
  async function download(url: string, file: string): Promise<void> {
    if (!refresh) {
      try {
        await access(file);
        stats.cached++;
        return;
      } catch {
        // Not downloaded yet.
      }
    }
    const { bytes } = await withRetries(new URL(url).host, () =>
      send(url, { headers: { "User-Agent": userAgent() } }),
    );
    await save(file, bytes);
  }

  async function getJson<T>(url: string, { form }: RequestOptions = {}): Promise<T> {
    const target = new URL(url);
    if (target.pathname.endsWith("/w/api.php")) target.searchParams.set("maxlag", "5");
    const key = createHash("sha256")
      .update(JSON.stringify([target.href, form ?? null]))
      .digest("hex");
    const file = path.join(cacheDir, `${key}.json`);

    if (!refresh) {
      try {
        const cached = JSON.parse(await readFile(file, "utf8")) as T;
        stats.cached++;
        return cached;
      } catch {
        // Not cached yet.
      }
    }
    const text = await withRetries(target.host, () => attemptJson(target.href, form));
    await save(file, text);
    return JSON.parse(text) as T;
  }

  return { getJson, download, stats };
}

export type Client = ReturnType<typeof createClient>;
