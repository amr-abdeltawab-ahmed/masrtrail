export function Star({ fill, className }: { fill: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="-22 -22 44 44" width="44" height="44" className={className}>
      <path
        d="M0,-13 L3.8,-9.2 L9.2,-9.2 L9.2,-3.8 L13,0 L9.2,3.8 L9.2,9.2 L3.8,9.2 L0,13 L-3.8,9.2 L-9.2,9.2 L-9.2,3.8 L-13,0 L-9.2,-3.8 L-9.2,-9.2 L-3.8,-9.2 Z"
        fill={fill}
        stroke="#F6EFE2"
        strokeWidth="1.6"
      />
      <circle r="2.6" fill="#F6EFE2" />
    </svg>
  );
}
