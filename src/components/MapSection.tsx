"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { type Collection, collections, type MapPlace, scenes } from "@/content/home";
import { button } from "./Button";
import { Scene } from "./Scene";
import { Star } from "./Star";

export type PlacedPlace = MapPlace & { href?: string; km: number };

// The design’s nudges alone leave close markers on top of each other: a quarter of the spread
// is added on wide screens, and all of it (--narrow: 1) on phones
const position = ({ lat, lng, nudge = [0, 0], spread = [0, 0] }: MapPlace) => {
  const x = (((lng - 19.5) * 86 * 0.891 + nudge[0]) / 1440) * 100;
  const y = (((32.6 - lat) * 86 + nudge[1]) / 980) * 100;
  return {
    left: `calc(${x}% + var(--narrow, 0.25) * ${spread[0]}px)`,
    top: `calc(${y}% + var(--narrow, 0.25) * ${spread[1]}px)`,
  };
};

const inCollection = (place: MapPlace, name: (typeof collections)[number]) =>
  name === "All places" || place.collections.includes(name as Collection);

export function MapSection({ places }: { places: PlacedPlace[] }) {
  const [collection, setCollection] = useState<(typeof collections)[number]>("All places");
  const [selected, setSelected] = useState("white");
  const [nearCairo, setNearCairo] = useState(false);
  const current = places.find((p) => p.key === selected)!;

  const random = () => {
    const pool = places.filter((p) => p.key !== selected && (!nearCairo || p.km <= 200));
    setSelected(pool[Math.floor(Math.random() * pool.length)].key);
    setCollection("All places");
  };

  // "Take me somewhere" in the header links to #random, from this page or another
  const onHash = useEffectEvent(() => {
    if (location.hash !== "#random") return;
    random();
    history.replaceState(history.state, "", "#map");
  });
  useEffect(() => {
    const listener = () => onHash();
    window.addEventListener("hashchange", listener);
    // Covers arriving with the hash already there
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return () => window.removeEventListener("hashchange", listener);
  }, []);

  const choose = (name: (typeof collections)[number]) => {
    setCollection(name);
    if (!inCollection(current, name)) setSelected(places.find((p) => inCollection(p, name))!.key);
  };

  return (
    <section
      id="map"
      aria-labelledby="map-title"
      className="on-dark relative overflow-hidden bg-night"
    >
      <span id="random" />
      <div className="grid max-wide:flex max-wide:flex-col">
        <div className="map-panel relative z-[7] flex w-[27.6%] flex-col gap-[26px] pt-[72px] pr-6 pb-12 pl-gutter [grid-area:1/1] max-wide:w-auto max-wide:px-6 max-wide:pt-16 max-wide:pb-7">
          <h2
            id="map-title"
            className="font-display text-[clamp(38px,3.6vw,54px)] leading-[1.04] tracking-[-.01em]"
          >
            Where will you go first?
          </h2>
          <div
            role="group"
            aria-label="Collections"
            className="flex flex-col max-wide:grid max-wide:grid-cols-2 max-wide:gap-x-4"
          >
            {collections.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === collection}
                onClick={() => choose(name)}
                className="group flex min-h-11 cursor-pointer items-center gap-3 py-1 text-left font-display text-xl leading-[1.2] hover:text-gold aria-pressed:text-gold max-tab:text-lg"
              >
                <span
                  aria-hidden="true"
                  className="h-px w-0 shrink-0 bg-gold transition-[width] group-aria-pressed:w-7"
                />
                {name}
              </button>
            ))}
          </div>
          <div className="mt-auto flex flex-col gap-3">
            <button type="button" onClick={random} className={button.primary}>
              Choose a place for me
            </button>
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-normal">
              <input
                type="checkbox"
                checked={nearCairo}
                onChange={(e) => setNearCairo(e.target.checked)}
                className="size-5 accent-gold"
              />
              Within 200 km of Cairo
            </label>
          </div>
        </div>
        <div className="relative aspect-[1440/980] w-full self-start [grid-area:1/1] max-wide:-ml-[43%] max-wide:w-[154%] max-tab:[--narrow:1]">
          <Scene
            scene={scenes.map}
            className="absolute inset-0"
            sizes="(max-width: 1080px) 154vw, 100vw"
          />
          {places.map((p) => {
            const isSelected = p.key === selected;
            const isIn = inCollection(p, collection);
            return (
              <button
                key={p.key}
                type="button"
                aria-label={p.name}
                aria-pressed={isSelected}
                onClick={() => setSelected(p.key)}
                style={position(p)}
                className={`absolute -mt-[22px] -ml-[22px] flex size-11 cursor-pointer items-center justify-center transition-[opacity,scale] duration-300 max-tab:-mt-[13.5px] max-tab:-ml-[13.5px] max-tab:size-[27px] ${
                  isSelected
                    ? "z-[5] scale-[1.35]"
                    : isIn
                      ? "z-[3] scale-90"
                      : "z-[2] scale-[.6] opacity-30"
                }`}
              >
                <Star
                  fill={isSelected ? "#0F6F80" : "#1C1812"}
                  className="shrink-0 max-tab:scale-[.62]"
                />
              </button>
            );
          })}
          {places
            .filter(
              (p) =>
                p.key === selected || (collection !== "All places" && inCollection(p, collection)),
            )
            .map((p) => (
              <span
                key={p.key}
                aria-hidden="true"
                style={position(p)}
                className={`pointer-events-none absolute z-[6] -translate-y-1/2 bg-night px-2.5 py-[5px] text-sm leading-[1.3] font-normal whitespace-nowrap ${
                  p.label === "right" ? "ml-[22px]" : "-ml-[22px] -translate-x-full"
                }`}
              >
                {p.name}
              </span>
            ))}
        </div>
      </div>
      <div
        aria-live="polite"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] items-baseline gap-x-12 gap-y-4 px-gutter pt-8 pb-6"
      >
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-display text-[34px] leading-[1.15]">{current.name}</span>
          <span lang="ar" dir="rtl" className="font-arabic text-[27px] leading-[1.15] text-gold">
            {current.nameAr}
          </span>
        </p>
        <div>
          <p>{current.note}</p>
          {current.href && (
            <Link
              href={current.href}
              prefetch={false}
              className="mt-2 inline-block border-b border-current py-1 text-[15px] font-normal hover:text-gold"
            >
              About this place
            </Link>
          )}
        </div>
        <p className="text-[15px] text-mist">
          {current.region}, {current.lat.toFixed(2)}°N {current.lng.toFixed(2)}°E
          <br />
          {current.km < 25
            ? "In greater Cairo"
            : `${current.km} km from central Cairo, in a straight line`}
        </p>
      </div>
      <details className="px-gutter pb-8">
        <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-normal">
          These places as a list
        </summary>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-x-12">
          {places
            .filter((p) => inCollection(p, collection))
            .map((p) => (
              <li key={p.key} className="border-t border-cream/40">
                <button
                  type="button"
                  aria-pressed={p.key === selected}
                  onClick={() => setSelected(p.key)}
                  className="min-h-11 w-full cursor-pointer py-2 text-left font-display text-xl hover:text-gold aria-pressed:text-gold"
                >
                  {p.name}
                </button>
              </li>
            ))}
        </ul>
      </details>
    </section>
  );
}
