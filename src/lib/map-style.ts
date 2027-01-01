// Our style over OpenFreeMap's tiles and glyphs, following their positron style in our palette.
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";

const PALETTE = {
  light: {
    land: "#E6D7B8",
    green: "#C5C596",
    town: "#DCC9A4",
    sea: "#0A3F5C",
    river: "#2C6478",
    road: "#FBF6EA",
    border: "#5C4A32",
    text: "#1C1812",
    halo: "#EDE5D6",
    seaText: "#C9D4D0",
  },
  dark: {
    land: "#2B261D",
    green: "#2E3824",
    town: "#36301F",
    sea: "#061E2C",
    river: "#2F6A80",
    road: "#554B39",
    border: "#B7A583",
    text: "#F6EFE2",
    halo: "#1B1811",
    seaText: "#8FA9AC",
  },
};

const box = (west: number, south: number, east: number, north: number) => ({
  type: "Polygon" as const,
  coordinates: [
    [
      [west, south],
      [east, south],
      [east, north],
      [west, north],
      [west, south],
    ],
  ],
});

// Egypt's southern border is the 22nd parallel. The tiles mark it, and Sudan's line north of it,
// as disputed, and at low zooms merge it with other disputed lines, so no filter can pick it out.
// The parallel is therefore drawn from our own line, over theirs, and their lines near it are left out.
const PARALLEL = {
  type: "LineString" as const,
  coordinates: [
    [24.98, 22],
    [36.88, 22],
  ],
};
const AWAY_FROM_IT: ExpressionSpecification = ["!", ["within", box(30.9, 20.8, 38, 23.7)]];

const NAME: ExpressionSpecification = [
  "coalesce",
  ["get", "name_en"],
  ["get", "name:latin"],
  ["get", "name"],
];
const BOTH_NAMES: ExpressionSpecification = [
  "case",
  ["has", "name:ar"],
  ["concat", NAME, "\n", ["get", "name:ar"]],
  NAME,
];

const source = { source: "openmaptiles" };
const isClass = (...names: string[]): ExpressionSpecification => [
  "match",
  ["get", "class"],
  names,
  true,
  false,
];
const land: ExpressionSpecification = ["!=", ["get", "maritime"], 1];
const undisputed: ExpressionSpecification = [
  "all",
  land,
  ["!=", ["get", "disputed"], 1],
  ["!", ["has", "claimed_by"]],
];

export function mapStyle(theme: keyof typeof PALETTE): StyleSpecification {
  const c = PALETTE[theme];
  const text = { "text-color": c.text, "text-halo-color": c.halo, "text-halo-width": 1.4 };
  const border = {
    "line-color": c.border,
    "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1, 12, 2.5] as ExpressionSpecification,
  };
  const road = (
    id: string,
    minzoom: number,
    classes: string[],
    width: number,
  ): LayerSpecification => ({
    ...source,
    id,
    type: "line",
    "source-layer": "transportation",
    minzoom,
    filter: isClass(...classes),
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": c.road,
      "line-width": [
        "interpolate",
        ["exponential", 1.4],
        ["zoom"],
        minzoom,
        width / 2,
        18,
        width * 8,
      ],
    },
  });
  const place = (
    id: string,
    minzoom: number,
    classes: string[],
    size: number,
    font = "Noto Sans Regular",
  ): LayerSpecification => ({
    ...source,
    id,
    type: "symbol",
    "source-layer": "place",
    minzoom,
    filter: isClass(...classes),
    layout: {
      "text-field": BOTH_NAMES,
      "text-font": [font],
      "text-size": size,
      "text-max-width": 8,
      "text-padding": 12,
    },
    paint: text,
  });

  return {
    version: 8,
    sources: {
      openmaptiles: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      parallel: { type: "geojson", data: PARALLEL },
    },
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    layers: [
      { id: "background", type: "background", paint: { "background-color": c.land } },
      {
        ...source,
        id: "green",
        type: "fill",
        "source-layer": "landcover",
        filter: isClass("farmland", "grass", "wood", "wetland"),
        paint: { "fill-color": c.green },
      },
      {
        ...source,
        id: "town",
        type: "fill",
        "source-layer": "landuse",
        minzoom: 9,
        filter: isClass("residential"),
        paint: { "fill-color": c.town },
      },
      {
        ...source,
        id: "water",
        type: "fill",
        "source-layer": "water",
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: { "fill-color": c.sea },
      },
      {
        ...source,
        id: "river",
        type: "line",
        "source-layer": "waterway",
        filter: isClass("river", "canal"),
        paint: {
          "line-color": c.river,
          "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1.2, 8, 1.8, 12, 2.5],
        },
      },
      road("road-main", 7, ["motorway", "trunk", "primary"], 1.4),
      road("road-second", 10, ["secondary", "tertiary"], 1.2),
      road("road-minor", 13, ["minor", "service", "track"], 1),
      {
        ...source,
        id: "building",
        type: "fill",
        "source-layer": "building",
        minzoom: 14,
        paint: { "fill-color": c.town, "fill-outline-color": c.border },
      },
      {
        ...source,
        id: "governorate-border",
        type: "line",
        "source-layer": "boundary",
        minzoom: 6,
        filter: [
          "all",
          undisputed,
          [">=", ["get", "admin_level"], 3],
          ["<=", ["get", "admin_level"], 4],
          AWAY_FROM_IT,
        ],
        paint: {
          "line-color": c.border,
          "line-opacity": 0.35,
          "line-width": 1,
          "line-dasharray": [3, 3],
        },
      },
      {
        ...source,
        id: "country-border",
        type: "line",
        "source-layer": "boundary",
        filter: ["all", undisputed, ["==", ["get", "admin_level"], 2], AWAY_FROM_IT],
        paint: border,
      },
      {
        ...source,
        id: "disputed-border",
        type: "line",
        "source-layer": "boundary",
        filter: ["all", land, ["==", ["get", "disputed"], 1], AWAY_FROM_IT],
        paint: { ...border, "line-dasharray": [1, 2] },
      },
      { id: "southern-border", type: "line", source: "parallel", paint: border },
      {
        ...source,
        id: "water-name",
        type: "symbol",
        "source-layer": "water_name",
        filter: isClass("sea", "ocean", "lake", "bay"),
        layout: {
          "text-field": BOTH_NAMES,
          "text-font": ["Noto Sans Italic"],
          "text-size": 13,
          "text-max-width": 7,
          "text-letter-spacing": 0.08,
        },
        paint: { "text-color": c.seaText, "text-halo-color": c.sea, "text-halo-width": 1 },
      },
      place("country-name", 3, ["country"], 14, "Noto Sans Bold"),
      place("city-name", 4.5, ["city"], 13),
      place("town-name", 8, ["town"], 12),
      place("village-name", 11, ["village", "suburb"], 12),
      {
        ...source,
        id: "road-name",
        type: "symbol",
        "source-layer": "transportation_name",
        minzoom: 14,
        filter: ["!=", ["get", "class"], "ferry"],
        layout: {
          "symbol-placement": "line",
          "text-field": NAME,
          "text-font": ["Noto Sans Regular"],
          "text-size": 12,
        },
        paint: text,
      },
    ],
  };
}
