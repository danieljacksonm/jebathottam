import type { Metadata } from "next";
import { SaasHeader } from "@/app/saas/SaasHeader";
import { SiteBlogArticle } from "@/components/site-blog/SiteBlogViews";
import { hlOf, requireSiteBlogPost, siteBlogArticleMetadata } from "@/components/site-blog/route-helpers";

/** Public URL: saas host /blog/<slug> and /{ta|hi}/blog/<slug> (middleware rewrite, ?hl=). */
// searchParams (?hl=) → render per request (ISR + searchParams threw DYNAMIC_SERVER_USAGE → 500).
export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: { hl?: string } };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return siteBlogArticleMetadata("saas", params.slug, hlOf(searchParams.hl));
}

export default async function SiteBlogArticlePage({ params, searchParams }: Props) {
  requireSiteBlogPost("saas", params.slug);
  return (
    <>
      <SaasHeader />
      <SiteBlogArticle kind="saas" slug={params.slug} locale={hlOf(searchParams.hl)} />
      
    </>
  );
}
