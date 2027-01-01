export type Point = { lat: number; lng: number };

export const CAIRO: Point = { lat: 30.044, lng: 31.236 };

export function rawDistanceKm(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export const distanceKm = (a: Point, b: Point) => Math.round(rawDistanceKm(a, b));
