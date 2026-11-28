import type { Metadata } from "next";
import { CatalogNav } from "@/app/catalog/components/CatalogNav";
import { SiteBlogArticle } from "@/components/site-blog/SiteBlogViews";
import { hlOf, requireSiteBlogPost, siteBlogArticleMetadata } from "@/components/site-blog/route-helpers";

/** Public URL: products host /blog/<slug> and /{ta|hi}/blog/<slug> (middleware rewrite, ?hl=). */
// searchParams (?hl=) → render per request (ISR + searchParams threw DYNAMIC_SERVER_USAGE → 500).
export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: { hl?: string } };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return siteBlogArticleMetadata("products", params.slug, hlOf(searchParams.hl));
}

export default async function SiteBlogArticlePage({ params, searchParams }: Props) {
  requireSiteBlogPost("products", params.slug);
  return (
    <>
      <CatalogNav />
      <SiteBlogArticle kind="products" slug={params.slug} locale={hlOf(searchParams.hl)} />
      
    </>
  );
}
