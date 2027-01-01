import { EGYPT, NILE, project, VIEW } from "@/content/egypt-outline";

const STAR =
  "M0,-13 L3.8,-9.2 L9.2,-9.2 L9.2,-3.8 L13,0 L9.2,3.8 L9.2,9.2 L3.8,9.2 L0,13 L-3.8,9.2 L-9.2,9.2 L-9.2,3.8 L-13,0 L-9.2,-3.8 L-9.2,-9.2 L-3.8,-9.2 Z";

export function Locator({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const { x, y } = project(lat, lng);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`-20 -20 ${VIEW.width + 40} ${VIEW.height + 40}`}
      className="h-auto w-full"
    >
      <path
        d={EGYPT}
        fill="currentColor"
        fillOpacity="0.07"
        stroke="currentColor"
        strokeOpacity="0.6"
        strokeWidth="1"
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
      <path
        d={STAR}
        transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(2.4)`}
        fill="#E0B271"
        stroke="#0C1D22"
        strokeWidth="1"
      />
    </svg>
  );
}
