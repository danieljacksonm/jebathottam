import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { getAllNews, readingMinutes } from "../data";
import { getPublicNewsBySlug, listRelatedNews } from "@/lib/news-service";
import { applyNewsLocale, applyNewsLocaleList } from "@/lib/news-localize";
import { NewsArticleView } from "./NewsArticleView";
import { RelatedShopLinks } from "@/app/catalog/components/RelatedShopLinks";
import { NEWS_URL, SITE_ICONS } from "@/lib/site-url";
import { absoluteUrl, breadcrumbLd, ldJson, ORG_ID } from "@/lib/seo/org-schema";
import {
  inferNewsSourceType,
  newsPublicPath,
  newsPublicUrl,
  sourceTypeLabel,
} from "@/lib/news-url";
import { newsHreflang, newsLocaleIndexable, newsLocaleUrl } from "@/lib/news-locale-index";
import { explainerForSummary, EXPLAINER_DESK } from "@/lib/news-explainers";

type Props = { params: { slug: string } };

/** Seed articles can be static; headers() still opts into dynamic when present. */
export const revalidate = 300;

export async function generateStaticParams() {
  return getAllNews().map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const raw = await getPublicNewsBySlug(params.slug);
  if (!raw) return { title: "News | Ebenezer", robots: { index: false, follow: true } };
  const locale = (headers().get("x-eben-locale") || "en").toLowerCase();
  const article = applyNewsLocale(raw, locale);
  const modified = article.updatedAt || article.publishedAt;
  // Translated story: indexable + self-canonical only when its locale is open and the
  // overlay passes the quality gate (lib/news-locale-index.ts). Else noindex → English.
  const indexable = newsLocaleIndexable(raw, locale);
  const canonical = indexable
    ? newsLocaleUrl(article.region, article.slug, locale)
    : newsPublicUrl(article.region, article.slug);
  return {
    title: article.seoTitle || `${article.title} | E> News`,
    description: article.seoDescription || article.dek,
    authors: [{ name: article.byline || article.sourceLabel }],
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title: article.title,
      description: article.dek,
      url: canonical,
      images: article.coverImage ? [article.coverImage] : undefined,
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: modified,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.dek,
      images: article.coverImage ? [article.coverImage] : undefined,
    },
    alternates: {
      canonical,
      languages: newsHreflang(raw),
    },
    icons: SITE_ICONS,
  };
}

export default async function NewsArticlePage({ params }: Props) {
  const raw = await getPublicNewsBySlug(params.slug);
  if (!raw) notFound();

  const locale = (headers().get("x-eben-locale") || "en").toLowerCase();
  const article = applyNewsLocale(raw, locale);

  const canonicalPath = newsPublicPath(article.region, article.slug);
  const publicPath = headers().get("x-eben-public-path") || "";
  const alreadyCanonical = publicPath === canonicalPath;
  const needsSlugFix = params.slug !== article.slug;
  const needsPathFix =
    Boolean(publicPath) &&
    !alreadyCanonical &&
    (publicPath.startsWith("/blog/news/") || /^\/[^/]+$/.test(publicPath));

  // Permanent — temporary redirect() was 307 and weakened ownership signals.
  if (needsSlugFix || needsPathFix) {
    permanentRedirect(canonicalPath);
  }

  const relatedRaw = await listRelatedNews(raw, 4);
  const related = applyNewsLocaleList(relatedRaw, locale);

  const modified = article.updatedAt || article.publishedAt;
  const canonical = newsLocaleIndexable(raw, locale)
    ? newsLocaleUrl(article.region, article.slug, locale)
    : newsPublicUrl(article.region, article.slug);
  const sourceType = inferNewsSourceType(article);
  const ex = article.explainer;
  const summaryUrl = ex ? newsPublicUrl(ex.summaryRegion, ex.summarySlug) : undefined;
  const explainerRec = ex ? undefined : explainerForSummary(raw.slug);
  const explainerLink = explainerRec
    ? { region: explainerRec.region, slug: explainerRec.slug, title: explainerRec.title }
    : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.dek,
    image: absoluteUrl(article.coverImage, NEWS_URL),
    datePublished: article.publishedAt,
    dateModified: modified,
    author: ex
      ? { "@type": "Organization", name: EXPLAINER_DESK, url: `${NEWS_URL}/newsroom/about` }
      : { "@type": "Organization", name: article.sourceLabel },
    articleSection: article.region,
    wordCount: article.body.join(" ").split(/\s+/).filter(Boolean).length,
    publisher: {
      "@type": "NewsMediaOrganization",
      name: "Ebenezer News",
      url: NEWS_URL,
      parentOrganization: { "@id": ORG_ID },
      logo: {
        "@type": "ImageObject",
        url: `${NEWS_URL}/og-news.png`,
      },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    isBasedOn: ex ? [summaryUrl, ex.sourceUrl].filter(Boolean) : article.originalUrl || undefined,
    ...(explainerLink ? { relatedLink: newsPublicUrl(explainerLink.region, explainerLink.slug) } : {}),
    timeRequired: `PT${readingMinutes(article)}M`,
    genre: sourceTypeLabel(sourceType),
    inLanguage: locale,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson(
            breadcrumbLd([
              { name: "Ebenezer News", url: NEWS_URL },
              { name: article.title, url: canonical },
            ])
          ),
        }}
      />
      <NewsArticleView article={{ ...article, sourceType }} related={related} explainerLink={explainerLink} />
      <RelatedShopLinks text={article.title} />
    </>
  );
}
