import type { Metadata } from "next";
import { ToolsHeader } from "@/app/tools/ToolsHeader";
import { SiteBlogArticle } from "@/components/site-blog/SiteBlogViews";
import { hlOf, requireSiteBlogPost, siteBlogArticleMetadata } from "@/components/site-blog/route-helpers";

/** Public URL: tools host /blog/<slug> and /{ta|hi}/blog/<slug> (middleware rewrite, ?hl=). */
// searchParams (?hl=) → render per request (ISR + searchParams threw DYNAMIC_SERVER_USAGE → 500).
export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: { hl?: string } };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return siteBlogArticleMetadata("tools", params.slug, hlOf(searchParams.hl));
}

export default async function SiteBlogArticlePage({ params, searchParams }: Props) {
  requireSiteBlogPost("tools", params.slug);
  return (
    <>
      <ToolsHeader />
      <SiteBlogArticle kind="tools" slug={params.slug} locale={hlOf(searchParams.hl)} />
      
    </>
  );
}
