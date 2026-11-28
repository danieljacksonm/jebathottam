import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import { StudioPageShell } from "@/components/studio/StudioPageShell";
import { loadArticles } from "@/lib/content-engine";
import {
  pageMetadata,
  publicPathForLocale,
  SITE_URL,
  type SeoLocale,
} from "@/lib/site-url";
import { contentKeyFor, resolveLocalizedContent, type LocalizedPage } from "@/lib/i18n/resolve-content";
import { getPublishedLocales, isPublishedLocale } from "@/lib/i18n/published-locales";
import { absoluteUrl, articleLd, breadcrumbLd, ldJson } from "@/lib/seo/org-schema";

export const dynamic = "force-dynamic";

function publishedInsights() {
  return loadArticles("studio-insights").filter(
    (p) => p.status === "published" && p.indexable !== false
  );
}

function requestLocale(): string {
  return (headers().get("x-eben-locale") || "en").toLowerCase();
}

async function localizedFor(slug: string, locale: string): Promise<LocalizedPage | null> {
  if (locale === "en") return null;
  return resolveLocalizedContent(contentKeyFor("studio-insights", slug), locale);
}

function urlFor(slug: string, locale: string): string {
  const pub = publicPathForLocale(`/insights/${slug}`, locale as SeoLocale, "studio");
  return `${SITE_URL}${pub === "/" ? "" : pub}`;
}

export function generateStaticParams() {
  return publishedInsights().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const base = publishedInsights().find((p) => p.slug === params.slug);
  if (!base) return {};
  const locale = requestLocale();
  const localized = await localizedFor(params.slug, locale);
  const title = localized?.metaTitle || localized?.title || base.title;
  const description = localized?.metaDescription || localized?.excerpt || base.excerpt;
  const unpublished = locale !== "en" && !isPublishedLocale(locale);
  const untranslated = locale !== "en" && !localized;
  const indexable = !unpublished && !untranslated && base.indexable !== false;
  const selfCanonical = locale !== "en" && !!localized && !unpublished;

  const languages: Record<string, string> = { en: urlFor(base.slug, "en") };
  for (const loc of getPublishedLocales()) {
    if (loc === "en") continue;
    if (await localizedFor(base.slug, loc)) languages[loc] = urlFor(base.slug, loc);
  }
  languages["x-default"] = languages.en;

  return {
    ...pageMetadata({
      title: `${title} | Ebenezer Insights`,
      description,
      path: `/insights/${base.slug}`,
      index: indexable,
    }),
    alternates: {
      canonical: selfCanonical ? urlFor(base.slug, locale) : urlFor(base.slug, "en"),
      languages,
    },
  };
}

export default async function InsightArticlePage({ params }: { params: { slug: string } }) {
  const base = publishedInsights().find((p) => p.slug === params.slug);
  if (!base) notFound();
  const locale = requestLocale();
  const localized = await localizedFor(params.slug, locale);
  const title = localized?.title || base.title;
  const excerpt = localized?.excerpt || base.excerpt;
  const body = localized?.body || base.body;
  const pageUrl = localized && isPublishedLocale(locale) ? urlFor(base.slug, locale) : urlFor(base.slug, "en");
  const ld = articleLd({
    url: pageUrl,
    headline: title,
    description: excerpt,
    image: absoluteUrl(base.coverImage, SITE_URL),
    datePublished: base.publishedAt,
    dateModified: (base as { updatedAt?: string }).updatedAt || base.publishedAt,
    section: base.category,
    inLanguage: localized ? locale : "en",
    authorName: "Ebenezer Digital Services team",
    authorUrl: `${SITE_URL}/why`,
  });
  const crumbs = breadcrumbLd([
    { name: "Ebenezer Digital", url: SITE_URL },
    { name: "Insights", url: `${SITE_URL}/insights` },
    { name: title, url: pageUrl },
  ]);

  return (
    <StudioPageShell kicker={base.category} title={title} lead={excerpt} backHref="/insights" backLabel="All insights">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbs) }} />
      {base.coverImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={base.coverImage} alt={title} width={1600} height={900} className="mb-10 aspect-[16/9] w-full rounded-2xl border border-white/10 object-cover" />
      ) : null}
      <article className="studio-article">
        <ReactMarkdown>{body}</ReactMarkdown>
      </article>
    </StudioPageShell>
  );
}
