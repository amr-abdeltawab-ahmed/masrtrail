import type { Metadata } from "next";
import { governorates } from "../content/taxonomy";
import type { CategoryId, Place } from "../types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:8095").replace(
  /\/$/,
  "",
);

export const absolute = (path: string) => new URL(path, `${SITE_URL}/`).href;

export function describe(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const sentence = /^.{60,}?[.!?](?= |$)/.exec(flat)?.[0] ?? flat;
  if (sentence.length <= 200) return sentence;
  return `${sentence.slice(0, sentence.lastIndexOf(" ", 197))}…`;
}

/** The name, with as much more as it takes to tell namesakes apart. */
export function placeTitle(place: Place, all: readonly Place[]): string {
  const namesakes = all.filter((p) => p.name === place.name && p.id !== place.id);
  if (!namesakes.length) return place.name;
  const title = `${place.name}, ${governorates[place.governorate]}`;
  if (!namesakes.some((p) => p.governorate === place.governorate)) return title;
  return `${title} (${place.nameAr ?? place.id})`;
}

/** The 1280 px JPEG of the Commons file, since crawlers do not reliably read AVIF. */
export function socialImage(sourceUrl: string): string | undefined {
  const file = /^https:\/\/commons\.wikimedia\.org\/wiki\/File:(.+)$/.exec(sourceUrl)?.[1];
  return file && `https://commons.wikimedia.org/wiki/Special:FilePath/${file}?width=1280`;
}

export function pageMetadata(page: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; alt: string };
}): Metadata {
  const { title, description, path, image } = page;
  const images = image ? [image] : undefined;
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: absolute(path) },
    openGraph: {
      title,
      description,
      url: absolute(path),
      siteName: "MasrTrail",
      locale: "en",
      type: "website",
      images,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images },
  };
}

const SCHEMA_TYPES: Partial<Record<CategoryId, string>> = {
  museum: "Museum",
  mosque: "Mosque",
  church: "Church",
  synagogue: "Synagogue",
  mountain: "Mountain",
  city: "City",
};

export function schemaType({ category, name }: Pick<Place, "category" | "name">): string {
  if (category === "church" && /monastery|convent/i.test(name)) return "TouristAttraction";
  return SCHEMA_TYPES[category] ?? "TouristAttraction";
}

export function placeJsonLd(place: Place, trail: { name: string; path: string }[]) {
  const url = absolute(`/places/${place.slug}`);
  const { image, sources } = place;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": schemaType(place),
        "@id": url,
        url,
        name: place.name,
        alternateName: place.nameAr,
        description: describe(place.text),
        geo: { "@type": "GeoCoordinates", latitude: place.lat, longitude: place.lng },
        address: {
          "@type": "PostalAddress",
          addressRegion: governorates[place.governorate],
          addressCountry: "EG",
        },
        image: {
          "@type": "ImageObject",
          contentUrl: absolute(`/places/${image.file}-960.avif`),
          creditText: image.author,
          license: image.licenseUrl,
          acquireLicensePage: image.sourceUrl,
        },
        sameAs: [sources.wikidata, sources.wikipedia, place.website].filter(Boolean),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [...trail, { name: place.name, path: `/places/${place.slug}` }].map(
          (item, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: item.name,
            item: absolute(item.path),
          }),
        ),
      },
    ],
  };
}

/** JSON for a script element: "<" is escaped so that no value can close it. */
export const ldJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
