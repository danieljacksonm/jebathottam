import type { Metadata } from "next";
import { StoreNav } from "@/app/products/components/StoreNav";
import { SiteBlogArticle } from "@/components/site-blog/SiteBlogViews";
import { hlOf, requireSiteBlogPost, siteBlogArticleMetadata } from "@/components/site-blog/route-helpers";

/** Public URL: store host /blog/<slug> and /{ta|hi}/blog/<slug> (middleware rewrite, ?hl=). */
// searchParams (?hl=) → render per request (ISR + searchParams threw DYNAMIC_SERVER_USAGE → 500).
export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: { hl?: string } };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return siteBlogArticleMetadata("store", params.slug, hlOf(searchParams.hl));
}

export default async function SiteBlogArticlePage({ params, searchParams }: Props) {
  requireSiteBlogPost("store", params.slug);
  return (
    <div className="store-root">
      <StoreNav />
      <SiteBlogArticle kind="store" slug={params.slug} locale={hlOf(searchParams.hl)} />
      
    </div>
  );
}
