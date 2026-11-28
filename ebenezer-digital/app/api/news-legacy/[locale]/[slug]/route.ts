import { NextResponse, type NextRequest } from "next/server";
import { getPublicNewsBySlug } from "@/lib/news-service";
import { newsPublicPath } from "@/lib/news-url";
import { NEWS_URL } from "@/lib/site-url";
import { getPublishedLocales } from "@/lib/i18n/published-locales";

/**
 * Internal resolver for old / flat News URLs (middleware rewrites here; never linked).
 *  - story still exists (current slug, legacySlugs, www-* source match) → one 301 to
 *    https://news.ebenezerdigital.info/{category}/{slug}
 *  - story gone (e.g. August items purged before permanent storage) → 410 Gone
 * Runs on Node so it can use the DB + archive (middleware is Edge).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SLUG_RE = /^[a-z0-9][a-z0-9._~-]{0,300}$/i;

function gone(): NextResponse {
  const home = NEWS_URL.replace(/\/$/, "") + "/";
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, follow"><title>Story removed | Ebenezer News</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1rem;line-height:1.5"><h1>This story is no longer available</h1><p>It was removed from the Ebenezer News archive.</p><p><a href="${home}">Read the latest news &rarr;</a></p></body></html>`;
  return new NextResponse(body, {
    status: 410,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex, follow",
      "cache-control": "public, max-age=3600",
    },
  });
}

async function handle(
  _req: NextRequest,
  { params }: { params: { locale: string; slug: string } }
): Promise<NextResponse> {
  let slug = params.slug || "";
  try {
    slug = decodeURIComponent(slug);
  } catch {
    return gone();
  }
  if (!SLUG_RE.test(slug)) return gone();

  let article: Awaited<ReturnType<typeof getPublicNewsBySlug>>;
  try {
    article = await getPublicNewsBySlug(slug);
  } catch (error) {
    console.error("news-legacy lookup failed", slug, error);
    // Transient failure — never tell Google a live story is gone.
    return new NextResponse("Temporarily unavailable", {
      status: 503,
      headers: { "retry-after": "300", "cache-control": "no-store" },
    });
  }
  if (!article) return gone();

  const locale = (params.locale || "en").toLowerCase();
  const prefix =
    locale !== "en" && (getPublishedLocales() as readonly string[]).includes(locale) ? `/${locale}` : "";
  const dest = `${NEWS_URL.replace(/\/$/, "")}${prefix}${newsPublicPath(article.region, article.slug)}`;
  return NextResponse.redirect(dest, 301);
}

export const GET = handle;
export const HEAD = handle;
