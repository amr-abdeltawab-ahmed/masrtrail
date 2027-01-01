"use client";

import { type RefObject, useEffect, useRef } from "react";
import { categories, collections, governorates } from "@/content/taxonomy";
import type { Filters } from "@/lib/search";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  filters: Filters;
  view: "grid" | "map";
  onChange: (changes: Record<string, string>, mode?: "push" | "replace") => void;
  onView: (view: "grid" | "map") => void;
  onClear?: () => void;
  status: string;
};

const field =
  "w-full cursor-pointer appearance-none rounded-none border-b border-current bg-ground pr-7 font-display text-ellipsis";

function Select({
  id,
  label,
  value,
  fallback,
  onChange,
  children,
  inline = false,
}: {
  id: string;
  label: string;
  value: string;
  fallback: string; // the value that the address leaves out
  onChange: (value: string) => void;
  children: React.ReactNode;
  inline?: boolean;
}) {
  // Uncontrolled, like the search field: a controlled select jumps back to the old value until
  // the new address has rendered, and on a slow device the next choice is then lost.
  const select = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const now = new URLSearchParams(location.search).get(id) || fallback;
    const element = select.current!;
    element.value = now;
    if (element.selectedIndex < 0) element.value = fallback;
  }, [id, value, fallback]);
  return (
    <div className={inline ? "flex items-center gap-3" : "min-w-0"}>
      <label htmlFor={id} className="block text-sm font-normal">
        {label}
      </label>
      <div className="relative">
        <select
          ref={select}
          id={id}
          defaultValue={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${field} ${inline ? "h-11 text-lg" : "h-12 text-xl max-tab:text-lg"}`}
        >
          {children}
        </select>
        <svg
          aria-hidden="true"
          width="12"
          height="8"
          viewBox="0 0 12 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="pointer-events-none absolute top-1/2 right-1 -translate-y-1/2"
        >
          <path d="M1 1l5 5 5-5" />
        </svg>
      </div>
    </div>
  );
}

const governorateOptions = Object.entries(governorates).sort((a, b) => a[1].localeCompare(b[1]));

export function Toolbar({ inputRef, filters, view, onChange, onView, onClear, status }: Props) {
  const { q, category, governorate, sort } = filters;

  // The field is uncontrolled and follows the address only from outside: a link or back and
  // forward. While it has focus the typed text wins, because on a slow device a late render can
  // still put an older address back for a moment.
  useEffect(() => {
    const input = inputRef.current;
    const now = new URLSearchParams(location.search).get("q") ?? "";
    if (input && input !== document.activeElement && input.value !== now) input.value = now;
  }, [q, inputRef]);
  useEffect(() => {
    const restore = () => {
      const now = new URLSearchParams(location.search).get("q") ?? "";
      if (inputRef.current) inputRef.current.value = now;
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [inputRef]);

  return (
    <>
      <div className="grid grid-cols-2 gap-x-8 gap-y-3 border-y border-current py-4 max-tab:gap-x-5 wide:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))]">
        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="col-span-2 wide:col-span-1"
        >
          <label htmlFor="search" className="block text-sm font-normal">
            Search
          </label>
          <input
            ref={inputRef}
            id="search"
            type="search"
            dir="auto"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Karnak, الأزهر"
            defaultValue={q}
            onChange={(e) => onChange({ q: e.target.value }, "replace")}
            className="h-12 w-full rounded-none border-b border-current bg-transparent font-display text-[25px] placeholder:text-current/60 max-tab:text-xl"
          />
        </form>
        <Select
          id="category"
          fallback=""
          label="Category"
          value={category}
          onChange={(value) => onChange({ category: value })}
        >
          <option value="">All places</option>
          {collections.map((c) =>
            c.categories.length > 1 ? (
              <optgroup key={c.id} label={c.label}>
                <option value={c.id}>{c.label}: all</option>
                {c.categories.map((id) => (
                  <option key={id} value={id}>
                    {categories[id].plural}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ),
          )}
        </Select>
        <Select
          id="governorate"
          fallback=""
          label="Governorate"
          value={governorate}
          onChange={(value) => onChange({ governorate: value })}
        >
          <option value="">All of Egypt</option>
          {governorateOptions.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-x-8 gap-y-1 py-2">
        <p aria-live="polite" className="mr-auto text-[15px] font-normal">
          {status}
        </p>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 cursor-pointer border-b border-current text-[15px] font-normal hover:text-accent max-tab:order-last"
          >
            Clear filters
          </button>
        )}
        <div className="max-tab:order-last max-tab:mr-auto">
          <Select
            id="sort"
            fallback="fame"
            label="Sort"
            inline
            value={sort}
            onChange={(value) => onChange({ sort: value === "fame" ? "" : value })}
          >
            <option value="fame">{q.trim() ? "Best match" : "Best known"}</option>
            <option value="name">A to Z</option>
            <option value="north">North to south</option>
          </Select>
        </div>
        <div role="group" aria-label="View" className="flex gap-5">
          {(["grid", "map"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => onView(option)}
              className="group flex min-h-11 min-w-11 cursor-pointer items-center justify-center font-display text-xl hover:text-accent aria-pressed:text-accent"
            >
              <span
                aria-hidden="true"
                className="h-px w-0 bg-current transition-[width,margin] duration-200 group-aria-pressed:mr-3 group-aria-pressed:w-7"
              />
              {option === "grid" ? "Grid" : "Map"}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
