import { NextRequest, NextResponse } from "next/server";
import { serveCachedSitemap } from "@/lib/sitemap-disk-cache";
import { newsLocaleSitemap, sitemapForKind } from "@/lib/site-sitemaps";
import { isNewsIndexableLocale } from "@/lib/news-index-locales";
import { buildUrlsetXml, EMPTY_URLSET_XML, xmlSitemapHeaders } from "@/lib/sitemap-xml";
import { getPublishedLocales, isSeoLocale } from "@/lib/i18n/published-locales";
import { contentKeyFor, resolveLocalizedContent } from "@/lib/i18n/resolve-content";
import { journalTranslationIndex } from "@/lib/journal-writer-posts";
import { filterLocaleSitemapEntries, localeSitemapPolicyApplies } from "@/lib/seo/sitemap-policy";
import {
  originForKind,
  publishedLanguageAlternates,
  siteKindFromRequestHeaders,
} from "@/lib/site-url";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";
const RETRY = { ...xmlSitemapHeaders("no-store"), "Retry-After": "60" };

function localizeEntryUrl(url: string, locale: string, origin: string): string {
  if (locale === "en") return url;
  try {
    const u = new URL(url);
    if (!u.href.startsWith(origin)) return url;
    const pubPath = u.pathname || "/";
    const prefixed = `/${locale}${pubPath === "/" ? "" : pubPath}`;
    return `${origin}${prefixed}`;
  } catch {
    return url;
  }
}

/** Infer internal path from an English public URL on this origin (studio uses 1:1 paths). */
function internalPathFromEnglishUrl(url: string, origin: string): string {
  try {
    const u = new URL(url);
    if (!u.href.startsWith(origin)) return "/";
    const pub = u.pathname || "/";
    return pub === "" ? "/" : pub;
  } catch {
    return "/";
  }
}

// Only the journal home is locale-aware: /{locale}/privacy|terms canonicalise to the studio
// and /{locale}/sitemap is 404, so they must not be listed (sitemaps = canonical 200 URLs only).
const JOURNAL_STATIC_PATHS = new Set(["/"]);

/**
 * Journal articles: only list /{locale}/slug when a real translation exists (English shells are
 * noindex), and only advertise hreflang for locales that are actually translated.
 */
async function journalLocaleFilter(locales: readonly string[]) {
  const index = await journalTranslationIndex(locales.filter((l) => l !== "en"));
  const memo = new Map<string, boolean>();
  async function has(slug: string, loc: string): Promise<boolean> {
    if (loc === "en") return true;
    if (index.get(slug)?.has(loc)) return true;
    const key = `${slug}|${loc}`;
    if (!memo.has(key)) {
      memo.set(key, Boolean(await resolveLocalizedContent(contentKeyFor("journal", slug), loc)));
    }
    return memo.get(key)!;
  }
  return { index, has };
}

/**
 * Per-locale sitemap: /sitemaps/locale/{locale}
 * Listed in the host index for published non-English locales (studio and peers).
 * News/network are English-only — never emit locale-prefixed locs that would 301.
 * Invalid locale / English-only host → 404 (not empty 200). Build failure → 503.
 *
 * xhtml cluster: en + x-default → unprefixed English URLs; locale codes → prefixed.
 */
async function buildSitemap(
  request: NextRequest,
  { params }: { params: { locale: string } }
) {
  const locale = params.locale?.toLowerCase();
  if (!locale || !isSeoLocale(locale)) {
    return new NextResponse("Not found", { status: 404 });
  }

  // News host: per-locale story sitemap, driven by lib/news-index-locales.ts + quality gate.
  if (siteKindFromRequestHeaders(request.headers) === "news") {
    if (!isNewsIndexableLocale(locale)) return new NextResponse("Not found", { status: 404 });
    try {
      const entries = await newsLocaleSitemap(locale);
      if (!entries.length) return new NextResponse("Not found", { status: 404 });
      return new NextResponse(buildUrlsetXml(entries), {
        status: 200,
        headers: xmlSitemapHeaders("public, s-maxage=600, stale-while-revalidate=3600"),
      });
    } catch (error) {
      console.error("News locale sitemap failed", error);
      return new NextResponse(EMPTY_URLSET_XML, { status: 503, headers: RETRY });
    }
  }

  if (!getPublishedLocales().includes(locale as never)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const kind = siteKindFromRequestHeaders(request.headers);
    if (kind === "news" || kind === "network") {
      return new NextResponse("Not found", { status: 404 });
    }

    const origin = originForKind(kind);
    let base = await sitemapForKind(kind);
    // GSC fix: only locale-aware pages (self-canonical, translated) — see lib/seo/sitemap-policy.ts.
    if (base.length && localeSitemapPolicyApplies(kind)) {
      base = filterLocaleSitemapEntries(kind, base, locale);
      if (!base.length) return new NextResponse("Not found", { status: 404 });
    }
    const journal = kind === "journal" ? await journalLocaleFilter(getPublishedLocales()) : null;
    const journalLangs = new Map<string, string[]>();
    if (journal) {
      const kept: typeof base = [];
      for (const entry of base) {
        const p = internalPathFromEnglishUrl(entry.url, origin);
        if (JOURNAL_STATIC_PATHS.has(p)) {
          kept.push(entry);
          continue;
        }
        const slug = p.replace(/^\//, "");
        if (!(await journal.has(slug, locale))) continue;
        const langs: string[] = [];
        for (const loc of getPublishedLocales()) if (await journal.has(slug, loc)) langs.push(loc);
        journalLangs.set(entry.url, langs);
        const updated = journal.index.get(slug)?.get(locale);
        kept.push(updated ? { ...entry, lastModified: updated } : entry);
      }
      base = kept;
    }
    const entries = base.map((entry) => {
      const localizedUrl = localizeEntryUrl(entry.url, locale, origin);
      const internalPath = internalPathFromEnglishUrl(entry.url, origin);
      const languages = {
        ...publishedLanguageAlternates(internalPath, origin, kind),
      } as Record<string, string>;
      const only = journalLangs.get(entry.url);
      if (only) {
        for (const k of Object.keys(languages)) if (!only.includes(k)) delete languages[k];
      }
      // Ensure this sitemap's locale points at the localized <loc>.
      languages[locale] = localizedUrl;
      // Belt: en + x-default must never inherit the locale-prefixed <loc>.
      if (!languages.en || languages.en === localizedUrl) {
        languages.en = entry.url;
      }
      languages["x-default"] = languages.en;
      return {
        ...entry,
        url: localizedUrl,
        alternates: { languages },
      };
    });

    if (!entries.length) {
      return new NextResponse(EMPTY_URLSET_XML, {
        status: 503,
        headers: RETRY,
      });
    }

    return new NextResponse(buildUrlsetXml(entries), {
      status: 200,
      headers: xmlSitemapHeaders(CACHE),
    });
  } catch (error) {
    console.error("Locale sitemap failed", error);
    return new NextResponse(EMPTY_URLSET_XML, {
      status: 503,
      headers: RETRY,
    });
  }
}

/** Disk-cached, stale-while-revalidate wrapper (see lib/sitemap-disk-cache.ts). */
export async function GET(request: NextRequest, ctx: { params: { locale: string } }) {
  return serveCachedSitemap(request, 3 * 60 * 60 * 1000, () => buildSitemap(request, ctx));
}
