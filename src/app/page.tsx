import Link from "next/link";
import { button } from "@/components/Button";
import { Gems } from "@/components/Gems";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { MapSection } from "@/components/MapSection";
import { RuledList } from "@/components/RuledList";
import { Scene, SceneCredit } from "@/components/Scene";
import {
  aswan,
  cairo,
  type ChapterPlace,
  deserts,
  gems,
  heroChapters,
  mapPlaces,
  photographs,
  redSea,
  scenes,
  temples,
} from "@/content/home";
import { CAIRO, distanceKm } from "@/lib/geo";
import { placeHref } from "@/lib/places";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "MasrTrail: discover Egypt, one place at a time",
  description:
    "An open atlas of Egypt’s temples, cities, coasts and deserts, with place names in English and, for most, in Arabic.",
  path: "/",
});

const heading =
  "font-display text-[clamp(42px,5.2vw,76px)] leading-[1.02] tracking-[-.012em] text-balance";
const linked = (items: ChapterPlace[]) => items.map((p) => ({ ...p, href: placeHref(p.id) }));

export default function Home() {
  const places = mapPlaces.map((p) => ({ ...p, href: placeHref(p.id), km: distanceKm(CAIRO, p) }));
  const gemList = gems.map(({ key, scene }) => {
    const { name, nameAr, note, km, href } = places.find((p) => p.key === key)!;
    return { name, nameAr, note, km, href, scene };
  });

  return (
    <>
      <Hero chapters={heroChapters}>
        <Header overlay />
        <div
          id="main"
          tabIndex={-1}
          className="relative mt-auto flex flex-wrap items-end justify-between gap-x-16 gap-y-8 px-gutter pt-20 pb-10"
        >
          <h1 className="max-w-[880px] flex-[1_1_640px] font-display text-[clamp(50px,7.7vw,112px)] leading-[.98] tracking-[-.018em] text-balance max-tab:flex-auto">
            Egypt is still being discovered.
          </h1>
          <div className="flex flex-[0_1_360px] flex-col gap-6 pb-2.5">
            <p className="text-lg leading-[1.6] font-normal">
              Temples, reefs, oases and old city streets, mapped and told one place at a time.
            </p>
            <div className="flex flex-wrap gap-3.5">
              <a href="#temples" className={button.primary}>
                Begin the journey
              </a>
              <Link href="/explore?view=map" prefetch={false} className={button.underline}>
                Open the map
              </Link>
            </div>
          </div>
        </div>
      </Hero>

      <main>
        <section
          id="temples"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(480px,100%),1fr))] gap-x-[clamp(32px,6vw,96px)]"
        >
          <Scene
            scene={scenes.columns}
            tag
            className="relative h-[1120px] max-tab:h-[460px]"
            sizes="(max-width: 1080px) 100vw, 50vw"
          />
          <div className="flex flex-col justify-between gap-12 pt-[clamp(56px,7vw,104px)] pr-[clamp(24px,4.5vw,64px)] pb-[clamp(56px,6vw,88px)] pl-6 wide:pl-0">
            <div>
              <p className="mb-10 max-w-[520px] text-[19px] leading-[1.6]">
                Most Egyptians live beside one river. MasrTrail follows it south, then keeps going,
                out to the reefs, the oases and the streets behind the monuments.
              </p>
              <h2 className={`${heading} mb-6`}>Walk in at human size.</h2>
              <p className="max-w-[520px]">
                Karnak’s great hall holds 134 sandstone columns, raised to stand like a papyrus
                marsh at the beginning of the world. Photographs give you the height. They rarely
                give you the shade, or how quiet it gets four rows in.
              </p>
            </div>
            <Scene
              scene={scenes.dunesGiza}
              tag
              className="relative h-[280px]"
              sizes="(max-width: 1080px) 100vw, 50vw"
            />
            <RuledList items={linked(temples)} />
          </div>
        </section>

        <section
          id="cairo"
          className="on-dark relative flex min-h-[860px] items-end justify-end overflow-hidden bg-[#1B130C] max-tab:min-h-[640px]"
        >
          <Scene
            scene={scenes.mashrabiya}
            className="absolute inset-0"
            sizes="(max-width: 760px) 250vw, 100vw"
          />
          <div
            aria-hidden="true"
            className="side-shade pointer-events-none absolute inset-0 [--shade:20_13_8] [--from:30%] [--to:72%]"
          />
          <div className="relative w-[min(560px,100%)] py-[72px] pr-[clamp(24px,4.5vw,64px)] pl-6">
            <h2 className={`${heading} mb-6`}>Cairo keeps its light indoors.</h2>
            <p className="mb-9">
              In the old city, screens of turned wood called mashrabiya break the sun into pieces
              before it reaches the floor. Start on Al-Muizz Street, where a thousand years of
              builders worked shoulder to shoulder.
            </p>
            <RuledList items={linked(cairo)} />
          </div>
        </section>

        <section
          id="sea"
          className="on-dark relative flex min-h-[860px] items-center justify-end overflow-hidden bg-[#0A3F5C] max-tab:min-h-[640px]"
        >
          <Scene
            scene={scenes.reef}
            className="absolute inset-0"
            sizes="(max-width: 760px) 250vw, 100vw"
          />
          <div
            aria-hidden="true"
            className="side-shade pointer-events-none absolute inset-0 [--shade:5_36_56] [--from:34%] [--to:68%]"
          />
          <div className="relative w-[min(560px,100%)] py-[72px] pr-[clamp(24px,4.5vw,64px)] pl-6">
            <h2 className={`${heading} mb-6`}>The desert stops. The reef starts.</h2>
            <p className="mb-9">
              At the southern tip of Sinai there is almost nothing between bare rock and living
              coral. Wade in at Ras Mohammed and the seabed falls away within a few metres of the
              shore.
            </p>
            <RuledList items={linked(redSea)} />
          </div>
        </section>

        <MapSection places={places} />

        <section
          id="aswan"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(480px,100%),1fr))]"
        >
          <div className="flex flex-col justify-center px-gutter py-[clamp(56px,7vw,104px)]">
            <h2 className={`${heading} mb-6`}>In Aswan, the walls answer the river.</h2>
            <p className="mb-9 max-w-[520px]">
              Nubian houses on the west bank are limewashed in blues you can see from a felucca. The
              river narrows here between granite islands, and the pace drops with it. Cross by boat,
              stay for tea, and ask who painted the door.
            </p>
            <RuledList items={linked(aswan)} className="max-w-[560px]" />
          </div>
          <Scene
            scene={scenes.nubia}
            tag
            className="relative h-[760px] max-tab:h-[460px]"
            sizes="(max-width: 1080px) 100vw, 50vw"
          />
        </section>

        <section
          id="desert"
          className="on-dark relative flex min-h-[720px] overflow-hidden bg-[#141C28] max-tab:min-h-[640px]"
        >
          <Scene
            scene={scenes.dusk}
            className="absolute inset-0"
            sizes="(max-width: 760px) 250vw, 100vw"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(10_18_30/.62),rgb(10_18_30/.44)_60%,rgb(10_18_30/.1))] max-wide:bg-[linear-gradient(rgb(8_18_24/.68),rgb(8_18_24/.68))]"
          />
          <div className="relative grid w-full grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] content-start gap-x-[clamp(32px,6vw,96px)] gap-y-8 px-gutter py-[88px]">
            <h2 className="font-display text-[clamp(42px,6.4vw,96px)] leading-none tracking-[-.015em] text-balance">
              Then the road runs out.
            </h2>
            <div className="max-w-[500px] pt-2.5">
              <p className="mb-7 font-normal">
                West of the Nile the country opens. Wind has carved the White Desert’s chalk into
                shapes that glow after dark, and at Siwa a town of salt and mud stands over a lake
                of palms.
              </p>
              <RuledList items={linked(deserts)} />
            </div>
          </div>
        </section>

        <Gems gems={gemList}>
          <h2 className="mb-4 font-display text-[clamp(40px,4.5vw,64px)] leading-[1.02] tracking-[-.012em] text-balance">
            Places your friends haven’t been.
          </h2>
          <p className="mb-8 max-w-[480px]">
            Six reasons to leave the itinerary at the hotel. Choose one to look closer.
          </p>
        </Gems>

        <section aria-labelledby="photographs" className="px-gutter pb-14 text-sm">
          <h2 id="photographs" className="mb-2 font-display text-[21px]">
            Photographs
          </h2>
          <p className="mb-4">From Wikimedia Commons. Resized and cropped.</p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(360px,100%),1fr))] gap-x-10 gap-y-2">
            {photographs.map(({ src, alt, credit }) => (
              <li key={src}>
                {alt}. <SceneCredit credit={credit!} />
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
