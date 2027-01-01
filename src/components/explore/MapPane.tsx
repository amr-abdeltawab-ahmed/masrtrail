"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { button } from "@/components/Button";
import { Star } from "@/components/Star";
import { governorates } from "@/content/taxonomy";
import type { SearchEntry } from "@/types";
import type { Camera, PlaceMap } from "./map-canvas";

type Props = {
  results: SearchEntry[];
  filterKey: string; // empty without a search or filter
  shown: number;
  onMore: () => void;
  onProblem: (problem: MapProblem) => void; // the caller then shows the grid instead
};

export type MapProblem = "tiles" | "map" | "webgl";

const DARK = "(prefers-color-scheme: dark)";

function subscribeTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const media = matchMedia(DARK);
  media.addEventListener("change", listener);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", listener);
  };
}

const theme = () => {
  const chosen = document.documentElement.dataset.theme;
  return chosen === "dark" || (!chosen && matchMedia(DARK).matches) ? "dark" : "light";
};

export function MapPane({ results, filterKey, shown, onMore, onProblem }: Props) {
  const router = useRouter();
  const frame = useRef<HTMLDivElement>(null);
  const map = useRef<PlaceMap | null>(null);
  const camera = useRef<Camera | null>(null);
  const fitted = useRef("");
  const [ready, setReady] = useState(0);
  // The list on a phone: a sheet over the foot of the map
  const [open, setOpen] = useState(false);
  const handle = useRef<HTMLButtonElement>(null);
  const mode = useSyncExternalStore(subscribeTheme, theme, () => "light" as const);

  useEffect(() => {
    let cancelled = false;
    const container = frame.current!;
    if (!document.createElement("canvas").getContext("webgl2")) {
      queueMicrotask(() => onProblem("webgl"));
      return;
    }
    import("./map-canvas")
      .then(({ createMap }) => {
        if (cancelled) return;
        map.current = createMap(container, {
          theme: mode,
          camera: camera.current,
          still: matchMedia("(prefers-reduced-motion: reduce)").matches,
          onReady: () => setReady((n) => n + 1),
          onProblem: () => onProblem("tiles"),
          onOpen: (href) => router.push(href),
        });
      })
      .catch(() => !cancelled && onProblem("map"));
    return () => {
      cancelled = true;
      camera.current = map.current?.camera() ?? camera.current;
      map.current?.remove();
      map.current = null;
      delete container.dataset.idle;
      setReady(0);
    };
  }, [mode, router, onProblem]);

  useEffect(() => {
    if (!ready) return;
    map.current?.setPlaces(results);
    // A new filter moves the map to its results; a new sort or theme leaves it where it was
    if (fitted.current !== filterKey) {
      // Without filters: the whole country, not the bounds of the outermost points
      map.current?.fit(filterKey ? results : null);
      fitted.current = filterKey;
    }
  }, [ready, results, filterKey]);

  const light = (id: string | null) => map.current?.highlight(id);
  const show = (id: string) => {
    setOpen(false);
    frame.current?.scrollIntoView({ block: "nearest" });
    map.current?.show(id);
  };

  return (
    <div className="flex flex-col gap-x-8 gap-y-6 max-tab:relative max-tab:-mx-gutter max-tab:h-[80svh] max-tab:min-h-[440px] max-tab:pb-14 wide:grid wide:h-[clamp(560px,calc(100svh-48px),880px)] wide:grid-cols-[minmax(0,1fr)_380px]">
      <section
        aria-label="Map"
        className="relative h-[62svh] min-h-[380px] max-wide:-mx-gutter max-tab:mx-0 max-tab:h-full max-tab:min-h-0 wide:h-full"
      >
        {/* MapLibre sets position on its container, so it is sized rather than placed */}
        <div ref={frame} data-map className="size-full scroll-mt-2" />
        {!ready && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center border border-current">
            Loading the map…
          </p>
        )}
      </section>

      <section
        aria-label="Results"
        className="min-h-0 max-tab:absolute max-tab:inset-x-0 max-tab:bottom-0 max-tab:z-10 max-tab:flex max-tab:max-h-[75%] max-tab:flex-col max-tab:border-t-2 max-tab:border-current max-tab:bg-ground wide:overflow-y-auto wide:pr-2"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !open) return;
          setOpen(false);
          handle.current?.focus();
        }}
      >
        <button
          ref={handle}
          type="button"
          aria-expanded={open}
          aria-controls="map-list"
          onClick={() => setOpen(!open)}
          className="flex min-h-14 w-full shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5 font-display text-xl tab:hidden"
        >
          <span aria-hidden="true" className="h-0.5 w-10 bg-current" />
          {open ? "Hide the list" : "Show the list"}
        </button>
        <div
          id="map-list"
          className={`max-tab:min-h-0 max-tab:overflow-y-auto max-tab:px-gutter ${open ? "" : "max-tab:hidden"}`}
        >
          <ul className="border-b border-current">
            {results.slice(0, shown).map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-2 border-t border-current"
                onMouseEnter={() => light(entry.id)}
                onMouseLeave={() => light(null)}
                onFocus={() => light(entry.id)}
                onBlur={() => light(null)}
              >
                <Link
                  href={`/places/${entry.slug}`}
                  prefetch={false}
                  className="min-w-0 flex-1 py-3 hover:text-accent"
                >
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-display text-[21px] leading-tight">{entry.name}</span>
                    {entry.nameAr && (
                      <span lang="ar" dir="rtl" className="font-arabic text-[19px] leading-snug">
                        {entry.nameAr}
                      </span>
                    )}
                  </span>
                  <span className="block text-sm">{governorates[entry.governorate]}</span>
                </Link>
                <button
                  type="button"
                  aria-label={`Show ${entry.name} on the map`}
                  title="Show on the map"
                  onClick={() => show(entry.id)}
                  className="grid size-11 shrink-0 cursor-pointer place-items-center"
                >
                  <Star fill="var(--color-ink)" className="size-9" />
                </button>
              </li>
            ))}
          </ul>
          {results.length > shown && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
              <button type="button" className={button.underline} onClick={onMore}>
                Show {Math.min(24, results.length - shown)} more
              </button>
              <p className="text-sm">
                {Math.min(shown, results.length)} of {results.length.toLocaleString("en")} listed
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
