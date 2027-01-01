"use client";

import Link from "next/link";
import { categories, governorates } from "../content/taxonomy";
import type { SearchEntry } from "../types";

type Props = {
  entry: SearchEntry;
  image: { file: string; color?: string };
  note?: string; // instead of the governorate
  priority?: boolean; // the first photo on the screen
};

export function PlaceTile({ entry, image, note, priority = false }: Props) {
  return (
    <Link
      href={`/places/${entry.slug}`}
      prefetch={false}
      className="group flex h-full flex-col border-b border-current pb-3.5 hover:text-accent"
    >
      <span
        className="relative mb-3 grid aspect-[4/3] place-items-center overflow-hidden bg-mist text-sm text-ink"
        style={{ backgroundColor: image.color }}
      >
        {/* Seen while the photo is missing */}
        <span aria-hidden="true" className="bg-sand px-2 py-0.5">
          {categories[entry.category].label}
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, sizes made in advance */}
        <img
          // The second check covers a photo that failed before the script ran
          ref={(img) => {
            if (img?.complete && !img.naturalWidth) img.hidden = true;
          }}
          onError={(event) => (event.currentTarget.hidden = true)}
          src={`/places/${image.file}-480.avif`}
          alt=""
          width={480}
          height={360}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          className="absolute inset-0 size-full object-cover transition-opacity duration-200 group-hover:opacity-90"
        />
      </span>
      <span className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
        <span className="font-display text-[25px] leading-tight max-tab:text-[19px]">
          {entry.name}
        </span>
        {entry.nameAr && (
          <span lang="ar" dir="rtl" className="font-arabic text-[21px] leading-snug">
            {entry.nameAr}
          </span>
        )}
      </span>
      <span className="mt-auto pt-1.5 text-sm font-normal">
        {note ?? governorates[entry.governorate] ?? entry.governorate}
      </span>
    </Link>
  );
}
