"use client";

import { savedCount, useStored } from "@/lib/storage";

export function SavedCount() {
  const count = savedCount(useStored());
  // The width is held from the start, so the number arrives without moving anything
  return (
    <span className="ml-1.5 inline-block min-w-[3ch] text-left text-gold tabular-nums">
      {count > 0 && (
        <>
          <span aria-hidden="true">{count}</span>
          <span className="sr-only">, {count === 1 ? "1 place" : `${count} places`}</span>
        </>
      )}
    </span>
  );
}
