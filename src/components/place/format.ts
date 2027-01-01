import type { Place } from "../../types";

function ordinal(n: number): string {
  const tail = n % 100;
  const suffix = tail > 10 && tail < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

export function formatBuilt({ year, precision }: NonNullable<Place["built"]>): string {
  const y = Math.abs(year);
  const bce = year < 0 ? " BCE" : "";
  const ce = year < 0 ? " BCE" : " CE";
  if (precision === "millennium") return `${ordinal(Math.ceil(y / 1000))} millennium${ce}`;
  if (precision === "century") return `${ordinal(Math.ceil(y / 100))} century${ce}`;
  if (precision === "decade") return `${Math.floor(y / 10) * 10}s${bce}`;
  return `${y}${y < 1000 ? ce : bce}`;
}

export function formatCoordinates(lat: number, lng: number): string {
  const part = (value: number, plus: string, minus: string) =>
    `${Math.abs(value).toFixed(4)}° ${value < 0 ? minus : plus}`;
  return `${part(lat, "N", "S")}, ${part(lng, "E", "W")}`;
}

export const formatKm = (km: number) => (km < 1 ? "under 1 km" : `${Math.round(km)} km`);

export function articleTitle(url: string): string {
  return decodeURIComponent(url.slice(url.lastIndexOf("/wiki/") + 6)).replaceAll("_", " ");
}
