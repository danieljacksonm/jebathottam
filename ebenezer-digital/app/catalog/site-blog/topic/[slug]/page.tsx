import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SiteBlogTopic } from "@/components/site-blog/SiteBlogViews";
import { hlOf, siteBlogTopicMetadata } from "@/components/site-blog/route-helpers";
import { getSiteBlogTopic, SITE_BLOG_MIN_INDEX_WORDS } from "@/lib/site-blog";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: { hl?: string } };

export function generateMetadata({ params, searchParams }: Props): Metadata {
  return siteBlogTopicMetadata("products", params.slug, hlOf(searchParams.hl));
}

export default function SiteBlogTopicPage({ params, searchParams }: Props) {
  const topic = getSiteBlogTopic("products", params.slug);
  if (!topic || !topic.posts.some((p) => (p.words || 0) >= SITE_BLOG_MIN_INDEX_WORDS)) notFound();
  return <SiteBlogTopic kind="products" slug={params.slug} locale={hlOf(searchParams.hl)} />;
}
