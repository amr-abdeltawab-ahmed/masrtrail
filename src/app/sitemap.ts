import type { MetadataRoute } from "next";
import { categories, governorates } from "@/content/taxonomy";
import { hasCategoryPage, hasGovernoratePage, places } from "@/lib/places";
import { absolute } from "@/lib/seo";
import type { CategoryId } from "@/types";

export const dynamic = "force-static";

/** Every indexable page; /favorites is noindex and so not listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/explore",
    "/about",
    ...(Object.keys(categories) as CategoryId[])
      .filter(hasCategoryPage)
      .map((id) => `/categories/${categories[id].slug}`),
    ...Object.keys(governorates)
      .filter(hasGovernoratePage)
      .map((id) => `/governorates/${id}`),
  ];
  return [
    ...paths.map((path) => ({ url: absolute(path) })),
    ...places.map((p) => ({ url: absolute(`/places/${p.slug}`), lastModified: p.importedAt })),
  ];
}
