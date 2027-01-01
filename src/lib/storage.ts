import { useSyncExternalStore } from "react";

import { KEY } from "./storage-key";

export { KEY };

export type Theme = "system" | "light" | "dark";

export type Stored = {
  favorites: string[];
  visited: string[];
  bucket: string[];
  prefs: { view: "grid" | "map"; theme: Theme };
};

const EMPTY: Stored = {
  favorites: [],
  visited: [],
  bucket: [],
  prefs: { view: "grid", theme: "system" },
};

const ids = (value: unknown) =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];

export function parse(raw: string | null): Stored {
  try {
    const data = JSON.parse(raw ?? "null");
    const { view, theme } = data?.prefs ?? {};
    return {
      favorites: ids(data?.favorites),
      visited: ids(data?.visited),
      bucket: ids(data?.bucket),
      prefs: {
        view: view === "map" ? "map" : "grid",
        theme: theme === "light" || theme === "dark" ? theme : "system",
      },
    };
  } catch {
    return EMPTY;
  }
}

let memory: string | null = null;
let blocked = false;
let cache: { raw: string | null; data: Stored } = { raw: null, data: EMPTY };
const listeners = new Set<() => void>();

function read(): string | null {
  if (!blocked) {
    try {
      return localStorage.getItem(KEY);
    } catch {
      blocked = true;
    }
  }
  return memory;
}

export function getSnapshot(): Stored {
  const raw = read();
  if (raw !== cache.raw) cache = { raw, data: parse(raw) };
  return cache.data;
}

export function update(change: (current: Stored) => Stored) {
  memory = JSON.stringify(change(getSnapshot()));
  try {
    localStorage.setItem(KEY, memory);
    blocked = false;
  } catch {
    blocked = true;
  }
  listeners.forEach((listener) => listener());
}

export type List = "favorites" | "visited" | "bucket";

/** Adds or removes, or does what `on` says. A newly visited place leaves the bucket list. */
export function toggle(list: List, id: string, on?: boolean) {
  update((current) => {
    const has = current[list].includes(id);
    const want = on ?? !has;
    if (want === has) return current;
    const next = {
      ...current,
      [list]: want ? [...current[list], id] : current[list].filter((other) => other !== id),
    };
    if (want && list === "visited") next.bucket = next.bucket.filter((other) => other !== id);
    return next;
  });
}

export const savedCount = ({ favorites, visited, bucket }: Stored) =>
  new Set([...favorites, ...visited, ...bucket]).size;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const useStored = () => useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);

export const useStorageBlocked = () =>
  useSyncExternalStore(
    subscribe,
    () => blocked,
    () => false,
  );
