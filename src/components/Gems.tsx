"use client";

import Link from "next/link";
import { useState } from "react";
import { Scene, type SceneImage } from "./Scene";

export type Gem = {
  name: string;
  nameAr: string;
  note: string;
  km: number;
  href?: string;
  scene: SceneImage;
};

export function Gems({ gems, children }: { gems: Gem[]; children: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState([0]);

  return (
    <section
      id="gems"
      className="grid grid-cols-[repeat(auto-fit,minmax(min(480px,100%),1fr))] items-end gap-x-[clamp(32px,6vw,96px)] gap-y-10 px-gutter py-[clamp(64px,7vw,104px)]"
    >
      <div>
        {children}
        <ul className="border-b border-current">
          {gems.map((gem, i) => (
            <li key={gem.name} className="border-t border-current">
              <button
                type="button"
                aria-pressed={i === active}
                onClick={() => {
                  setActive(i);
                  if (!seen.includes(i)) setSeen([...seen, i]);
                }}
                className="flex min-h-[58px] w-full cursor-pointer flex-wrap items-baseline gap-x-4 gap-y-0.5 py-3.5 text-left hover:text-accent aria-pressed:text-accent"
              >
                <span className="font-display text-[27px] leading-tight max-tab:text-[25px]">
                  {gem.name}
                </span>
                <span lang="ar" dir="rtl" className="font-arabic text-[22px] leading-tight">
                  {gem.nameAr}
                </span>
                <span className="ml-auto text-sm">{gem.km} km from Cairo</span>
              </button>
              {i === active && (
                <div className="-mt-2 max-w-[520px] pb-3.5 text-base">
                  <p>{gem.note}</p>
                  {gem.href && (
                    <Link
                      href={gem.href}
                      prefetch={false}
                      className="mt-2 inline-block border-b border-current py-1 text-[15px] font-normal hover:text-accent"
                    >
                      About this place
                    </Link>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative h-[700px] overflow-hidden bg-night max-tab:h-[340px]">
        {gems.map((gem, i) => (
          <div
            key={gem.name}
            aria-hidden={i !== active}
            className={`absolute inset-0 transition-opacity duration-900 ${i === active ? "" : "opacity-0"}`}
          >
            <Scene
              scene={gem.scene}
              className="absolute inset-0"
              sizes="(max-width: 1080px) 100vw, 50vw"
              load={seen.includes(i) ? "lazy" : "never"}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
