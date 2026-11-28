import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db, type BlogPost } from "@/lib/db";
import { ArticleView } from "./ArticleView";
import { RelatedShopLinks } from "@/app/catalog/components/RelatedShopLinks";
import type { JournalPost } from "../lib";
import { breadcrumbLd, ldJson, ORG_ID } from "@/lib/seo/org-schema";
import {
  canonicalFor,
  publicPathForLocale,
  SITE_ICONS,
  JOURNAL_URL,
  type SeoLocale,
} from "@/lib/site-url";
import { contentKeyFor, resolveLocalizedContent, type LocalizedPage } from "@/lib/i18n/resolve-content";
import { getPublishedLocales, isPublishedLocale } from "@/lib/i18n/published-locales";
import { getCrossSiteJournalPost, getWriterJournalPost } from "@/lib/journal-writer-posts";

type Props = { params: { slug: string } };
type LoadedPost = BlogPost & { indexable?: boolean };

/** CMS/edu first (unchanged), then writer articles from Prisma JournalPost, then the static cross-site explainers (noindex). */
async function loadPost(slug: string): Promise<LoadedPost | undefined> {
  return (await db.getBlogPostBySlug(slug)) ?? (await getWriterJournalPost(slug)) ?? getCrossSiteJournalPost(slug);
}

function requestLocale(): string {
  return (headers().get("x-eben-locale") || "en").toLowerCase();
}

async function localizedFor(slug: string, locale: string): Promise<LocalizedPage | null> {
  if (locale === "en") return null;
  return resolveLocalizedContent(contentKeyFor("journal", slug), locale);
}

/** Published (indexable) locales that have a real translation of this article, plus en. */
async function translatedPublishedLocales(slug: string): Promise<string[]> {
  const out: string[] = ["en"];
  for (const loc of getPublishedLocales()) {
    if (loc === "en") continue;
    if (await localizedFor(slug, loc)) out.push(loc);
  }
  return out;
}

/** Relative cover paths (e.g. /api/journal-cover/<slug>) → absolute for OG / JSON-LD. */
function absUrl(u?: string | null): string | undefined {
  if (!u) return undefined;
  return u.startsWith("/") ? `${JOURNAL_URL}${u}` : u;
}

function urlFor(slug: string, locale: string): string {
  const pub = publicPathForLocale(`/blog/${slug}`, locale as SeoLocale, "journal");
  return `${JOURNAL_URL}${pub === "/" ? "" : pub}`;
}

function applyLocalized(post: LoadedPost, localized: LocalizedPage | null): LoadedPost {
  if (!localized) return post;
  return {
    ...post,
    title: localized.title,
    excerpt: localized.excerpt,
    content: localized.body || post.content,
    seoTitle: localized.metaTitle || localized.title,
    seoDescription: localized.metaDescription || localized.excerpt,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const base = await loadPost(params.slug);
  if (!base) notFound(); // real 404 instead of a 200 "Story not found" soft-404

  const locale = requestLocale();
  const localized = await localizedFor(params.slug, locale);
  const post = applyLocalized(base, localized);

  const title = post.seoTitle || `${post.title} | Ebenezer Journal`;
  const description = post.seoDescription || post.excerpt;
  const images = post.coverImage
    ? [{ url: absUrl(post.coverImage)!, alt: post.title }, ...(post.gallery || []).slice(1, 4).map((url) => ({ url }))]
    : undefined;
  const path = `/blog/${post.slug}`;
  const thinLearn = post.slug.startsWith("learn-");
  const unpublished = locale !== "en" && !isPublishedLocale(locale);
  // A /ta or /hi page is only indexable when it carries a real translation; otherwise it is an
  // English shell → noindex + canonical to English (never index English as a translation).
  const untranslated = locale !== "en" && !localized;
  const indexable = !thinLearn && !unpublished && !untranslated && base.indexable !== false;
  const selfCanonical = locale !== "en" && !!localized && !unpublished;
  const canonical = selfCanonical ? urlFor(post.slug, locale) : canonicalFor(path);

  const languages: Record<string, string> = {};
  for (const loc of await translatedPublishedLocales(post.slug)) languages[loc] = urlFor(post.slug, loc);
  languages["x-default"] = languages.en;

  return {
    title,
    description,
    keywords: post.tags,
    icons: SITE_ICONS,
    robots: indexable
      ? { index: true, follow: true, googleBot: { index: true, follow: true } }
      : { index: false, follow: true, googleBot: { index: false, follow: true } },
    openGraph: {
      title: post.title,
      description,
      type: "article",
      url: canonical,
      publishedTime: post.publishedAt?.toISOString?.() || undefined,
      modifiedTime: post.updatedAt?.toISOString?.() || undefined,
      authors: [post.author],
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: post.coverImage ? [absUrl(post.coverImage)!] : undefined,
    },
    alternates: {
      canonical,
      languages,
      types: {
        "application/rss+xml": [{ url: "/api/blog/rss", title: "Ebenezer Journal RSS" }],
      },
    },
  };
}

import { findAiImage } from "@/lib/ai-image";

function toView(p: LoadedPost): JournalPost {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    content: p.content,
    // Articles without a fitting image use their pre-generated AI illustration (never generated at request time).
    coverImage: p.coverImage || findAiImage(`journal:${p.slug}`)?.url,
    gallery: p.gallery,
    category: p.category,
    publishedAt: p.publishedAt ? new Date(p.publishedAt).toISOString() : undefined,
    author: p.author,
    tags: p.tags,
    relatedSlugs: p.relatedSlugs,
    aiPrompt: p.aiPrompt,
    promoteProducts: p.promoteProducts,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
  };
}

export default async function BlogPostPage({ params }: Props) {
  const base = await loadPost(params.slug);
  if (!base) notFound();
  const locale = requestLocale();
  const localized = base ? await localizedFor(params.slug, locale) : null;
  const post = base ? applyLocalized(base, localized) : undefined;

  let related: JournalPost[] = [];
  if (post?.relatedSlugs?.length) {
    const rows = await Promise.all(post.relatedSlugs.map((s) => loadPost(s)));
    related = rows.filter((r): r is LoadedPost => Boolean(r)).map(toView);
  }

  const pageUrl = post
    ? localized && isPublishedLocale(locale)
      ? urlFor(post.slug, locale)
      : canonicalFor(`/blog/${post.slug}`)
    : "";

  const jsonLd = post
    ? {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.title,
        description: post.seoDescription || post.excerpt,
        inLanguage: localized ? locale : "en",
        author: { "@type": "Organization", name: post.author, url: "https://ebenezerdigital.com" },
        datePublished: post.publishedAt?.toISOString?.() || post.publishedAt,
        dateModified: post.updatedAt?.toISOString?.() || post.updatedAt,
        image: [absUrl(post.coverImage), ...(post.gallery || [])].filter(Boolean),
        keywords: (post.tags || []).join(", "),
        url: pageUrl,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": pageUrl,
        },
        publisher: {
          "@type": "Organization",
          "@id": ORG_ID,
          name: "Ebenezer Digital",
          logo: {
            "@type": "ImageObject",
            url: "https://journal.ebenezerdigital.info/brand/eben-mark.svg",
          },
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }}
        />
      )}
      {post && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: ldJson(
              breadcrumbLd([
                { name: "Ebenezer Journal", url: JOURNAL_URL },
                { name: post.title, url: pageUrl },
              ])
            ),
          }}
        />
      )}
      <ArticleView
        slug={params.slug}
        initialPost={post ? toView(post) : undefined}
        initialRelated={related}
      />
      {post ? <RelatedShopLinks text={`${post.title} ${(post.tags || []).join(" ")}`} /> : null}
    </>
  );
}
