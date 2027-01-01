import type { Place } from "@/types";

export function Photo({
  image,
  alt,
  sizes,
  className = "",
  priority = false,
}: {
  image: Place["image"];
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  const base = `/places/${image.file}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export, sizes made in advance
    <img
      src={`${base}-960.avif`}
      srcSet={`${base}-480.avif ${Math.min(480, image.width)}w, ${base}-960.avif ${image.width}w`}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={className}
      style={{ backgroundColor: image.color }}
    />
  );
}
