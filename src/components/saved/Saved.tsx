"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { button } from "@/components/Button";
import { Empty } from "@/components/Empty";
import { Header } from "@/components/Header";
import { governorates } from "@/content/taxonomy";
import { type List, toggle, useStorageBlocked, useStored } from "@/lib/storage";
import type { SearchEntry } from "@/types";
import { RandomLink } from "./RandomLink";
import { loadIndex } from "./search-index";
import { VisitedMap } from "./VisitedMap";

const LISTS: { list: List; title: string; none: string }[] = [
  { list: "favorites", title: "Favourites", none: "No favourites yet." },
  { list: "visited", title: "Visited", none: "Nothing marked as visited yet." },
  { list: "bucket", title: "Bucket list", none: "Your bucket list is empty." },
];

const LOCAL =
  "These lists live only in this browser. Clearing its data removes them, and other devices do not see them.";

const heading = "font-display text-[clamp(32px,3.4vw,48px)] leading-[1.08] text-balance";

const never = () => () => {};
const collator = new Intl.Collator("en");

export function Saved() {
  const stored = useStored();
  const blocked = useStorageBlocked();
  // The server has no lists: without this, "nothing saved" would flash before they are read
  const ready = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const wanted = LISTS.some(({ list }) => stored[list].length > 0);

  const [index, setIndex] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!wanted || index) return;
    let current = true;
    loadIndex().then(
      (entries) => current && setIndex(entries),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [wanted, index, attempt]);

  // Removed rows stay in place until the page is left, so that each can be undone.
  // The value says whether the place was also on the bucket list.
  const [removed, setRemoved] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [announcement, setAnnouncement] = useState("");

  const rows = LISTS.map((section) => {
    const all = (index ?? []).filter(
      (p) => stored[section.list].includes(p.id) || removed.has(`${section.list}:${p.id}`),
    );
    all.sort((a, b) => collator.compare(a.name, b.name));
    return { ...section, all, saved: all.filter((p) => stored[section.list].includes(p.id)) };
  });
  const empty = ready && (!wanted || index !== null) && rows.every((r) => r.all.length === 0);

  if (empty) {
    return (
      <Empty title="Nothing saved yet." text={`Open a place and mark it. ${LOCAL}`}>
        {blocked && <p>Saving is blocked: your lists last only for this visit.</p>}
        <Link href="/explore" prefetch={false} className={button.primary}>
          Explore places
        </Link>
        <RandomLink />
      </Empty>
    );
  }

  const press = (list: List, title: string, { id, name }: SearchEntry, undo: boolean) => {
    const key = `${list}:${id}`;
    const next = new Map(removed);
    if (undo) {
      toggle(list, id, true);
      if (removed.get(key)) toggle("bucket", id, true);
      next.delete(key);
    } else {
      next.set(key, list === "visited" && stored.bucket.includes(id));
      toggle(list, id, false);
    }
    setRemoved(next);
    setAnnouncement(`${name} ${undo ? "put back in" : "removed from"} ${title}.`);
  };

  const visited = rows[1]!.saved;
  const reached = new Set(visited.map((p) => p.governorate)).size;

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        <div className="px-gutter pt-[clamp(28px,3.6vw,52px)] pb-[clamp(32px,4vw,56px)]">
          <h1 className="font-display text-[clamp(40px,4.5vw,64px)] leading-[1.02] tracking-[-.012em] text-balance">
            Your places.
          </h1>
          <p className="mt-4 max-w-[560px]">{LOCAL}</p>
          {blocked && (
            <p className="mt-2 font-normal">
              Saving is blocked: your lists last only for this visit.
            </p>
          )}
          {index && (
            <nav aria-label="Your lists" className="mt-6 flex flex-wrap gap-x-8">
              {rows.map(({ list, title, saved }) => (
                <a
                  key={list}
                  href={`#${list}`}
                  className="flex min-h-11 items-center gap-2 font-display text-xl hover:text-accent"
                >
                  {title}
                  <span className="font-sans text-[15px] tabular-nums">{saved.length}</span>
                </a>
              ))}
            </nav>
          )}
        </div>

        {!index ? (
          <div className="min-h-[50svh] border-t border-current px-gutter py-10" role="status">
            {!ready ? (
              <noscript>Your saved places need JavaScript.</noscript>
            ) : failed ? (
              <>
                <p className="mb-4">
                  The names of your places did not load. Your lists are still saved.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false);
                    setAttempt(attempt + 1);
                  }}
                  className={button.primary}
                >
                  Try again
                </button>
              </>
            ) : (
              <p>Loading your places…</p>
            )}
          </div>
        ) : (
          <>
            {rows.map(({ list, title, none, all, saved }) => (
              <section
                key={list}
                id={list}
                aria-labelledby={`${list}-title`}
                className="grid gap-x-[clamp(32px,6vw,96px)] gap-y-5 border-t border-current px-gutter py-[clamp(40px,5vw,72px)] wide:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
              >
                <h2 id={`${list}-title`} className={heading}>
                  {title} <span className="font-sans text-xl tabular-nums">({saved.length})</span>
                </h2>
                {all.length === 0 ? (
                  <p>{none}</p>
                ) : (
                  <ul className="border-b border-current">
                    {all.map((place) => {
                      const gone = !stored[list].includes(place.id);
                      return (
                        <li
                          key={place.id}
                          className="flex items-center justify-between gap-4 border-t border-current py-2"
                        >
                          {gone ? (
                            <span className="py-[7px]">{place.name} removed.</span>
                          ) : (
                            <Link
                              href={`/places/${place.slug}`}
                              prefetch={false}
                              className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-0.5 py-[7px] hover:text-accent"
                            >
                              <span className="font-display text-[25px] leading-tight wrap-anywhere">
                                {place.name}
                              </span>
                              {place.nameAr && (
                                <span
                                  lang="ar"
                                  dir="rtl"
                                  className="font-arabic text-[21px] leading-tight"
                                >
                                  {place.nameAr}
                                </span>
                              )}
                              <span className="text-sm max-tab:basis-full tab:ml-auto">
                                {governorates[place.governorate]}
                              </span>
                            </Link>
                          )}
                          <button
                            type="button"
                            aria-label={
                              gone
                                ? `Undo removing ${place.name} from ${title}`
                                : `Remove ${place.name} from ${title}`
                            }
                            onClick={() => press(list, title, place, gone)}
                            className="min-h-11 min-w-[5.5rem] shrink-0 cursor-pointer border border-current px-3 text-sm font-normal hover:text-accent"
                          >
                            {gone ? "Undo" : "Remove"}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ))}

            <section
              aria-labelledby="progress"
              className="on-dark grid items-center gap-x-[clamp(32px,6vw,96px)] gap-y-10 border-y border-cream/20 bg-night px-gutter py-[clamp(56px,7vw,104px)] wide:grid-cols-2"
            >
              <div>
                <h2 id="progress" className={`${heading} mb-8`}>
                  How far you have been
                </h2>
                <dl className="border-b border-cream/40">
                  {[
                    ["Places visited", visited.length, index.length],
                    ["Governorates", reached, Object.keys(governorates).length],
                  ].map(([term, count, total]) => (
                    <div
                      key={term}
                      className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-cream/40 py-[15px]"
                    >
                      <dt className="text-sm text-mist">{term}</dt>
                      <dd className="font-display text-[34px] leading-tight tabular-nums">
                        {count} <span className="text-xl text-mist">of {total}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-8">
                  <RandomLink />
                </div>
              </div>
              <div className="w-full max-w-[540px] justify-self-center">
                <VisitedMap places={visited} />
              </div>
            </section>
          </>
        )}
        <p role="status" className="sr-only">
          {announcement}
        </p>
      </main>
    </>
  );
}
