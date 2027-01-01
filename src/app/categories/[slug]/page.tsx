import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryIntros } from "@/components/place/content";
import { ListPage } from "@/components/place/ListPage";
import { categories } from "@/content/taxonomy";
import { hasCategoryPage, inCategory } from "@/lib/places";
import { pageMetadata, socialImage } from "@/lib/seo";
import type { CategoryId } from "@/types";

export const dynamicParams = false;

const pages = () => (Object.keys(categories) as CategoryId[]).filter(hasCategoryPage);
const find = (slug: string) => pages().find((id) => categories[id].slug === slug);

export const generateStaticParams = () => pages().map((id) => ({ slug: categories[id].slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = find((await params).slug);
  if (!id) return {};
  const first = inCategory(id)[0]!;
  const image = socialImage(first.image.sourceUrl);
  return pageMetadata({
    title: `${categories[id].plural} in Egypt`,
    description: categoryIntros[id],
    path: `/categories/${categories[id].slug}`,
    image: image ? { url: image, alt: first.name } : undefined,
  });
}

export default async function CategoryPage({ params }: Props) {
  const id = find((await params).slug);
  if (!id) notFound();
  return (
    <ListPage
      title={categories[id].plural}
      intro={categoryIntros[id]}
      path={`/categories/${categories[id].slug}`}
      places={inCategory(id)}
      noteBy="governorate"
      others={{
        title: "Other kinds of place",
        links: pages()
          .filter((other) => other !== id)
          .map((other) => ({
            label: categories[other].plural,
            href: `/categories/${categories[other].slug}`,
          })),
      }}
    />
  );
}
