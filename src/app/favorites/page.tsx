import { Saved } from "@/components/saved/Saved";
import { pageMetadata } from "@/lib/seo";

export const metadata = {
  ...pageMetadata({
    title: "Saved places",
    description: "Your favourites, visited places and bucket list, kept in this browser.",
    path: "/favorites",
  }),
  robots: { index: false },
};

export default function FavoritesPage() {
  return <Saved />;
}
