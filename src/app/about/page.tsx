import Link from "next/link";
import { Header } from "@/components/Header";
import { MAKER } from "@/components/place/content";
import { External } from "@/components/place/Credit";
import { categories, governorates } from "@/content/taxonomy";
import { hasCategoryPage, hasGovernoratePage, places } from "@/lib/places";
import { pageMetadata } from "@/lib/seo";
import type { CategoryId } from "@/types";

export const metadata = pageMetadata({
  title: "About",
  description:
    "What MasrTrail is, where its data and photos come from, their licences, privacy, and how to report a mistake.",
  path: "/about",
});

const CC_BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/";
const ODBL = "https://opendatacommons.org/licenses/odbl/";

function Chapter({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-[clamp(32px,6vw,96px)] gap-y-5 border-t border-current py-[clamp(40px,5vw,72px)] wide:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
    >
      <h2 id={id} className="scroll-mt-8 font-display text-[clamp(32px,3.4vw,48px)] leading-[1.08]">
        {title}
      </h2>
      <div className="flex max-w-[680px] flex-col gap-4">{children}</div>
    </section>
  );
}

const sources: { name: string; href: string; use: string; licence: string; url?: string }[] = [
  {
    name: "Wikidata",
    href: "https://www.wikidata.org",
    use: "Names, coordinates, categories, dates",
    licence: "CC0",
    url: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  {
    name: "Wikipedia",
    href: "https://en.wikipedia.org",
    use: "Introductions, cleaned and sometimes shortened",
    licence: "CC BY-SA 4.0",
    url: CC_BY_SA,
  },
  {
    name: "Wikimedia Commons",
    href: "https://commons.wikimedia.org",
    use: "Photos, resized",
    licence: "Per photo, credited where it appears on its place page",
  },
  {
    name: "OpenFreeMap",
    href: "https://openfreemap.org",
    use: "Map tiles. OpenFreeMap © OpenMapTiles Data from OpenStreetMap",
    licence: "ODbL",
    url: ODBL,
  },
  {
    name: "geoBoundaries",
    href: "https://www.geoboundaries.org",
    use: "Governorate boundaries, to fill in missing governorates",
    licence: "ODbL",
    url: ODBL,
  },
  {
    name: "Natural Earth",
    href: "https://www.naturalearthdata.com",
    use: "Outline of Egypt and the Nile",
    licence: "Public domain",
  },
];

export default function About() {
  const categoryPages = (Object.keys(categories) as CategoryId[]).filter(hasCategoryPage);
  const governoratePages = Object.keys(governorates).filter(hasGovernoratePage);
  const lists = [
    {
      title: "By kind",
      links: categoryPages.map((id) => [
        categories[id].plural,
        `/categories/${categories[id].slug}`,
      ]),
    },
    {
      title: "By governorate",
      links: governoratePages.map((id) => [governorates[id]!, `/governorates/${id}`]),
    },
  ];

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="px-gutter">
        <div className="py-[clamp(48px,7vw,104px)]">
          <h1 className="max-w-[900px] font-display text-[clamp(50px,7.7vw,112px)] leading-[.98] tracking-[-.018em] text-balance">
            An open atlas of Egypt.
          </h1>
          <p className="mt-8 max-w-[640px] text-[19px] leading-[1.6]">
            MasrTrail gathers {places.length} places, from temples and mosques to reefs and oases,
            with their names in English and, where known, in Arabic. It is a guide for choosing
            where to go, not a source of opening hours or ticket prices.
          </p>
        </div>

        <Chapter id="data" title="How it is made">
          <p>
            Scripts collect facts from Wikidata, an introduction from Wikipedia and a photo from
            Wikimedia Commons for each place. They check what they collect, and a place is published
            only with a name, a position, a governorate, a category, a photo with a usable licence
            and an introduction. A few choices are then corrected by hand.
          </p>
          <p>
            The result is saved with the site, so it is a copy from a moment in time and can be
            behind the sources. It can also carry their mistakes. Distances are measured in a
            straight line.
          </p>
        </Chapter>

        <Chapter id="licences" title="Sources and licences">
          <dl className="border-b border-current">
            {sources.map((source) => (
              <div key={source.name} className="border-t border-current py-4">
                <dt className="font-display text-[25px] leading-tight">
                  <External href={source.href}>{source.name}</External>
                </dt>
                <dd className="mt-2">{source.use}.</dd>
                <dd className="text-sm">
                  Licence:{" "}
                  {source.url ? (
                    <External href={source.url}>{source.licence}</External>
                  ) : (
                    source.licence
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p>
            The code of MasrTrail is under the MIT licence. The data is not: introductions from
            Wikipedia stay under CC BY-SA 4.0, and every photo keeps its own licence.
          </p>
          <p>
            The fonts Marcellus, Alexandria and Amiri are under the SIL Open Font License. The map
            library MapLibre GL JS is under the BSD 3-Clause licence, and Next.js and React are
            under the MIT licence.
          </p>
        </Chapter>

        <Chapter id="privacy" title="Privacy">
          {process.env.VERCEL ? (
            <p>
              There are no accounts. Vercel Web Analytics and Speed Insights count visits and
              measure how fast pages load. They send Vercel the page address, which can include your
              search words, and facts such as the referring site, approximate location, browser and
              device type. According to Vercel, no third-party cookies are used, and visitors are
              told apart by a hash of the request that does not last beyond a day. The lists you
              save stay in your browser and are not sent anywhere.
            </p>
          ) : (
            <p>
              There are no accounts and no tracking. The lists you save stay in your browser and are
              not sent anywhere.
            </p>
          )}
          <p>
            When you open a map, your browser asks OpenFreeMap for the map tiles, so that service
            sees the request, as any website would. Links to Google Maps, OpenStreetMap and other
            sites take you to services with their own rules.
          </p>
        </Chapter>

        <Chapter id="corrections" title="Mistakes and removals">
          <p>
            If a fact or a text is wrong, it can be corrected at its source: every place page links
            to its Wikidata item and Wikipedia article. A later copy of the data picks up the
            change.
          </p>
          <p>
            A photo can be removed from MasrTrail on request, for example by its author, by someone
            shown in it, or by the rights holder of a modern building. According to Wikimedia
            Commons, Egyptian law has no general freedom to publish photos of recent buildings and
            artworks, so such photos may be replaced.
          </p>
          <p>
            To report a mistake or ask for a removal, write to{" "}
            <External href={`mailto:${MAKER.email}`}>{MAKER.email}</External> and name the place.
          </p>
        </Chapter>

        <Chapter id="maker" title="Who made it">
          <p>
            MasrTrail is designed and built by{" "}
            <External href={MAKER.website}>{MAKER.name}</External>.
          </p>
          <ul className="flex flex-wrap gap-x-7">
            {MAKER.profiles.map(({ label, href }) => (
              <li key={href}>
                <External href={href}>{label}</External>
              </li>
            ))}
          </ul>
        </Chapter>

        <Chapter id="all" title="All places">
          {lists.map((list) => (
            <div key={list.title}>
              <h3 className="mb-2 text-sm">{list.title}</h3>
              <ul className="flex flex-wrap gap-x-7 border-t border-current pt-2 text-[15px] font-normal">
                {list.links.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={href!}
                      prefetch={false}
                      className="inline-block py-2 hover:text-accent"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p>
            <Link
              href="/explore"
              prefetch={false}
              className="border-b border-current py-1 hover:text-accent"
            >
              Search every place
            </Link>
          </p>
        </Chapter>
      </main>
    </>
  );
}
