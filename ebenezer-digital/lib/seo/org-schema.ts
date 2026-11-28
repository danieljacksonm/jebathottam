/**
 * Shared JSON-LD builders (SEO/GEO layer, Oct 2026).
 * One Organization entity (@id on the studio) is referenced from every host so search
 * engines and AI answer engines resolve all Ebenezer properties to the same company.
 */
import { CANONICAL_URLS } from "@/lib/ecosystem-urls";
import { publicSocialUrls } from "@/lib/social-profiles";
import { SITE_EMAIL } from "@/lib/site-contact";
import type { SiteKind } from "@/lib/site-url";

export const STUDIO_ORIGIN = CANONICAL_URLS.studio.replace(/\/$/, "");
export const ORG_ID = `${STUDIO_ORIGIN}/#organization`;
export const ORG_PHONE = "+91-98944-96560";
export const ORG_ADDRESS = {
  "@type": "PostalAddress",
  addressLocality: "Madurai",
  addressRegion: "Tamil Nadu",
  addressCountry: "IN",
} as const;

/**
 * sameAs: the company's own official properties. OWNER TODO: add the Google Business
 * Profile URL and official social profiles (LinkedIn, X, YouTube, Facebook…) here once they exist.
 */
export const ORG_SAME_AS: string[] = Array.from(
  new Set(
    [
      CANONICAL_URLS.store,
      CANONICAL_URLS.info,
      CANONICAL_URLS.news,
      CANONICAL_URLS.journal,
      CANONICAL_URLS.network,
      CANONICAL_URLS.tools,
      CANONICAL_URLS.products,
      CANONICAL_URLS.ai,
      CANONICAL_URLS.saas,
      ...publicSocialUrls(),
      ...(process.env.NEXT_PUBLIC_ORG_SAME_AS || "").split(","),
    ]
      .map((u) => (u || "").trim().replace(/\/$/, ""))
      .filter((u) => /^https:\/\//.test(u) && u !== STUDIO_ORIGIN)
  )
);

export function organizationNode() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: "Ebenezer Digital Services",
    alternateName: "Ebenezer Digital",
    url: STUDIO_ORIGIN,
    logo: { "@type": "ImageObject", url: `${STUDIO_ORIGIN}/brand/eben-mark.svg` },
    image: `${STUDIO_ORIGIN}/og-image.jpg`,
    description:
      "Web development, e-commerce, automation, billing software, free online tools, news and guides from Madurai, Tamil Nadu, India.",
    email: SITE_EMAIL,
    telephone: ORG_PHONE,
    address: ORG_ADDRESS,
    areaServed: ["IN", "Worldwide"],
    sameAs: ORG_SAME_AS,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: SITE_EMAIL,
      telephone: ORG_PHONE,
      url: `${STUDIO_ORIGIN}/contact`,
      areaServed: ["IN", "Worldwide"],
      availableLanguage: ["English", "Tamil", "Hindi"],
    },
  };
}

/** Real on-site search URLs only (verified to read ?q=). */
export const SEARCH_TEMPLATES: Partial<Record<SiteKind, string>> = {
  info: "/search?q={search_term_string}",
  products: "/recommend?q={search_term_string}",
  network: "/tools?q={search_term_string}",
  discover: "/?q={search_term_string}",
};

export function websiteNode(kind: SiteKind, origin: string, name: string, description: string) {
  const tpl = SEARCH_TEMPLATES[kind];
  return {
    "@type": "WebSite",
    "@id": `${origin}/#website`,
    name,
    url: origin,
    description,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
    ...(tpl
      ? {
          potentialAction: {
            "@type": "SearchAction",
            target: { "@type": "EntryPoint", urlTemplate: `${origin}${tpl}` },
            "query-input": "required name=search_term_string",
          },
        }
      : {}),
  };
}

export function breadcrumbLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

export function absoluteUrl(src: string | undefined | null, origin: string): string | undefined {
  if (!src) return undefined;
  if (/^https?:\/\//.test(src)) return src;
  return `${origin.replace(/\/$/, "")}${src.startsWith("/") ? "" : "/"}${src}`;
}

export function articleLd(a: {
  type?: "Article" | "NewsArticle" | "BlogPosting";
  url: string;
  headline: string;
  description?: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  section?: string;
  inLanguage?: string;
  authorName?: string;
  authorUrl?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": a.type || "Article",
    headline: a.headline.slice(0, 110),
    ...(a.description ? { description: a.description } : {}),
    ...(a.image ? { image: [a.image] } : {}),
    ...(a.datePublished ? { datePublished: a.datePublished } : {}),
    dateModified: a.dateModified || a.datePublished,
    ...(a.section ? { articleSection: a.section } : {}),
    inLanguage: a.inLanguage || "en",
    author: {
      "@type": "Organization",
      name: a.authorName || "Ebenezer Digital editorial team",
      url: a.authorUrl || `${STUDIO_ORIGIN}/why`,
    },
    publisher: { "@id": ORG_ID, "@type": "Organization", name: "Ebenezer Digital Services", logo: { "@type": "ImageObject", url: `${STUDIO_ORIGIN}/brand/eben-mark.svg` } },
    mainEntityOfPage: { "@type": "WebPage", "@id": a.url },
    url: a.url,
  };
}

/** Safe inline JSON for <script type="application/ld+json"> (no </script> breakout). */
export function ldJson(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
