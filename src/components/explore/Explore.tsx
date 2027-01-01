"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { button } from "@/components/Button";
import { PlaceTile } from "@/components/PlaceTile";
import { Star } from "@/components/Star";
import { prepare, type Prepared, readFilters, search } from "@/lib/search";
import { update, useStored } from "@/lib/storage";
import type { SearchEntry } from "@/types";
import type { MapProblem } from "./MapPane";
import { Toolbar } from "./Toolbar";

const MAP_PROBLEMS: Record<MapProblem, string> = {
  tiles: "The map background could not be loaded.",
  map: "The map could not be loaded.",
  webgl: "This browser cannot draw the map, because WebGL is not available.",
};

const MapPane = dynamic(() => import("./MapPane").then((m) => m.MapPane), { ssr: false });

const STEP = 24;

export type First = { entry: SearchEntry; image: { file: string; color?: string } };
type Props = { first: First[]; total: number };

// Kept outside the component so that going back from a place finds the same list, at once
let loaded: Prepared[] | null = null;
let memory = { key: "", shown: STEP };

async function loadIndex() {
  const response = await fetch("/search-index.json");
  if (!response.ok) throw new Error(`search index: ${response.status}`);
  return (loaded = prepare((await response.json()) as SearchEntry[]));
}

export function Explore(props: Props) {
  // A static export renders the fallback: the unfiltered first results, photos included
  return (
    <Suspense fallback={<View {...props} params={new URLSearchParams()} />}>
      <FromUrl {...props} />
    </Suspense>
  );
}

function FromUrl(props: Props) {
  const params = useSearchParams();
  return <View {...props} params={params} live />;
}

function View({
  first,
  total,
  params,
  live = false,
}: Props & { params: { get(name: string): string | null; toString(): string }; live?: boolean }) {
  const filters = readFilters(params);
  const { q, category, governorate, sort } = filters;
  const stored = useStored().prefs.view;
  const param = params.get("view");
  const view = param === "map" || param === "grid" ? param : live ? stored : "grid";

  const [index, setIndex] = useState(loaded);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!live || loaded) return;
    let current = true;
    loadIndex().then(
      (list) => current && setIndex(list),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [live, attempt]);

  const results = useMemo(
    () => (index ? search(index, { q, category, governorate, sort }) : null),
    [index, q, category, governorate, sort],
  );

  const [mapProblem, setMapProblem] = useState<MapProblem | null>(null);

  const key = [q, category, governorate, sort].join("|");
  const [page, setPage] = useState(() => (live ? memory : { key: "", shown: STEP }));
  const shown = page.key === key ? page.shown : STEP;
  const more = () => {
    memory = { key, shown: shown + STEP };
    setPage(memory);
  };

  const input = useRef<HTMLInputElement>(null);
  const focus = params.get("focus") === "search";
  useEffect(() => {
    if (!live || !(focus || location.hash === "#search")) return;
    input.current?.focus();
    if (focus) write({ focus: "" }, "replace");
  }, [live, focus]);
  useEffect(() => {
    const onHash = () => location.hash === "#search" && input.current?.focus();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const filtered = q.trim() !== "" || category !== "" || governorate !== "";
  const clear = () => {
    write({ q: "", category: "", governorate: "", sort: "" });
    if (input.current) input.current.value = "";
    input.current?.focus();
  };

  const images = useMemo(() => new Map(first.map((f) => [f.entry.id, f.image])), [first]);
  const tiles: First[] | null = results
    ? results
        .slice(0, shown)
        .map((entry) => ({ entry, image: images.get(entry.id) ?? { file: entry.id } }))
    : filtered || sort !== "fame"
      ? null
      : first;
  const count = results?.length ?? (tiles ? total : null);
  const status =
    count !== null
      ? `${count.toLocaleString("en")} ${count === 1 ? "place" : "places"}`
      : failed
        ? ""
        : "Loading places…";

  const grid = tiles && (
    <>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-x-8 gap-y-10 max-tab:grid-cols-2 max-tab:gap-x-4 max-tab:gap-y-7">
        {tiles.map(({ entry, image }, i) => (
          <li key={entry.id}>
            <PlaceTile entry={entry} image={image} priority={i === 0} />
          </li>
        ))}
      </ul>
      {results && results.length > tiles.length && (
        <div className="mt-14 flex flex-col items-center gap-3">
          <button type="button" className={button.primary} onClick={more}>
            Show {Math.min(STEP, results.length - tiles.length)} more
          </button>
          <p className="text-sm">
            {tiles.length} of {results.length.toLocaleString("en")} shown
          </p>
        </div>
      )}
    </>
  );

  return (
    <>
      <Toolbar
        inputRef={input}
        filters={filters}
        view={view}
        onChange={write}
        onView={(next) => {
          update((s) => ({ ...s, prefs: { ...s.prefs, view: next } }));
          write({ view: next });
        }}
        onClear={filtered || sort !== "fame" ? clear : undefined}
        status={status}
      />

      {failed && !index && (
        <div role="alert" className="mt-2 mb-8 flex flex-wrap items-center gap-x-6 gap-y-2">
          <p>
            The list of places could not be loaded, so search, filters and the map are not
            available.
          </p>
          <button
            type="button"
            className={button.underline}
            onClick={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}

      {results?.length === 0 ? (
        <div className="flex flex-col items-start gap-5 border-t border-current py-16">
          <Star fill="#1C1812" />
          <h2 className="font-display text-[clamp(32px,4vw,52px)] leading-[1.05] text-balance">
            Nothing here yet.
          </h2>
          <p className="max-w-[480px]">
            No place matches all of that. Try a shorter name, or another governorate.
          </p>
          <button type="button" className={button.primary} onClick={clear}>
            Clear filters
          </button>
        </div>
      ) : view !== "map" ? (
        grid
      ) : mapProblem ? (
        <>
          <div
            role="alert"
            data-map-problem
            className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            <p>{MAP_PROBLEMS[mapProblem]} The places are shown as a grid instead.</p>
            {mapProblem !== "webgl" && (
              <button
                type="button"
                className={button.underline}
                onClick={() => setMapProblem(null)}
              >
                Try the map again
              </button>
            )}
          </div>
          {grid}
        </>
      ) : (
        results && (
          <MapPane
            results={results}
            filterKey={filtered ? [q.trim(), category, governorate].join("|") : ""}
            shown={shown}
            onMore={more}
            onProblem={setMapProblem}
          />
        )
      )}
    </>
  );
}

// Next.js keeps useSearchParams in step with the native history methods
function write(changes: Record<string, string>, mode: "push" | "replace" = "push") {
  const params = new URLSearchParams(location.search);
  for (const [name, value] of Object.entries(changes)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  const query = params.toString();
  const url = query ? `?${query}` : location.pathname;
  if (url !== (location.search || location.pathname))
    history[mode === "push" ? "pushState" : "replaceState"](null, "", url);
}
