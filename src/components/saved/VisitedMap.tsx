import { EGYPT, NILE, project, VIEW } from "@/content/egypt-outline";
import type { SearchEntry } from "@/types";

export function VisitedMap({ places }: { places: SearchEntry[] }) {
  return (
    <svg
      role="img"
      aria-label={`Outline of Egypt with ${places.length} visited ${places.length === 1 ? "place" : "places"} marked`}
      viewBox={`-20 -20 ${VIEW.width + 40} ${VIEW.height + 40}`}
      className="h-auto w-full"
    >
      <path
        d={EGYPT}
        fill="currentColor"
        fillOpacity="0.07"
        stroke="currentColor"
        strokeOpacity="0.6"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={NILE}
        fill="none"
        stroke="#4FA3B5"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {places.map(({ id, lat, lng }) => {
        const { x, y } = project(lat, lng);
        return (
          <circle
            key={id}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r="16"
            fill="#E0B271"
            stroke="#0C1D22"
            strokeWidth="4"
          />
        );
      })}
    </svg>
  );
}
