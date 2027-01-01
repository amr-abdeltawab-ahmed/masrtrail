import { External } from "./place/Credit";

export type SceneImage = {
  src: string; // files are `${src}-800.avif` and `${src}-${width}.avif`
  width: number;
  alt: string;
  credit?: { author: string; license: string; licenseUrl: string; sourceUrl: string };
  color: string;
  position?: string;
};

export function SceneCredit({ credit }: { credit: NonNullable<SceneImage["credit"]> }) {
  return (
    <>
      <External href={credit.sourceUrl}>{credit.author}</External>,{" "}
      <External href={credit.licenseUrl}>{credit.license}</External>
    </>
  );
}

type Props = {
  scene: SceneImage;
  className?: string;
  sizes?: string;
  load?: "now" | "lazy" | "never";
  /** Credit on the picture itself, for a picture with no text or link over it. */
  tag?: boolean;
  children?: React.ReactNode;
};

export function Scene({
  scene,
  className = "relative",
  sizes = "100vw",
  load = "lazy",
  tag = false,
  children,
}: Props) {
  return (
    <div className={`overflow-hidden ${className}`} style={{ backgroundColor: scene.color }}>
      {load !== "never" && (
        // eslint-disable-next-line @next/next/no-img-element -- static export, sizes made in advance
        <img
          sizes={sizes}
          srcSet={`${scene.src}-800.avif 800w, ${scene.src}-${scene.width}.avif ${scene.width}w`}
          src={`${scene.src}-${scene.width}.avif`}
          alt={scene.alt}
          loading={load === "lazy" ? "lazy" : "eager"}
          fetchPriority={load === "now" ? "high" : undefined}
          decoding="async"
          className="absolute inset-0 size-full object-cover"
          style={{ objectPosition: scene.position }}
        />
      )}
      {children}
      {tag && scene.credit && (
        <span className="on-dark absolute bottom-0 left-0 bg-ink px-3.5 py-2 text-sm">
          <SceneCredit credit={scene.credit} />
        </span>
      )}
    </div>
  );
}
