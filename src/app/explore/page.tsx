import { Explore } from "@/components/explore/Explore";
import { Header } from "@/components/Header";
import { byFame, places } from "@/lib/places";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Explore places",
  description: "Search Egypt's temples, mosques, museums, oases and coasts, in a grid or on a map.",
  path: "/explore",
});

export default function ExplorePage() {
  const first = byFame(places)
    .slice(0, 24)
    .map(({ id, slug, name, nameAr, category, governorate, lat, lng, fame, image }) => ({
      entry: { id, slug, name, nameAr, category, governorate, lat, lng, fame },
      image: { file: image.file, color: image.color },
    }));

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="px-gutter pt-[clamp(28px,3.6vw,52px)] pb-24">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-16 gap-y-3">
          <h1 className="font-display text-[clamp(40px,4.5vw,64px)] leading-[1.02] tracking-[-.012em] text-balance">
            Find your next place.
          </h1>
          <p className="max-w-[440px] pb-1 max-tab:hidden">
            Every place in the atlas. Search in English or Arabic, narrow it down, or see it on the
            map.
          </p>
        </div>
        <Explore first={first} total={places.length} />
      </main>
    </>
  );
}
