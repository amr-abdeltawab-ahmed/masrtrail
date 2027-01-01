import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListPage } from "@/components/place/ListPage";
import { governorateIntros } from "@/content/governorates";
import { governorates } from "@/content/taxonomy";
import { hasGovernoratePage, inGovernorate } from "@/lib/places";
import { pageMetadata, socialImage } from "@/lib/seo";

export const dynamicParams = false;

const pages = () => Object.keys(governorates).filter(hasGovernoratePage);

export const generateStaticParams = () => pages().map((slug) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const first = inGovernorate(slug)[0];
  if (!first) return {};
  const image = socialImage(first.image.sourceUrl);
  return pageMetadata({
    title: `Places in ${governorates[slug]}`,
    description: governorateIntros[slug]!,
    path: `/governorates/${slug}`,
    image: image ? { url: image, alt: first.name } : undefined,
  });
}

export default async function GovernoratePage({ params }: Props) {
  const { slug } = await params;
  if (!pages().includes(slug)) notFound();
  return (
    <ListPage
      title={governorates[slug]!}
      intro={governorateIntros[slug]!}
      path={`/governorates/${slug}`}
      places={inGovernorate(slug)}
      noteBy="category"
      others={{
        title: "Other governorates",
        links: pages()
          .filter((other) => other !== slug)
          .map((other) => ({ label: governorates[other]!, href: `/governorates/${other}` })),
      }}
    />
  );
}
