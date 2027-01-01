import type { Place } from "@/types";
import { MarkArabic } from "./MarkArabic";

const link = "border-b border-current/50 hover:text-accent hover:border-current";

export function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} rel="noopener" className={link}>
      {children}
    </a>
  );
}

export function PhotoCredit({ image }: { image: Place["image"] }) {
  return (
    <>
      Photo:{" "}
      {image.author && (
        <>
          <MarkArabic text={image.author} />,{" "}
        </>
      )}
      {image.licenseUrl ? (
        <External href={image.licenseUrl}>{image.license}</External>
      ) : (
        image.license
      )}
      , via <External href={image.sourceUrl}>Wikimedia Commons</External>. Resized.
    </>
  );
}
