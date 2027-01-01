import Link from "next/link";
import { Header } from "@/components/Header";
import { PlaceTile } from "@/components/PlaceTile";
import { RuledList } from "@/components/RuledList";
import { categories, governorates } from "@/content/taxonomy";
import { absolute, ldJson } from "@/lib/seo";
import type { Place } from "@/types";

const BEST = 6;
const heading = "font-display text-[clamp(32px,3.4vw,48px)] leading-[1.08] text-balance";

export function ListPage({
  title,
  intro,
  path,
  places,
  noteBy,
  others,
}: {
  title: string;
  intro: string;
  path: string;
  places: Place[]; // most famous first
  noteBy: "category" | "governorate";
  others: { title: string; links: { label: string; href: string }[] };
}) {
  const best = places.slice(0, BEST);
  const rest = places.slice(BEST).sort((a, b) => a.name.localeCompare(b.name, "en"));
  const note = (p: Place) =>
    noteBy === "category" ? categories[p.category].label : governorates[p.governorate]!;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "MasrTrail", item: absolute("/") },
      { "@type": "ListItem", position: 2, name: title, item: absolute(path) },
    ],
  };

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="px-gutter pb-[clamp(56px,7vw,104px)]">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
        <div className="grid items-end gap-x-[clamp(32px,6vw,96px)] gap-y-6 pt-[clamp(48px,7vw,104px)] pb-[clamp(40px,5vw,64px)] wide:grid-cols-2">
          <h1 className="font-display text-[clamp(50px,7.7vw,112px)] leading-[.98] tracking-[-.018em] text-balance">
            {title}
          </h1>
          <div className="max-w-[560px] pb-1">
            <p className="text-[19px] leading-[1.6]">{intro}</p>
            <p className="mt-4 text-sm">{places.length} places</p>
          </div>
        </div>

        <h2 className="sr-only">Best known</h2>
        <ul className="grid gap-x-8 gap-y-12 border-t border-current pt-8 tab:grid-cols-2 wide:grid-cols-3">
          {best.map((p, i) => (
            <li key={p.id}>
              <PlaceTile entry={p} image={p.image} note={note(p)} priority={i === 0} />
            </li>
          ))}
        </ul>

        {rest.length > 0 && (
          <section aria-labelledby="rest" className="mt-[clamp(56px,7vw,104px)]">
            <h2 id="rest" className={`${heading} mb-6`}>
              All the others
            </h2>
            <RuledList
              items={rest.map((p) => ({
                name: p.name,
                nameAr: p.nameAr,
                note: note(p),
                href: `/places/${p.slug}`,
              }))}
              className="grid gap-x-[clamp(32px,6vw,96px)] wide:grid-cols-2 [&>li>a]:h-full"
            />
          </section>
        )}

        <nav aria-labelledby="others" className="mt-[clamp(56px,7vw,104px)]">
          <h2 id="others" className="mb-4 font-display text-[27px]">
            {others.title}
          </h2>
          <ul className="flex flex-wrap gap-x-7 gap-y-1 border-t border-current pt-3 text-[15px] font-normal">
            {others.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  prefetch={false}
                  className="inline-block py-2 hover:text-accent"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </>
  );
}
