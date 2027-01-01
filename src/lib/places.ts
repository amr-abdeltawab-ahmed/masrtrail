// Server only: data/places.json must never reach a client bundle.
import data from "../../data/places.json";
import type { CategoryId, GovernorateId, Place, PlaceId } from "../types";
import { rawDistanceKm } from "./geo";

export const places = data as unknown as Place[];

/** A category or governorate with fewer places has no page of its own. */
export const MIN_FOR_PAGE = 5;

const slugs = new Map(places.map((p) => [p.slug, p]));
const ids = new Map(places.map((p) => [p.id, p]));

export const placeBySlug = (slug: string) => slugs.get(slug);
export const placeById = (id: PlaceId) => ids.get(id);

export function placeHref(id?: PlaceId): string | undefined {
  const place = id ? ids.get(id) : undefined;
  return place && `/places/${place.slug}`;
}

export function nearest(place: Place, n: number, from: readonly Place[] = places): Place[] {
  return from
    .filter((p) => p.id !== place.id)
    .map((p) => ({ p, km: rawDistanceKm(place, p) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n)
    .map(({ p }) => p);
}

export const byFame = (list: readonly Place[]) =>
  [...list].sort((a, b) => b.fame - a.fame || a.name.localeCompare(b.name, "en"));

export const inCategory = (category: CategoryId) =>
  byFame(places.filter((p) => p.category === category));

export const inGovernorate = (governorate: GovernorateId) =>
  byFame(places.filter((p) => p.governorate === governorate));

/** Same category in the same governorate, without the places already shown. */
export function alike(place: Place, n: number, shown: readonly Place[] = []): Place[] {
  const skip = new Set([place.id, ...shown.map((p) => p.id)]);
  return byFame(
    places.filter(
      (p) =>
        !skip.has(p.id) && p.category === place.category && p.governorate === place.governorate,
    ),
  ).slice(0, n);
}

export const hasCategoryPage = (category: CategoryId) =>
  inCategory(category).length >= MIN_FOR_PAGE;

export const hasGovernoratePage = (governorate: GovernorateId) =>
  inGovernorate(governorate).length >= MIN_FOR_PAGE;
