import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FREE_TOOLS, getFreeTool } from "../../tools/_free/registry";
import { NET_EXTRA_TOOLS } from "../../tools/_free/registry-net";
import { CATEGORY_META } from "../../tools/_free/categories";
import { FreeToolPage, freeToolMetadata } from "../../tools/_free/FreeToolPage";
import { NetOnlyToolPage, netOnlyToolMetadata } from "../../tools/_free/NetOnlyToolPage";
import { CategoryPage, categoryMetadata } from "../../tools/_free/CategoryPage";

/** ebenezerdigital.net /tools/{slug} (tool) and /{category} (category) — rewritten here by middleware. */
type Props = { params: { slug: string } };

export const dynamicParams = false;

export function generateStaticParams() {
  return [...CATEGORY_META.map((c) => c.slug), ...FREE_TOOLS.map((t) => t.slug), ...NET_EXTRA_TOOLS.map((t) => t.slug)].map((slug) => ({ slug }));
}

const isCat = (s: string) => CATEGORY_META.some((c) => c.slug === s);

export function generateMetadata({ params }: Props): Metadata {
  if (isCat(params.slug)) return categoryMetadata(params.slug);
  if (getFreeTool(params.slug)) return freeToolMetadata(params.slug);
  return netOnlyToolMetadata(params.slug);
}

export default function Page({ params }: Props) {
  if (isCat(params.slug)) return <CategoryPage slug={params.slug} />;
  if (getFreeTool(params.slug)) return <FreeToolPage slug={params.slug} />;
  if (NET_EXTRA_TOOLS.some((t) => t.slug === params.slug)) return <NetOnlyToolPage slug={params.slug} />;
  notFound();
}
