// Everything that touches MapLibre. Imported only when the map view opens.
import type { Feature, FeatureCollection, Point } from "geojson";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./map.css";
import { governorates } from "@/content/taxonomy";
import { mapStyle } from "@/lib/map-style";
import type { SearchEntry } from "@/types";

maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const EGYPT: [[number, number], [number, number]] = [
  [24.7, 21.9],
  [36.9, 31.7],
];
const AROUND_EGYPT: [[number, number], [number, number]] = [
  [18, 17],
  [44, 36],
];
const COLOURS = {
  light: { fill: "#1C1812", ring: "#F6EFE2", lit: "#0F6F80" },
  dark: { fill: "#E0B271", ring: "#1C1812", lit: "#F6EFE2" },
};
const NOTHING: FeatureCollection = { type: "FeatureCollection", features: [] };

export type Camera = { center: [number, number]; zoom: number };

type Options = {
  theme: "light" | "dark";
  camera: Camera | null;
  still: boolean; // reduced motion
  onReady: () => void;
  onProblem: () => void; // the background cannot be drawn
  onOpen: (href: string) => void;
};

function star(fill: string, ring: string, dot: boolean, size = 30) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * 2;
  const g = canvas.getContext("2d")!;
  g.scale(size / 15, size / 15);
  g.translate(15, 15);
  const outline = new Path2D(
    "M0,-13 L3.8,-9.2 L9.2,-9.2 L9.2,-3.8 L13,0 L9.2,3.8 L9.2,9.2 L3.8,9.2 L0,13 L-3.8,9.2 L-9.2,9.2 L-9.2,3.8 L-13,0 L-9.2,-3.8 L-9.2,-9.2 L-3.8,-9.2 Z",
  );
  g.fillStyle = fill;
  g.fill(outline);
  g.strokeStyle = ring;
  g.lineWidth = 1.6;
  g.stroke(outline);
  if (dot) {
    g.fillStyle = ring;
    g.beginPath();
    g.arc(0, 0, 2.6, 0, Math.PI * 2);
    g.fill();
  }
  return g.getImageData(0, 0, canvas.width, canvas.height);
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  children: (Node | string)[] = [],
) {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children);
  return node;
}

export function createMap(container: HTMLElement, options: Options) {
  const colours = COLOURS[options.theme];
  const style = mapStyle(options.theme);
  style.sources.places = {
    type: "geojson",
    data: NOTHING,
    cluster: true,
    clusterRadius: 44,
    clusterMaxZoom: 14,
    clusterProperties: { total: ["+", ["get", "n"]] },
  };
  style.sources.lit = { type: "geojson", data: NOTHING };
  style.layers.push(
    {
      id: "cluster",
      type: "circle",
      source: "places",
      filter: ["has", "point_count"],
      paint: {
        "circle-color": colours.fill,
        "circle-stroke-color": colours.ring,
        "circle-stroke-width": 1.5,
        "circle-radius": ["step", ["get", "total"], 16, 10, 19, 50, 23, 200, 28],
      },
    },
    {
      id: "cluster-count",
      type: "symbol",
      source: "places",
      filter: ["has", "point_count"],
      layout: {
        "text-field": ["to-string", ["get", "total"]],
        "text-font": ["Noto Sans Bold"],
        "text-size": 13,
        "text-allow-overlap": true,
      },
      paint: { "text-color": colours.ring },
    },
    {
      id: "point",
      type: "symbol",
      source: "places",
      filter: ["!", ["has", "point_count"]],
      layout: {
        "icon-image": ["case", [">", ["get", "n"], 1], "star-many", "star"],
        "icon-allow-overlap": true,
        "text-field": ["case", [">", ["get", "n"], 1], ["to-string", ["get", "n"]], ""],
        "text-font": ["Noto Sans Bold"],
        "text-size": 11,
        "text-allow-overlap": true,
      },
      paint: { "text-color": colours.ring },
    },
    {
      id: "lit",
      type: "symbol",
      source: "lit",
      layout: { "icon-image": "star-lit", "icon-allow-overlap": true },
    },
  );

  const map = new maplibregl.Map({
    container,
    style,
    ...(options.camera ?? { bounds: EGYPT, fitBoundsOptions: { padding: 24 } }),
    maxBounds: AROUND_EGYPT,
    maxZoom: 17,
    attributionControl: { compact: false },
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    // On touch screens one finger scrolls the page and two move the map
    cooperativeGestures: matchMedia("(pointer: coarse)").matches,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  let entries = new Map<string, SearchEntry>();
  let groups = new Map<string, SearchEntry[]>();
  let popup: maplibregl.Popup | null = null;
  let drawn = false;
  let opened: SearchEntry | undefined; // its marker stays lit while the popup is open

  const key = (e: SearchEntry) => `${e.lng.toFixed(5)},${e.lat.toFixed(5)}`;
  const at = (e: SearchEntry): [number, number] => [e.lng, e.lat];
  const data = (id: "places" | "lit", features: Feature[]) =>
    map.getSource<maplibregl.GeoJSONSource>(id)?.setData({ type: "FeatureCollection", features });
  const point = (e: SearchEntry, n = 1): Feature => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: at(e) },
    properties: { n, key: key(e) },
  });

  const link = (e: SearchEntry, className: string, children: (Node | string)[]) => {
    const a = element("a", className, children);
    a.href = `/places/${e.slug}`;
    a.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      options.onOpen(a.getAttribute("href")!);
    });
    return a;
  };
  const arabic = (e: SearchEntry) => {
    const span = element("span", "place-popup-arabic", [e.nameAr ?? ""]);
    span.lang = "ar";
    span.dir = "rtl";
    return span;
  };

  const open = (places: SearchEntry[]) => {
    popup?.remove();
    const [first] = places;
    let body: HTMLElement;
    if (places.length === 1) {
      const photo = element("img", "place-popup-photo");
      photo.src = `/places/${first.id}-480.avif`;
      photo.alt = "";
      photo.onerror = () => photo.remove();
      photo.width = 240;
      photo.height = 150;
      body = element("div", "place-popup", [
        photo,
        element("p", "place-popup-name", [first.name]),
        arabic(first),
        element("p", "place-popup-note", [governorates[first.governorate] ?? ""]),
        link(first, "place-popup-link", ["About this place"]),
      ]);
    } else {
      body = element("div", "place-popup", [
        element("p", "place-popup-note", [`${places.length} places here`]),
        element(
          "ul",
          "place-popup-list",
          places.map((e) =>
            element("li", "", [
              link(e, "", [element("span", "place-popup-row", [e.name]), arabic(e)]),
            ]),
          ),
        ),
      ]);
    }
    popup = new maplibregl.Popup({ offset: 16, maxWidth: "none" })
      .setLngLat(at(first))
      .setDOMContent(body)
      .addTo(map);
    opened = first;
    data("lit", [point(first)]);
    popup.on("close", () => {
      opened = undefined;
      data("lit", []);
    });
    popup.getElement().addEventListener("keydown", (event) => {
      if (event.key === "Escape") popup?.remove();
    });
    // Brings the whole popup into the frame
    const frame = container.getBoundingClientRect();
    const box = popup.getElement().getBoundingClientRect();
    const past = (start: number, end: number, from: number, to: number) =>
      start < from + 8 ? start - from - 8 : end > to - 8 ? end - to + 8 : 0;
    const x = past(box.left, box.right, frame.left, frame.right);
    const y = past(box.top, box.bottom, frame.top, frame.bottom);
    if (x || y) map.panBy([x, y], { duration: options.still ? 0 : 200 });
  };

  map.on("style.load", () => {
    map.addImage("star", star(colours.fill, colours.ring, true), { pixelRatio: 2 });
    map.addImage("star-many", star(colours.fill, colours.ring, false, 34), { pixelRatio: 2 });
    map.addImage("star-lit", star(colours.lit, colours.ring, true, 44), { pixelRatio: 2 });
    options.onReady();
  });

  // Hit area around a marker, for fingers
  const hits = (p: maplibregl.Point) =>
    map.getLayer("point")
      ? map.queryRenderedFeatures(
          [
            [p.x - 14, p.y - 14],
            [p.x + 14, p.y + 14],
          ],
          { layers: ["cluster", "point"] },
        )
      : [];

  map.on("click", async (event) => {
    const features = hits(event.point);
    const cluster = features.find((f) => f.properties.cluster);
    if (cluster) {
      const source = map.getSource<maplibregl.GeoJSONSource>("places")!;
      const zoom = await source.getClusterExpansionZoom(cluster.properties.cluster_id);
      const [lng, lat] = (cluster.geometry as Point).coordinates;
      map.easeTo({ center: [lng, lat], zoom, duration: options.still ? 0 : 400 });
      return;
    }
    const keys = new Set(features.map((f) => f.properties.key as string));
    const places = [...keys].flatMap((k) => groups.get(k) ?? []);
    if (places.length) open(places);
  });
  map.on("mousemove", (event) => {
    map.getCanvas().style.cursor = hits(event.point).length ? "pointer" : "";
  });

  // A single failed file is not worth giving up the map: only if nothing is drawn a little later
  let giveUp: number | undefined;
  map.on("data", (event) => {
    if (drawn || !("tile" in event) || !event.tile || event.sourceId !== "openmaptiles") return;
    drawn = true;
    clearTimeout(giveUp);
  });
  map.on("error", () => {
    if (!drawn) giveUp ??= window.setTimeout(options.onProblem, 4000);
  });
  map.once("idle", () => (container.dataset.idle = "true"));

  return {
    setPlaces(list: SearchEntry[]) {
      popup?.remove();
      entries = new Map(list.map((e) => [e.id, e]));
      groups = new Map();
      for (const e of list) {
        const group = groups.get(key(e));
        if (group) group.push(e);
        else groups.set(key(e), [e]);
      }
      data(
        "places",
        [...groups.values()].map((g) => point(g[0], g.length)),
      );
    },
    fit(list: SearchEntry[] | null) {
      const bounds = new maplibregl.LngLatBounds();
      list?.forEach((e) => bounds.extend(at(e)));
      map.fitBounds(bounds.isEmpty() ? EGYPT : bounds, {
        padding: bounds.isEmpty() ? 24 : 56,
        maxZoom: 12,
        duration: options.still ? 0 : 400,
      });
    },
    highlight(id: string | null) {
      const e = (id ? entries.get(id) : undefined) ?? opened;
      data("lit", e ? [point(e)] : []);
    },
    show(id: string) {
      const e = entries.get(id);
      if (!e) return;
      popup?.remove();
      map.once("moveend", () => open(groups.get(key(e))!));
      map.easeTo({
        center: at(e),
        zoom: Math.max(map.getZoom(), 12),
        offset: [0, 90],
        duration: options.still ? 0 : 400,
      });
    },
    camera: (): Camera => ({ center: map.getCenter().toArray(), zoom: map.getZoom() }),
    remove: () => {
      clearTimeout(giveUp);
      map.remove();
    },
  };
}

export type PlaceMap = ReturnType<typeof createMap>;
