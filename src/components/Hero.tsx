"use client";

import { useState } from "react";
import type { heroChapters } from "@/content/home";
import { Scene } from "./Scene";

type Props = { chapters: typeof heroChapters; children: React.ReactNode };

export function Hero({ chapters, children }: Props) {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState([0]);

  return (
    <div className="on-dark relative flex min-h-[900px] flex-col overflow-hidden bg-night">
      {chapters.map(({ label, scene }, i) => (
        <div
          key={label}
          aria-hidden={i !== active}
          className={`absolute inset-0 transition-opacity duration-900 ${i === active ? "" : "opacity-0"}`}
        >
          <Scene
            scene={scene}
            className="absolute inset-0"
            sizes="(max-width: 760px) 250vw, 100vw"
            load={i === 0 ? "now" : seen.includes(i) ? "lazy" : "never"}
          />
        </div>
      ))}
      <div aria-hidden="true" className="hero-shade pointer-events-none absolute inset-0" />
      {children}
      <div
        role="group"
        aria-label="Preview a chapter"
        className="relative flex flex-wrap px-gutter pb-[34px] max-tab:flex-nowrap max-tab:[scrollbar-width:none] max-tab:overflow-x-auto max-tab:pt-1"
      >
        {chapters.map(({ label }, i) => (
          <button
            key={label}
            type="button"
            aria-pressed={i === active}
            onClick={() => {
              setActive(i);
              if (!seen.includes(i)) setSeen([...seen, i]);
            }}
            className="min-h-[60px] flex-[1_1_130px] cursor-pointer border-t-2 border-cream/40 pt-4 pr-4 text-left text-[15px] leading-[1.4] font-normal whitespace-nowrap -outline-offset-2 hover:text-gold aria-pressed:border-gold max-tab:flex-none"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
