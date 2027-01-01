"use client";

import { useEffect } from "react";
import {
  getSnapshot,
  subscribe,
  type Theme,
  update,
  useStorageBlocked,
  useStored,
} from "@/lib/storage";

const OPTIONS: [Theme, string][] = [
  ["system", "System"],
  ["light", "Light"],
  ["dark", "Dark"],
];

const apply = () => {
  const { theme } = getSnapshot().prefs;
  if (theme === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
};

export function ThemeToggle() {
  const { theme } = useStored().prefs;
  const blocked = useStorageBlocked();
  // Also follows a change made in another tab
  useEffect(() => subscribe(apply), []);

  return (
    <div role="group" aria-label="Theme" className="flex flex-wrap items-center gap-x-1 text-sm">
      <span className="mr-3">Theme</span>
      {OPTIONS.map(([option, label]) => (
        <button
          key={option}
          type="button"
          aria-pressed={theme === option}
          onClick={() => update((s) => ({ ...s, prefs: { ...s.prefs, theme: option } }))}
          className="min-h-11 min-w-11 cursor-pointer border-b border-transparent px-2 aria-pressed:border-gold aria-pressed:text-gold"
        >
          {label}
        </button>
      ))}
      {blocked && (
        <span className="basis-full">This browser does not let us save your choice.</span>
      )}
    </div>
  );
}
