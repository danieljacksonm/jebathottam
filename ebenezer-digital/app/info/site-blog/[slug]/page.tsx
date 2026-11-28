import type { Metadata } from "next";

import { SiteBlogArticle } from "@/components/site-blog/SiteBlogViews";
import { hlOf, requireSiteBlogPost, siteBlogArticleMetadata } from "@/components/site-blog/route-helpers";

/** Public URL: info host /blog/<slug> and /{ta|hi}/blog/<slug> (middleware rewrite, ?hl=). */
// searchParams (?hl=) → render per request (ISR + searchParams threw DYNAMIC_SERVER_USAGE → 500).
export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: { hl?: string } };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return siteBlogArticleMetadata("info", params.slug, hlOf(searchParams.hl));
}

export default async function SiteBlogArticlePage({ params, searchParams }: Props) {
  requireSiteBlogPost("info", params.slug);
  return (
    <>
      
      <SiteBlogArticle kind="info" slug={params.slug} locale={hlOf(searchParams.hl)} />
      
    </>
  );
}
