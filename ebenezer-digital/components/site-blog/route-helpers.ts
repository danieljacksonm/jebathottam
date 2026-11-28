import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { JOURNAL_ORIGIN, SITE_BLOGS, SITE_BLOG_MIN_INDEX_WORDS, getSiteBlogPost, getSiteBlogTopic, publishedSiteBlogLocales, siteBlogTopicUrl, siteBlogUrl, type SiteBlogKind, type SiteBlogLocale } from "@/lib/site-blog";
import { loadLocalized } from "./SiteBlogViews";


export function siteBlogIndexMetadata(kind: SiteBlogKind, hl: SiteBlogLocale = "en"): Metadata {
  const c = SITE_BLOGS[kind];
  const lang: SiteBlogLocale = hl === "ta" || hl === "hi" ? hl : "en";
  const url = siteBlogUrl(kind, undefined, lang);
  const en = siteBlogUrl(kind);
  const title = `${c.blogName} | ${c.siteName}`;
  const languages: Record<string, string> = { en, "x-default": en, ta: siteBlogUrl(kind, undefined, "ta"), hi: siteBlogUrl(kind, undefined, "hi") };
  return {
    metadataBase: new URL(c.origin),
    title: { absolute: title },
    description: c.tagline,
    alternates: { canonical: url, languages },
    openGraph: { type: "website", url, title, description: c.tagline, siteName: c.siteName, images: [{ url: "https://ebenezerdigital.com/brand/eben-logo-512.png" }], locale: lang === "ta" ? "ta_IN" : lang === "hi" ? "hi_IN" : "en_IN" },
    twitter: { card: "summary", title, description: c.tagline },
    robots: { index: true, follow: true },
  };
}

export function hlOf(v?: string | string[]): SiteBlogLocale {
  const x = Array.isArray(v) ? v[0] : v;
  return x === "ta" || x === "hi" ? x : "en";
}

/** Unknown slug: old /blog/<slug> links used to 301 to the journal — keep that, never 200 a duplicate. */
export function requireSiteBlogPost(kind: SiteBlogKind, slug: string) {
  const post = getSiteBlogPost(kind, slug);
  if (post) return post;
  if (/^[a-z0-9-]{3,120}$/.test(slug)) permanentRedirect(`${JOURNAL_ORIGIN}/${slug}`);
  notFound();
}

export async function siteBlogArticleMetadata(kind: SiteBlogKind, slug: string, hl: SiteBlogLocale): Promise<Metadata> {
  const c = SITE_BLOGS[kind];
  const post = getSiteBlogPost(kind, slug);
  if (!post) return { robots: { index: false } };
  if ((post.words || 0) < SITE_BLOG_MIN_INDEX_WORDS) return { robots: { index: false, follow: true }, title: post.title };
  const tr = await loadLocalized(kind, slug, hl);
  const lang: SiteBlogLocale = tr ? hl : "en";
  const url = siteBlogUrl(kind, slug, lang);
  const en = siteBlogUrl(kind, slug);
  const languages: Record<string, string> = { en, "x-default": en };
  for (const l of publishedSiteBlogLocales(kind, slug)) languages[l] = siteBlogUrl(kind, slug, l);
  const title = (tr?.metaTitle || post.seoTitle || post.title).slice(0, 90);
  const description = tr?.metaDescription || post.seoDescription || post.excerpt;
  const image = post.coverImage ? new URL(post.coverImage, c.origin).toString() : "https://ebenezerdigital.com/brand/eben-logo-512.png";
  return {
    metadataBase: new URL(c.origin),
    title: { absolute: `${title} | ${c.siteName}` },
    description,
    keywords: post.tags,
    alternates: { canonical: url, languages },
    openGraph: { type: "article", url, title, description, siteName: c.siteName, publishedTime: post.publishedAt, modifiedTime: post.updatedAt, section: post.category, tags: post.tags, images: [{ url: image, alt: post.coverAlt || post.title }], locale: lang === "ta" ? "ta_IN" : lang === "hi" ? "hi_IN" : "en_IN" },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: { index: true, follow: true, "max-image-preview": "large" },
  };
}

export function siteBlogTopicMetadata(kind: SiteBlogKind, slug: string, hl: SiteBlogLocale = "en"): Metadata {
  const c = SITE_BLOGS[kind];
  const topic = getSiteBlogTopic(kind, slug);
  const posts = (topic?.posts || []).filter((p) => (p.words || 0) >= SITE_BLOG_MIN_INDEX_WORDS);
  if (!topic || !posts.length) {
    return { title: "Topic not found", robots: { index: false, follow: true } };
  }
  const lang: SiteBlogLocale = hl === "ta" || hl === "hi" ? hl : "en";
  const url = siteBlogTopicUrl(kind, topic.name, lang);
  const en = siteBlogTopicUrl(kind, topic.name);
  const title = `${topic.name} — ${c.blogName}`;
  const description = `Plain-language ${topic.name.toLowerCase()} guides from ${c.siteName}. ${posts.length} article${posts.length === 1 ? "" : "s"}.`;
  return {
    title,
    description,
    alternates: { canonical: url, languages: { en, "x-default": en, ta: siteBlogTopicUrl(kind, topic.name, "ta"), hi: siteBlogTopicUrl(kind, topic.name, "hi") } },
    openGraph: { type: "website", url, title, description, siteName: c.siteName, locale: lang === "ta" ? "ta_IN" : lang === "hi" ? "hi_IN" : "en_IN" },
    robots: { index: true, follow: true },
  };
}
