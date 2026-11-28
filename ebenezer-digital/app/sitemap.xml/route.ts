import { NextRequest, NextResponse } from "next/server";
import { serveCachedSitemap } from "@/lib/sitemap-disk-cache";
import { newsLocaleSitemap, sitemapForKind } from "@/lib/site-sitemaps";
import { NEWS_INDEXABLE_LOCALES } from "@/lib/news-index-locales";
import { SITEMAP_CHUNK_SIZE, buildSitemapIndexXml } from "@/lib/sitemap-xml";
import {
  originForKind,
  siteKindFromRequestHeaders,
  type SiteKind,
} from "@/lib/site-url";
import { factorySitemapLocsForKind } from "@/lib/content-factory/sitemap";
import { getPublishedLocales } from "@/lib/i18n/published-locales";
import {
  filterLocaleSitemapEntries,
  filterSitemapEntries,
  localeSitemapPolicyApplies,
} from "@/lib/seo/sitemap-policy";

export const dynamic = "force-dynamic";

const CACHE_HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=86400",
};

const INDEX_TTL_MS = 10 * 60 * 1000;
/** Cold miss: wait for a real entry list so Google never sees an empty child. */
const COLD_WAIT_MS = 12_000;

type IndexCache = { at: number; xml: string; chunks: number };

const indexCache = new Map<SiteKind, IndexCache>();
const refreshing = new Set<SiteKind>();

function locsFor(
  kind: SiteKind,
  chunks: number,
  localeList?: readonly string[],
  newsLocales?: readonly string[]
): string[] {
  const origin = originForKind(kind);
  const count = Math.max(1, chunks);
  const locs = Array.from({ length: count }, (_, i) => `${origin}/sitemaps/${i}`);
  locs.push(...factorySitemapLocsForKind(kind));
  // Free tools moved to ebenezerdigital.net (listed in the network sitemap); the old
  // tools-host /free-tools-sitemap.xml 301s to https://ebenezerdigital.net/sitemap.xml.
  // Published locale clones (ta/hi) for localizable hosts. News/network stay English-only.
  if (kind !== "news" && kind !== "network") {
    for (const locale of localeList ?? getPublishedLocales()) {
      if (locale === "en") continue;
      locs.push(`${origin}/sitemaps/locale/${locale}`);
    }
  }
  if (kind === "news") {
    for (const locale of newsLocales ?? []) locs.push(`${origin}/sitemaps/locale/${locale}`);
    locs.push(`${origin}/api/news/sitemap`);
  }
  return locs;
}

function xmlResponse(body: string, status = 200) {
  return new NextResponse(body, { status, headers: CACHE_HEADERS });
}

async function refreshIndex(kind: SiteKind): Promise<IndexCache | null> {
  if (refreshing.has(kind)) {
    // Wait briefly for the in-flight refresh to populate cache.
    const started = Date.now();
    while (refreshing.has(kind) && Date.now() - started < COLD_WAIT_MS) {
      await new Promise((r) => setTimeout(r, 50));
      const hit = indexCache.get(kind);
      if (hit) return hit;
    }
    return indexCache.get(kind) || null;
  }
  refreshing.add(kind);
  try {
    const raw = await sitemapForKind(kind);
    const entries = filterSitemapEntries(kind, raw);
    const chunks = Math.max(1, Math.ceil(Math.max(entries.length, 1) / SITEMAP_CHUNK_SIZE));
    // Only advertise locale sitemaps that have at least one locale-aware URL (no empty/404 children).
    const localeList = getPublishedLocales().filter(
      (l) => l !== "en" && (!localeSitemapPolicyApplies(kind) || filterLocaleSitemapEntries(kind, raw, l).length > 0)
    );
    // News: only open locales that currently have ≥1 quality-passing story (no empty children).
    const newsLocales: string[] = [];
    if (kind === "news") {
      for (const l of NEWS_INDEXABLE_LOCALES) {
        if ((await newsLocaleSitemap(l)).length) newsLocales.push(l);
      }
    }
    const next: IndexCache = {
      at: Date.now(),
      chunks,
      xml: buildSitemapIndexXml(locsFor(kind, chunks, localeList, newsLocales)),
    };
    indexCache.set(kind, next);
    return next;
  } catch (error) {
    console.error("Sitemap index refresh failed", error);
    return indexCache.get(kind) || null;
  } finally {
    refreshing.delete(kind);
  }
}

/**
 * Host sitemap index.
 * Cold responses wait for a real page list so Search Console does not parse an empty child.
 * Published locale clone sitemaps (/sitemaps/locale/{locale}) are listed for non-news/network hosts.
 * Factory locs are opt-in (EBEN_FACTORY_SITEMAPS=1).
 */
async function buildSitemap(request: NextRequest) {
  const kind = siteKindFromRequestHeaders(request.headers);
  const hit = indexCache.get(kind);
  if (hit && Date.now() - hit.at < INDEX_TTL_MS) {
    return xmlResponse(hit.xml);
  }

  if (hit) {
    void refreshIndex(kind);
    return xmlResponse(hit.xml);
  }

  const fresh = await Promise.race([
    refreshIndex(kind),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), COLD_WAIT_MS)),
  ]);

  if (fresh?.xml) return xmlResponse(fresh.xml);

  // Last resort: still advertise chunk 0 only after we know refresh failed —
  // child route will 503 (not empty 200) if the list is unavailable.
  return xmlResponse(buildSitemapIndexXml(locsFor(kind, 1)));
}

/** Disk-cached, stale-while-revalidate wrapper (see lib/sitemap-disk-cache.ts). */
export async function GET(request: NextRequest) {
  return serveCachedSitemap(request, 60 * 60 * 1000, () => buildSitemap(request));
}
