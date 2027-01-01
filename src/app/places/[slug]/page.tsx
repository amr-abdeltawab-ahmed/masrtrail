import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { button } from "@/components/Button";
import { Header } from "@/components/Header";
import { External, PhotoCredit } from "@/components/place/Credit";
import { articleTitle, formatBuilt, formatCoordinates, formatKm } from "@/components/place/format";
import { Locator } from "@/components/place/Locator";
import { MarkArabic } from "@/components/place/MarkArabic";
import { Photo } from "@/components/place/Photo";
import { PlaceActions } from "@/components/place/PlaceActions";
import { RuledList } from "@/components/RuledList";
import { categories, governorates } from "@/content/taxonomy";
import { CAIRO, distanceKm, rawDistanceKm } from "@/lib/geo";
import {
  alike,
  hasCategoryPage,
  hasGovernoratePage,
  nearest,
  placeBySlug,
  places,
} from "@/lib/places";
import { describe, ldJson, pageMetadata, placeJsonLd, placeTitle, socialImage } from "@/lib/seo";
import type { Place } from "@/types";

export const dynamicParams = false;

export const generateStaticParams = () => places.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const place = placeBySlug((await params).slug);
  if (!place) return {};
  const image = socialImage(place.image.sourceUrl);
  return pageMetadata({
    title: placeTitle(place, places),
    description: describe(place.text),
    path: `/places/${place.slug}`,
    image: image ? { url: image, alt: place.name } : undefined,
  });
}

const heading = "font-display text-[clamp(32px,3.4vw,48px)] leading-[1.08] text-balance";

function headlineSize(name: string) {
  if (name.length > 40) return "text-[clamp(34px,3.6vw,52px)]";
  if (name.length > 22) return "text-[clamp(40px,4.4vw,64px)]";
  return "text-[clamp(50px,5.6vw,84px)]";
}

/** Never wider than the file, and never so tall that a portrait photo fills two screens. */
function photoWidth({ width, height }: Place["image"]) {
  return Math.round(Math.min(width, 860, (700 * width) / height));
}

function related(from: Place, list: Place[]) {
  return list.map((p) => ({
    name: p.name,
    nameAr: p.nameAr,
    note: formatKm(rawDistanceKm(from, p)),
    href: `/places/${p.slug}`,
  }));
}

export default async function PlacePage({ params }: Props) {
  const place = placeBySlug((await params).slug);
  if (!place) notFound();

  const category = categories[place.category];
  const governorate = governorates[place.governorate]!;
  const categoryHref = hasCategoryPage(place.category)
    ? `/categories/${category.slug}`
    : `/explore?category=${place.category}`;
  const governorateHref = hasGovernoratePage(place.governorate)
    ? `/governorates/${place.governorate}`
    : `/explore?governorate=${place.governorate}`;

  const near = nearest(place, 5);
  const similar = alike(place, 5, near);
  const width = photoWidth(place.image);
  const km = distanceKm(CAIRO, place);
  const at = `${place.lat},${place.lng}`;
  const { sources } = place;

  const facts: [string, React.ReactNode][] = [
    ["Built", place.built && formatBuilt(place.built)],
    ["Period", place.period],
    ["Culture", place.culture],
    [
      "Official website",
      place.website && (
        <External href={place.website}>
          {new URL(place.website).hostname.replace(/^www\./, "")}
        </External>
      ),
    ],
    ["Coordinates", formatCoordinates(place.lat, place.lng)],
    ["From central Cairo", km >= 1 && `${km} km, in a straight line`],
  ];

  const sourceLinks: [string, string][] = [
    ["Wikidata", sources.wikidata],
    ["Wikipedia", sources.wikipedia],
  ];
  if (sources.commonsCategory) {
    sourceLinks.push([
      "More photos on Commons",
      `https://commons.wikimedia.org/wiki/Category:${encodeURIComponent(sources.commonsCategory.replaceAll(" ", "_"))}`,
    ]);
  }

  const jsonLd = placeJsonLd(place, [
    { name: "MasrTrail", path: "/" },
    ...(hasGovernoratePage(place.governorate)
      ? [{ name: governorate, path: governorateHref }]
      : []),
  ]);

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />

        <div className="on-dark border-b border-cream/20 bg-night px-gutter pt-6 pb-[clamp(40px,5vw,72px)]">
          <div
            className={`flex flex-col gap-x-[clamp(32px,5vw,80px)] gap-y-8 wide:flex-row wide:justify-between ${place.image.height > place.image.width ? "wide:items-center" : "wide:items-end"}`}
          >
            <div className="min-w-0 wide:flex-1">
              <p className="mb-6 flex flex-wrap items-center gap-x-3 text-[15px] font-normal text-mist">
                <Link
                  href={categoryHref}
                  prefetch={false}
                  className="py-2 text-gold hover:text-cream"
                >
                  {category.label}
                </Link>
                <span aria-hidden="true" className="h-px w-8 bg-current" />
                <Link href={governorateHref} prefetch={false} className="py-2 hover:text-cream">
                  {governorate}
                </Link>
              </p>
              <h1
                className={`font-display leading-[1.02] tracking-[-.012em] text-balance wrap-break-word ${headlineSize(place.name)}`}
              >
                {place.name}
              </h1>
              {place.nameAr && (
                <p
                  lang="ar"
                  dir="rtl"
                  className="mt-3 text-left font-arabic text-[clamp(27px,2.6vw,38px)] leading-snug"
                >
                  {place.nameAr}
                </p>
              )}
              {place.summary && (
                <p className="mt-5 max-w-[440px] text-mist first-letter:uppercase">
                  <MarkArabic text={place.summary} />
                </p>
              )}
            </div>
            <figure className="w-full shrink-0" style={{ maxWidth: width }}>
              <Photo
                image={place.image}
                alt={place.name}
                sizes={`(max-width: ${width + 128}px) 100vw, ${width}px`}
                className="h-auto w-full max-tab:-mx-6 max-tab:w-[calc(100%+48px)] max-tab:max-w-none"
                priority
              />
              <figcaption className="mt-3 text-sm text-mist wrap-anywhere">
                <PhotoCredit image={place.image} />
              </figcaption>
            </figure>
          </div>
        </div>

        <div className="grid gap-x-[clamp(32px,6vw,96px)] gap-y-8 px-gutter py-[clamp(56px,7vw,104px)] wide:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <h2 className={heading}>About this place</h2>
          <div className="max-w-[680px]">
            {place.text.split("\n\n").map((paragraph, i) => (
              <p key={i} className="mb-5 first:text-[19px] first:leading-[1.6]">
                <MarkArabic text={paragraph} />
              </p>
            ))}
            <p className="mt-8 border-t border-current pt-4 text-sm">
              From the Wikipedia article{" "}
              <External href={sources.wikipedia}>{articleTitle(sources.wikipedia)}</External>,{" "}
              <External href="https://creativecommons.org/licenses/by-sa/4.0/">
                CC BY-SA 4.0
              </External>
              {place.shortened && ", shortened"}.
            </p>
            <PlaceActions place={{ id: place.id, slug: place.slug, name: place.name }} />
          </div>
        </div>

        <section
          aria-labelledby="where"
          className="on-dark grid items-center gap-x-[clamp(32px,6vw,96px)] gap-y-10 border-y border-cream/20 bg-night px-gutter py-[clamp(56px,7vw,104px)] wide:grid-cols-2"
        >
          <div className="w-full max-w-[540px] justify-self-center max-wide:order-last">
            <Locator
              lat={place.lat}
              lng={place.lng}
              label={`${place.name} marked on an outline of Egypt with the Nile`}
            />
          </div>
          <div>
            <h2 id="where" className={`${heading} mb-8`}>
              Where it is
            </h2>
            <dl className="border-b border-cream/40">
              {facts
                .filter(([, value]) => value)
                .map(([term, value]) => (
                  <div
                    key={term}
                    className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-cream/40 py-[15px]"
                  >
                    <dt className="text-sm text-mist">{term}</dt>
                    <dd className="text-right font-normal wrap-anywhere">{value}</dd>
                  </div>
                ))}
            </dl>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${at}`}
                rel="noopener"
                className={button.primary}
              >
                Directions in Google Maps
              </a>
              <a
                href={`https://www.openstreetmap.org/directions?to=${at}`}
                rel="noopener"
                className={button.underline}
              >
                OpenStreetMap
              </a>
            </div>
          </div>
        </section>

        <div className="grid gap-x-[clamp(32px,6vw,96px)] gap-y-16 px-gutter py-[clamp(56px,7vw,104px)] wide:grid-cols-2">
          {near.length > 0 && (
            <section
              aria-labelledby="nearby"
              className={
                similar.length
                  ? undefined
                  : "grid content-start gap-x-[clamp(32px,6vw,96px)] wide:col-span-2 wide:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"
              }
            >
              <h2 id="nearby" className={`${heading} mb-6`}>
                Nearby
              </h2>
              <RuledList items={related(place, near)} />
            </section>
          )}
          {similar.length > 0 && (
            <section aria-labelledby="similar">
              <h2 id="similar" className={`${heading} mb-6`}>
                More like this
              </h2>
              <RuledList items={related(place, similar)} />
            </section>
          )}
          <div className="border-t border-current pt-5 text-[15px] wide:col-span-2">
            <p className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <span className="text-sm">Sources</span>
              {sourceLinks.map(([label, href]) => (
                <External key={label} href={href}>
                  {label}
                </External>
              ))}
              <Link
                href="/about#corrections"
                prefetch={false}
                className="border-b border-current font-normal hover:text-accent wide:ml-auto"
              >
                Something wrong?
              </Link>
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
