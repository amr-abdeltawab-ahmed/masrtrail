import { scenes } from "@/content/home";
import { MAKER } from "./place/content";
import { Scene } from "./Scene";
import { ThemeToggle } from "./ThemeToggle";

const CHAPTERS = [
  ["temples", "Temples and monuments"],
  ["cairo", "Historic Cairo"],
  ["sea", "The Red Sea"],
  ["aswan", "Aswan and Nubia"],
  ["desert", "The deserts"],
  ["gems", "Hidden gems"],
];

const title = "mb-3.5 font-display text-[21px] text-gold";

export function Footer() {
  return (
    <>
      <div aria-hidden="true">
        <Scene scene={scenes.pattern} className="relative h-[220px]" />
      </div>
      <footer className="on-dark bg-night px-gutter pt-[clamp(56px,6vw,88px)] pb-10 text-[15px]">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] gap-x-[clamp(32px,5vw,80px)] gap-y-12">
          <div>
            <p className="mb-[18px] font-display text-[38px] leading-tight">
              MasrTrail{" "}
              <span lang="ar" dir="rtl" className="font-arabic">
                مصر
              </span>
            </p>
            <p className="max-w-80">
              Discover Egypt, one place at a time. An open atlas of the country’s sites, cities,
              coasts and landscapes.
            </p>
          </div>
          <nav aria-label="Chapters">
            <p className={title}>Explore</p>
            <ul>
              {CHAPTERS.map(([id, label]) => (
                <li key={id}>
                  <a href={`/#${id}`} className="block py-[7px] hover:text-gold">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className={title}>Open source</p>
            <p>
              MasrTrail is built in the open. The code and the place data will be free to use,
              correct and extend.
            </p>
            <p className="mt-3">
              Made by{" "}
              <a href={MAKER.website} className="border-b border-current hover:text-gold">
                {MAKER.name}
              </a>
            </p>
          </div>
          <div>
            <p className={title}>Sources</p>
            <p>
              Place data from Wikidata. Reading from Wikipedia. Photographs from Wikimedia Commons,
              each credited to its photographer. Coastline, Nile and borders from Natural Earth.
            </p>
          </div>
        </div>
        <div className="mt-10">
          <ThemeToggle />
        </div>
      </footer>
    </>
  );
}
