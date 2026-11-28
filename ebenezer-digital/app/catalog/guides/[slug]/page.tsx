import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CatalogNav } from "../../components/CatalogNav";
import { getGuideBySlug, getProductById } from "@/lib/catalog/query";
import { getCatalogGuideOverlay, overlayMatches } from "@/lib/catalog/guide-locales";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { isPublishedLocale } from "@/lib/i18n/published-locales";
import { canonicalFor, PRODUCTS_URL } from "@/lib/site-url";
import { absoluteUrl, articleLd, breadcrumbLd, ldJson } from "@/lib/seo/org-schema";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string } };

function englishFields(guide: {
  title: string;
  excerpt: string;
  content: string;
  seoTitle?: string;
  seoDescription?: string;
}) {
  return {
    title: guide.title,
    excerpt: guide.excerpt,
    seoTitle: guide.seoTitle || guide.title,
    seoDescription: guide.seoDescription || guide.excerpt,
    content: guide.content,
  };
}

export function generateMetadata({ params }: Props): Metadata {
  const guide = getGuideBySlug(params.slug);
  if (!guide) return { title: "Guide" };
  const locale = resolveRequestLocale();
  const en = englishFields(guide);
  const overlay =
    locale === "en" ? null : overlayMatches(guide.slug, locale, en) ? getCatalogGuideOverlay(guide.slug, locale) : null;
  const title = overlay?.seoTitle || en.seoTitle;
  const description = overlay?.seoDescription || en.seoDescription;
  const internal = `/catalog/guides/${guide.slug}`;
  const indexable = locale === "en" || (isPublishedLocale(locale) && Boolean(overlay));
  const canonical = canonicalFor(internal, indexable ? locale : "en");
  const languages: Record<string, string> = {
    en: canonicalFor(internal, "en"),
    "x-default": canonicalFor(internal, "en"),
  };
  for (const loc of ["ta", "hi"] as const) {
    if (overlayMatches(guide.slug, loc, en)) languages[loc] = canonicalFor(internal, loc);
  }
  return {
    title,
    description,
    alternates: { canonical, languages },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Ebenezer Products",
      type: "article",
      images: [absoluteUrl((guide as { image?: string }).image, PRODUCTS_URL) || `${PRODUCTS_URL}/og-image.jpg`],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteUrl((guide as { image?: string }).image, PRODUCTS_URL) || `${PRODUCTS_URL}/og-image.jpg`],
    },
  };
}

function renderMarkdownLite(content: string) {
  return content.split("\n").map((line, i) => {
    if (line.startsWith("# ")) return null;
    if (line.startsWith("## ")) {
      return (
        <h2 key={i} className="mt-8 text-xl font-bold">
          {line.slice(3)}
        </h2>
      );
    }
    if (line.startsWith("### ")) {
      return (
        <h3 key={i} className="mt-6 text-lg font-semibold">
          {line.slice(4)}
        </h3>
      );
    }
    if (line.startsWith("- ")) {
      return (
        <li key={i} className="ml-5 list-disc text-[var(--c-ink-2)]">
          {line.slice(2).replace(/\*\*(.*?)\*\*/g, "$1")}
        </li>
      );
    }
    if (/^\d+\.\s/.test(line)) {
      return (
        <li key={i} className="ml-5 list-decimal text-[var(--c-ink-2)]">
          {line.replace(/^\d+\.\s/, "").replace(/\*\*(.*?)\*\*/g, "$1")}
        </li>
      );
    }
    if (!line.trim()) return <br key={i} />;
    const esc = line
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
    const html = esc
      .replace(
        /\[([^\]]+)\]\((https:\/\/www\.amazon\.in\/[^)\s]+)\)/g,
        '<a href="$2" class="underline text-teal-700" rel="sponsored nofollow noopener noreferrer">$1</a>'
      )
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    return (
      <p
        key={i}
        className="mt-3 text-[var(--c-ink-2)] leading-relaxed"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });
}

export default function GuideDetailPage({ params }: Props) {
  const guide = getGuideBySlug(params.slug);
  if (!guide) notFound();
  const locale = resolveRequestLocale();
  const en = englishFields(guide);
  const overlay =
    locale === "en" ? null : overlayMatches(guide.slug, locale, en) ? getCatalogGuideOverlay(guide.slug, locale) : null;
  const title = overlay?.title || guide.title;
  const excerpt = overlay?.excerpt || guide.excerpt;
  const content = overlay?.content || guide.content;
  const related = guide.relatedProductIds.map((id) => getProductById(id)).filter(Boolean);
  const affiliate = guide.affiliateUrl;
  const pageUrl = canonicalFor(`/catalog/guides/${guide.slug}`, overlay ? (locale as never) : "en");
  const g = guide as { image?: string; publishedAt?: string; updatedAt?: string; date?: string };
  const guideLd = articleLd({
    url: pageUrl,
    headline: title,
    description: excerpt,
    image: absoluteUrl(g.image, PRODUCTS_URL),
    datePublished: g.publishedAt || g.date || g.updatedAt,
    dateModified: g.updatedAt || g.publishedAt || g.date,
    inLanguage: overlay ? locale : "en",
    authorName: "Ebenezer Products editorial team",
    authorUrl: `${PRODUCTS_URL}/guides`,
  });
  const crumbsLd = breadcrumbLd([
    { name: "Ebenezer Products", url: PRODUCTS_URL },
    { name: "Guides", url: `${PRODUCTS_URL}/guides` },
    { name: title, url: pageUrl },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(guideLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(crumbsLd) }} />
      <CatalogNav />
      <article className="c-page py-10 max-w-3xl">
        <p className="text-sm text-[var(--c-muted)]">
          <Link href="/guides" className="hover:text-[var(--c-brand)]">
            Guides
          </Link>{" "}
          / {title}
        </p>
        <h1 className="mt-3 text-3xl font-bold">{title}</h1>
        <p className="mt-3 text-[var(--c-muted)]">{excerpt}</p>
        {guide.image ? (
          <img
            src={guide.image}
            alt={guide.imageAlt || ""}
            className="mt-6 max-h-56 w-auto rounded-xl border border-[var(--c-line)] bg-white p-4"
          />
        ) : null}
        <div className="mt-6">{renderMarkdownLite(content)}</div>
        {affiliate ? (
          <p className="mt-8">
            <a
              href={affiliate}
              className="aff-btn aff-btn-primary"
              rel="sponsored nofollow noopener noreferrer"
              target="_blank"
            >
              Check prices on Amazon.in
            </a>
          </p>
        ) : null}
        <p className="mt-6 text-sm text-[var(--c-ink-2)]">
          Affiliate disclosure: as an Amazon Associate we earn from qualifying purchases. If you buy through a link on this page we may
          earn a small commission at no extra cost to you. Prices and stock are set by the store; check the price there before you buy.
        </p>

        {related.length > 0 ? (
          <section className="mt-12 border-t border-[var(--c-line)] pt-8">
            <h2 className="text-xl font-bold">Related products</h2>
            <ul className="mt-4 space-y-2">
              {related.map((p) =>
                p ? (
                  <li key={p.id}>
                    <Link href={`/p/${p.slug}`} className="font-semibold text-[var(--c-brand-dk)] hover:underline">
                      {p.name}
                    </Link>
                  </li>
                ) : null
              )}
            </ul>
          </section>
        ) : null}
      </article>
    </>
  );
}
