/**
 * Sitemap hygiene (GSC fix, Oct 2026). Sitemaps must list only canonical, indexable 200 URLs.
 *
 *  - Thin utility pages (privacy/terms/HTML sitemap/affiliate disclosure) stay reachable and
 *    linked in footers, but are not submitted on the sub-hosts (ai., tools., products., discover.).
 *    The studio keeps English /privacy + /terms.
 *  - Paths that 301 cross-host (e.g. /blog → journal) are never listed.
 *  - /{ta|hi}/… variants are listed ONLY for locale-aware pages (they self-canonicalise and
 *    render translated content). Every other /{locale}/… page canonicalises to English, so
 *    listing it creates "Alternate page with proper canonical" / duplicate noise.
 *
 * Journal and news are owned by their own logic and are never filtered here.
 * Kinds not yet audited (info) pass through unchanged. Store has no locale-aware pages yet
 * (its /ta and /hi bodies are English), so it gets no locale sitemaps.
 * Network (.net): category pages are listed on their pretty canonical /tools/{cat}, never /tools/c/{cat}.
 */
import type { MetadataRoute } from "next";
import type { SiteKind } from "@/lib/site-url";
import { getGuideBySlug } from "@/lib/catalog/query";
import { overlayMatches } from "@/lib/catalog/guide-locales";
import { siteBlogSitemapEntries } from "@/lib/site-blog";

type Entry = MetadataRoute.Sitemap[number];

const AUDITED: ReadonlySet<SiteKind> = new Set<SiteKind>(["studio", "ai", "tools", "products", "discover", "saas", "network", "store", "info"]);

const UTILITY = new Set(["/privacy", "/terms", "/sitemap", "/affiliate-disclosure"]);
const STUDIO_KEEP_EN = new Set(["/privacy", "/terms"]);

/** Public paths never listed: cross-host 301s (/blog → journal) and noindex query tools (/compare). */
const REDIRECTING: Partial<Record<SiteKind, ReadonlySet<string>>> = {
  products: new Set(["/compare"]),
};

/**
 * Public-path patterns whose /{locale}/… variant is locale-aware (self-canonical, translated).
 * Host homes and the SaaS capability pages render real translations and canonicalise to themselves.
 */
const LOCALE_AWARE: Partial<Record<SiteKind, readonly RegExp[]>> = {
  studio: [/^\/$/, /^\/services(\/[^/]+)?$/, /^\/work$/, /^\/contact$/, /^\/process$/, /^\/why$/],
  ai: [/^\/$/],
  tools: [/^\/$/],
  discover: [/^\/$/],
  saas: [/^\/$/],
  store: [/^\/$/],
};

/**
 * Host homes whose shell is only translated into these locales.
 * Other published locales fall back to English, so they must not be submitted.
 */
const HOST_SHELL_LOCALES: Partial<Record<SiteKind, readonly string[]>> = {
  ai: ["ta", "hi", "kn", "ml", "te", "ar"],
  tools: ["ta", "hi", "kn", "ml", "te", "ar"],
  discover: ["ta", "hi", "kn", "ml", "te", "ar"],
  saas: ["ta", "hi", "ml"],
  store: ["ta", "hi", "te", "ml", "kn", "ar", "fr", "de", "es"],
};

export function publicPathOf(url: string): string {
  try {
    const p = new URL(url).pathname || "/";
    return p.length > 1 ? p.replace(/\/+$/, "") : "/";
  } catch {
    return "/";
  }
}

/** English (unprefixed) sitemap entries. */
export function sitemapEntryAllowed(kind: SiteKind, url: string): boolean {
  if (!AUDITED.has(kind)) return true;
  const p = publicPathOf(url);
  if (REDIRECTING[kind]?.has(p)) return false;
  if (UTILITY.has(p)) return kind === "studio" && STUDIO_KEEP_EN.has(p);
  return true;
}

/** .net: internal /tools/c/{cat} → canonical pretty /tools/{cat} (the page canonicalises there). */
function normalizeNetworkEntry(e: Entry): Entry {
  const m = /^\/tools\/c\/([^/]+)$/.exec(publicPathOf(e.url));
  if (!m) return e;
  let url = e.url;
  try {
    url = `${new URL(e.url).origin}/tools/${m[1]}`;
  } catch {
    return e;
  }
  return { ...e, url, alternates: { languages: { en: url, "x-default": url } } };
}

export function filterSitemapEntries(kind: SiteKind, entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  // Per-host blog (<host>/blog + /blog/<slug>, lib/site-blog.ts) — owned here so every sitemap surface lists it.
  const blog = siteBlogSitemapEntries(kind) as MetadataRoute.Sitemap;
  const withBlog = blog.length ? [...entries.filter((e) => !/^(\/[a-z]{2})?\/blog(\/|$)/.test(publicPathOf(e.url))), ...blog] : entries;
  if (!AUDITED.has(kind)) return withBlog;
  const list = kind === "network" ? withBlog.map(normalizeNetworkEntry) : withBlog;
  return list.filter((e) => sitemapEntryAllowed(kind, e.url));
}

function catalogGuideTranslated(slug: string, locale: string): boolean {
  try {
    const g = getGuideBySlug(slug);
    if (!g) return false;
    return overlayMatches(slug, locale, {
      title: g.title,
      excerpt: g.excerpt,
      seoTitle: g.seoTitle || g.title,
      seoDescription: g.seoDescription || g.excerpt,
      content: g.content,
    });
  } catch {
    return false;
  }
}

/** Should the /{locale}/… variant of this English entry be listed in /sitemaps/locale/{locale}? */
export function localeSitemapAllowed(kind: SiteKind, englishUrl: string, locale: string): boolean {
  if (!AUDITED.has(kind)) return true;
  if (locale === "en") return sitemapEntryAllowed(kind, englishUrl);
  const p = publicPathOf(englishUrl);
  if (REDIRECTING[kind]?.has(p) || UTILITY.has(p)) return false;
  if (kind === "products") {
    if (p === "/" && (locale === "ta" || locale === "hi")) return true;
    const m = /^\/guides\/([^/]+)$/.exec(p);
    return m ? catalogGuideTranslated(m[1], locale) : false;
  }
  const shell = HOST_SHELL_LOCALES[kind];
  if (shell && p === "/" && !shell.includes(locale)) return false;
  return (LOCALE_AWARE[kind] || []).some((re) => re.test(p));
}

export function filterLocaleSitemapEntries(
  kind: SiteKind,
  entries: MetadataRoute.Sitemap,
  locale: string
): MetadataRoute.Sitemap {
  if (!AUDITED.has(kind)) return entries;
  return entries.filter((e: Entry) => localeSitemapAllowed(kind, e.url, locale));
}

/** Kinds whose locale sitemaps are fully policy-driven (may legitimately be empty → not listed). */
export function localeSitemapPolicyApplies(kind: SiteKind): boolean {
  return AUDITED.has(kind);
}
