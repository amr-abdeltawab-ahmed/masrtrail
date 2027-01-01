"use client";

import { useState } from "react";
import { RandomLink } from "@/components/saved/RandomLink";
import { type List, toggle, useStorageBlocked, useStored } from "@/lib/storage";

const HEART =
  "M10 17C5 13.8 2.5 10.8 2.5 7.6a3.9 3.9 0 0 1 7.5-1.5 3.9 3.9 0 0 1 7.5 1.5c0 3.2-2.5 6.2-7.5 9.4Z";

const svg = {
  "aria-hidden": true,
  width: 20,
  height: 20,
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  className: "shrink-0",
} as const;

// Each icon fills when pressed, so the state does not rest on colour
const TOGGLES: { list: List; label: string; icon: (on: boolean) => React.ReactNode }[] = [
  {
    list: "favorites",
    label: "Favourite",
    icon: (on) => <path d={HEART} fill={on ? "currentColor" : "none"} />,
  },
  {
    list: "visited",
    label: "Visited",
    icon: (on) => (
      <>
        <circle cx="10" cy="10" r="7.5" fill={on ? "currentColor" : "none"} />
        <path d="M6.5 10.2l2.4 2.4 4.6-5" stroke={on ? "var(--text)" : "currentColor"} />
      </>
    ),
  },
  {
    list: "bucket",
    label: "Bucket list",
    icon: (on) => <path d="M5 2.8h10v14.4l-5-3.8-5 3.8Z" fill={on ? "currentColor" : "none"} />,
  },
];

const control =
  "flex min-h-12 cursor-pointer items-center justify-center gap-2.5 border border-current px-4 text-[15px] font-normal";

export function PlaceActions({ place }: { place: { id: string; slug: string; name: string } }) {
  const stored = useStored();
  const blocked = useStorageBlocked();
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");

  const share = async () => {
    setMessage("");
    setLink("");
    const url = `${location.origin}/places/${place.slug}`;
    if (navigator.share) {
      try {
        return await navigator.share({ title: place.name, url });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      setLink(url);
      setMessage("Copy the link below.");
    }
  };

  return (
    <div className="mt-10">
      <div
        role="group"
        aria-label={`Save or share ${place.name}`}
        className="grid grid-cols-2 gap-2 tab:flex tab:flex-wrap"
      >
        {TOGGLES.map(({ list, label, icon }) => {
          const on = stored[list].includes(place.id);
          return (
            <button
              key={list}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(list, place.id)}
              className={`${control} hover:border-accent aria-pressed:border-text aria-pressed:bg-text aria-pressed:text-ground`}
            >
              <svg {...svg}>{icon(on)}</svg>
              {label}
            </button>
          );
        })}
        <button type="button" onClick={share} className={`${control} hover:border-accent`}>
          <svg {...svg}>
            <path d="M10 12.5V2.8M6.5 6L10 2.5 13.5 6M6 9H4v8.2h12V9h-2" />
          </svg>
          Share
        </button>
      </div>
      <p role="status" className="mt-2 min-h-[1.65em] text-sm">
        {message || (blocked && "Saving is blocked: your lists last only for this visit.")}
      </p>
      {link && (
        <input
          readOnly
          value={link}
          aria-label="Link to this place"
          onFocus={(event) => event.target.select()}
          autoFocus
          className="mb-2 min-h-11 w-full border border-current bg-transparent px-3 text-[15px]"
        />
      )}
      <RandomLink currentId={place.id} />
    </div>
  );
}
