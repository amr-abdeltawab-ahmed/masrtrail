import type { SearchEntry } from "@/types";

let request: Promise<SearchEntry[]> | null = null;

/** Fetched once; a failed request may be tried again. */
export function loadIndex() {
  request ??= fetch("/search-index.json")
    .then((response) => {
      if (!response.ok) throw new Error(`search index: ${response.status}`);
      return response.json() as Promise<SearchEntry[]>;
    })
    .catch((error: unknown) => {
      request = null;
      throw error;
    });
  return request;
}
