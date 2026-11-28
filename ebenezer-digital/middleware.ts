import { netFreeRoute, toolsHostMovedPath } from "@/lib/free-tools-routing";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CANONICAL_URLS, resolveEcosystemUrl } from "@/lib/ecosystem-urls";
import { isLegacySourceDomainSlug, isNewsCategorySegment, stripTrackingParams } from "@/lib/news-url";
import { getPublishedLocales } from "@/lib/i18n/published-locales";
import { isNewsIndexableLocale } from "@/lib/news-index-locales";
import { CHROME_LOCALES } from "@/lib/i18n/site-chrome";
import { SEO_LOCALES, siteKindFromHost } from "@/lib/site-url";

function clean(url: string) {
  return url.replace(/\/$/, "");
}

const AI_URL = clean(resolveEcosystemUrl(process.env.NEXT_PUBLIC_AI_URL, CANONICAL_URLS.ai));
const SAAS_URL = clean(resolveEcosystemUrl(process.env.NEXT_PUBLIC_SAAS_URL, CANONICAL_URLS.saas));
const DISCOVER_URL = clean(
  resolveEcosystemUrl(process.env.NEXT_PUBLIC_DISCOVER_URL, CANONICAL_URLS.discover)
);
const NEWS_URL = clean(resolveEcosystemUrl(process.env.NEXT_PUBLIC_NEWS_URL, CANONICAL_URLS.news));
const JOURNAL_URL = clean(
  resolveEcosystemUrl(process.env.NEXT_PUBLIC_JOURNAL_URL, CANONICAL_URLS.journal)
);
const INFO_URL = clean(resolveEcosystemUrl(process.env.NEXT_PUBLIC_INFO_URL, CANONICAL_URLS.info));
const STORE_URL = clean(resolveEcosystemUrl(process.env.NEXT_PUBLIC_STORE_URL, CANONICAL_URLS.store));

const LOCALES = new Set<string>(SEO_LOCALES);

function publishedLocaleSet(): Set<string> {
  return new Set<string>(getPublishedLocales());
}

function chromeLocaleSet(): Set<string> {
  return new Set<string>(CHROME_LOCALES);
}

function isStudioHost(host: string): boolean {
  const h = hostName(host);
  return h === "ebenezerdigital.com" || h === "www.ebenezerdigital.com";
}

function hostName(host: string): string {
  return host.toLowerCase().split(":")[0];
}

const LOCALE_COOKIE = {
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax" as const,
};

function withSiteKind(request: NextRequest, response: NextResponse): NextResponse {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const kind = siteKindFromHost(host);
  response.headers.set("x-eben-site-kind", kind);
  return response;
}

/** Stamp response + request locale. Unprefixed English paths always force `en` (URL wins over cookie). */
function applyLocale(
  request: NextRequest,
  response: NextResponse,
  locale: string,
  requestHeaders?: Headers
): NextResponse {
  if (requestHeaders) {
    requestHeaders.set("x-eben-locale", locale);
  }
  response.headers.set("x-eben-locale", locale);
  response.headers.set("content-language", locale);
  response.cookies.set("eben-locale", locale, LOCALE_COOKIE);
  return withSiteKind(request, response);
}

function nextWithSiteKind(request: NextRequest, locale = "en"): NextResponse {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const kind = siteKindFromHost(host);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-eben-site-kind", kind);
  requestHeaders.set("x-eben-locale", locale);
  requestHeaders.set("x-eben-public-path", request.nextUrl.pathname || "/");
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  return applyLocale(request, res, locale, requestHeaders);
}

function rewriteWithLocale(request: NextRequest, url: URL, locale = "en"): NextResponse {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const kind = siteKindFromHost(host);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-eben-site-kind", kind);
  requestHeaders.set("x-eben-locale", locale);
  requestHeaders.set("x-eben-public-path", request.nextUrl.pathname || "/");
  const res = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  return applyLocale(request, res, locale, requestHeaders);
}

function isLoginPath(pathname: string): boolean {
  const path = pathname.replace(/\/$/, "") || "/";
  return path === "/admin/login";
}

function isSaasLoginPath(pathname: string): boolean {
  const path = pathname.replace(/\/$/, "") || "/";
  return path === "/saas/login";
}

/** Soft Edge gate — APIs still verify JWT with `verifyToken`. Rejects garbage/expired cookies. */
function isTokenPresent(token: string | undefined): boolean {
  if (!token || token.length < 20) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  try {
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number; role?: string };
    if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) return false;
    if (payload.role !== "admin") return false;
    return true;
  } catch {
    return false;
  }
}

function isApexInfoHost(host: string): boolean {
  const h = hostName(host);
  return h === "ebenezerdigital.info" || h === "www.ebenezerdigital.info";
}

function isJournalHost(host: string): boolean {
  const h = hostName(host);
  return h === "journal.ebenezerdigital.info" || h === "www.journal.ebenezerdigital.info";
}

function isNewsHost(host: string): boolean {
  const h = hostName(host);
  return h === "news.ebenezerdigital.info" || h === "www.news.ebenezerdigital.info";
}

function isAiHost(host: string): boolean {
  const h = hostName(host);
  return h === "ai.ebenezerdigital.com" || h === "www.ai.ebenezerdigital.com";
}

function isSaasHost(host: string): boolean {
  const h = hostName(host);
  return h === "saas.ebenezerdigital.com" || h === "www.saas.ebenezerdigital.com";
}

function isDiscoverHost(host: string): boolean {
  const h = hostName(host);
  return h === "discover.ebenezerdigital.com" || h === "www.discover.ebenezerdigital.com";
}

function isStoreHost(host: string): boolean {
  const h = hostName(host);
  return (
    h === "ebenezer.store" ||
    h === "www.ebenezer.store" ||
    h === "ebenezerdigital.store" ||
    h === "www.ebenezerdigital.store"
  );
}

function isToolsHost(host: string): boolean {
  const h = hostName(host);
  return h === "tools.ebenezerdigital.com" || h === "deals.ebenezerdigital.com";
}

/** Old long catalog guide slugs → short published slugs (products host only). */
const PRODUCTS_GUIDE_SLUG_REDIRECTS: Record<string, string> = {
  "kindle-ebooks-amazon-in": "kindle-ebooks",
  "pc-software-downloads-amazon-in": "pc-software-download",
  "antivirus-software-download-amazon-in": "antivirus-software-download",
  "photo-video-editing-software-amazon-in": "photo-video-editing-software",
};

function productsGuideSlugRedirect(request: NextRequest, host: string, pathname: string): NextResponse | null {
  if (!isProductsCatalogHost(host)) return null;
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const m = path.match(/^\/guides\/([^/]+)$/);
  if (!m) return null;
  const destSlug = PRODUCTS_GUIDE_SLUG_REDIRECTS[m[1]];
  if (!destSlug || destSlug === m[1]) return null;
  const url = request.nextUrl.clone();
  url.pathname = `/guides/${destSlug}`;
  return NextResponse.redirect(url, 301);
}

function isProductsCatalogHost(host: string): boolean {
  const h = hostName(host);
  return h === "products.ebenezerdigital.com" || h === "www.products.ebenezerdigital.com";
}

function isNetworkHost(host: string): boolean {
  const h = hostName(host);
  return h === "ebenezerdigital.net" || h === "www.ebenezerdigital.net";
}

const SHARED_ROOT_RESERVED = new Set([
  "privacy",
  "terms",
  "sitemap",
  "sitemap.html",
  "api",
  "admin",
  "_next",
  "llms.txt",
  "robots.txt",
  "favicon.ico",
  "icon",
  "apple-icon",
  "manifest.webmanifest",
  "login",
  "register",
  "app",
]);

/**
 * Map public pretty paths on dedicated hosts → internal App Router paths.
 * Returns null when the path should pass through unchanged (or is handled elsewhere).
 */
function mapPrettyPathForHost(host: string, pathname: string): string | null {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;

  if (isToolsHost(host)) {
    if (path === "/" || path === "") return "/tools";
    if (path === "/compare" || path.startsWith("/compare/")) return `/tools${path}`;
    if (path.startsWith("/category/")) return `/tools${path}`;
    if (path === "/guides" || path.startsWith("/guides/")) return `/tools${path}`;
    if (path === "/blog" || path.startsWith("/blog/")) return `/tools${path}`;
    if (path === "/learn" || path.startsWith("/learn/")) return `/tools/blog${path.replace(/^\/learn/, "")}`;
    const slug = path.match(/^\/([^/]+)$/);
    if (slug && !SHARED_ROOT_RESERVED.has(slug[1]) && slug[1] !== "tools") {
      return `/tools/${slug[1]}`;
    }
    return null;
  }

  if (isJournalHost(host)) {
    if (path === "/" || path === "") return "/blog";
    if (path === "/news" || path.startsWith("/news/")) return null; // redirected to news host
    if (path.startsWith("/blog")) return null;
    const slug = path.match(/^\/([^/]+)$/);
    if (slug && !SHARED_ROOT_RESERVED.has(slug[1])) {
      return `/blog/${slug[1]}`;
    }
    return null;
  }

  if (isNewsHost(host)) {
    if (path === "/" || path === "") return "/blog/news";
    if (path === "/newsroom" || path.startsWith("/newsroom/")) return `/blog${path}`;
    if (path === "/affiliate-disclosure") return "/site-legal/affiliate-disclosure";
    if (path.startsWith("/blog")) return null;
    // /{category}/{slug} → /blog/news/{slug}
    const catSlug = path.match(/^\/([^/]+)\/([^/]+)$/);
    if (catSlug && isNewsCategorySegment(catSlug[1])) {
      return `/blog/news/${catSlug[2]}`;
    }
    const slug = path.match(/^\/([^/]+)$/);
    if (
      slug &&
      !SHARED_ROOT_RESERVED.has(slug[1]) &&
      slug[1] !== "newsroom" &&
      slug[1] !== "affiliate-disclosure" &&
      !isNewsCategorySegment(slug[1])
    ) {
      return `/blog/news/${slug[1]}`;
    }
    return null;
  }

  if (isProductsCatalogHost(host)) {
    if (path === "/" || path === "") return "/catalog";
    if (
      path === "/compare" ||
      path.startsWith("/compare/") ||
      path === "/recommend" ||
      path.startsWith("/recommend/") ||
      path === "/guides" ||
      path.startsWith("/guides/") ||
      path === "/p" ||
      path.startsWith("/p/") ||
      path === "/laptops" ||
      path.startsWith("/laptops/") ||
      path === "/best" ||
      path.startsWith("/best/") ||
      path === "/go" ||
      path.startsWith("/go/") ||
      path === "/prices" ||
      path.startsWith("/prices/")
      || path === "/q" ||
      path.startsWith("/q/")
    ) {
      return `/catalog${path}`;
    }
    const slug = path.match(/^\/([^/]+)$/);
    if (slug && !SHARED_ROOT_RESERVED.has(slug[1]) && slug[1] !== "catalog") {
      return `/catalog/${slug[1]}`;
    }
    return null;
  }

  if (isApexInfoHost(host)) {
    if (path === "/guides" || path.startsWith("/guides/")) return `/info${path}`;
    return null;
  }

  if (isNetworkHost(host)) {
    return mapNetworkPrettyPath(path);
  }

  return null;
}

/** Map ebenezerdigital.net public paths → internal /network/* routes. */
function mapNetworkPrettyPath(pathname: string): string | null {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (path === "/network" || path.startsWith("/network/")) return path;
  if (path === "/" || path === "") return "/network";

  const map: Record<string, string> = {
    "/tools": "/network/tools",
    "/developers": "/network/developers",
    "/resources": "/network/resources",
    "/guides": "/network/guides",
    "/finder": "/network/finder",
    "/about": "/network/about",
    "/contact": "/network/contact",
    "/privacy": "/network/privacy",
    "/terms": "/network/terms",
    "/affiliate-disclosure": "/network/affiliate-disclosure",
  };
  if (map[path]) return map[path];

  if (path.startsWith("/tools/")) {
    const rest = path.slice("/tools/".length).replace(/\/$/, "");
    const categoryAliases: Record<string, string> = {
      developer: "developer",
      seo: "seo",
      image: "image",
      images: "image",
      pdf: "pdf",
      text: "text",
      calculator: "calculators",
      calculators: "calculators",
      business: "business",
      ai: "ai",
      converter: "calculators",
    };
    if (rest && !rest.includes("/") && categoryAliases[rest]) {
      return `/network/tools/c/${categoryAliases[rest]}`;
    }
    return `/network${path}`;
  }

  if (path.startsWith("/guides/")) return `/network${path}`;
  return null;
}

/**
 * GSC (.net): `/network/*` is the internal route space behind ebenezerdigital.net's pretty URLs.
 * On every other Ebenezer host it rendered a 200 duplicate (canonical → .net) — 301 it to the
 * pretty .net URL. On .net, `/tools/c/{cat}` duplicated `/tools/{cat}` (was listed in the
 * sitemap and reported as 5xx) — 301 it. `/network/*` on .net itself is left alone: the
 * network UI links there internally and those pages already canonicalise to the pretty URL.
 */
function networkDuplicateRedirect(request: NextRequest, host: string, pathname: string): NextResponse | null {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (isNetworkHost(host)) {
    const m = /^\/tools\/c\/([a-z0-9-]+)$/.exec(path);
    return m ? absoluteRedirect(request, "https://ebenezerdigital.net", `/tools/${m[1]}`) : null;
  }
  if (path !== "/network" && !path.startsWith("/network/")) return null;
  const h = hostName(host);
  if (!/(^|\.)ebenezerdigital\.(com|info|store)$/.test(h)) return null;
  const cat = /^\/network\/tools\/c\/([a-z0-9-]+)$/.exec(path);
  const pub = cat ? `/tools/${cat[1]}` : networkPublicPathFromInternal(path);
  return absoluteRedirect(request, "https://ebenezerdigital.net", pub);
}

/**
 * Store pretty public path → internal /products/* route, for /{locale}/… requests.
 * Without this /ta/agency-website-template, /ta/category/x and /ta/roadmap 404'd (GSC).
 */
function storeInternalPathForLocale(rest: string): string {
  const path = rest.length > 1 && rest.endsWith("/") ? rest.slice(0, -1) : rest;
  if (path === "/products" || path.startsWith("/products/")) return path;
  const cat = path.match(/^\/category\/([^/]+)$/);
  if (cat) return `/products/category/${cat[1]}`;
  if (path === "/roadmap" || path === "/checkout" || path === "/account" || path === "/success") {
    return `/products${path}`;
  }
  const slug = path.match(/^\/([^/]+)$/);
  if (slug && !STORE_LOCALE_PASSTHROUGH.has(slug[1])) return `/products/${slug[1]}`;
  return path;
}
const STORE_LOCALE_PASSTHROUGH = new Set(["privacy", "terms", "sitemap", "api", "admin", "_next", "blog", "learn", "news"]);

function networkPublicPathFromInternal(internal: string): string {
  if (internal === "/network") return "/";
  if (internal.startsWith("/network/")) return internal.slice("/network".length) || "/";
  return internal;
}

function legalSitemapRewrite(request: NextRequest, pathname: string): NextResponse | null {
  const host = request.headers.get("host") || "";
  // .net serves custom legal pages under /network/* — do not rewrite to generic site-legal
  if (isNetworkHost(host)) {
    if (
      pathname === "/privacy" ||
      pathname === "/privacy/" ||
      pathname === "/terms" ||
      pathname === "/terms/" ||
      pathname === "/affiliate-disclosure" ||
      pathname === "/affiliate-disclosure/"
    ) {
      return null;
    }
  }

  const url = request.nextUrl.clone();
  if (pathname === "/privacy" || pathname === "/privacy/") {
    url.pathname = "/site-legal/privacy";
    return NextResponse.rewrite(url);
  }
  if (pathname === "/terms" || pathname === "/terms/") {
    url.pathname = "/site-legal/terms";
    return NextResponse.rewrite(url);
  }
  if (pathname === "/affiliate-disclosure" || pathname === "/affiliate-disclosure/") {
    url.pathname = "/site-legal/affiliate-disclosure";
    return NextResponse.rewrite(url);
  }
  if (pathname === "/sitemap" || pathname === "/sitemap/") {
    url.pathname = "/site-sitemap";
    return NextResponse.rewrite(url);
  }
  if (pathname === "/sitemap.html" || pathname === "/sitemap.html/") {
    url.pathname = "/site-sitemap";
    return NextResponse.rewrite(url);
  }
  return null;
}

/** Permanent ownership / pretty-URL migrations use 301 (not temporary 302/307/308). */
function absoluteRedirect(request: NextRequest, targetBase: string, pathname: string): NextResponse {
  const dest = new URL(pathname || "/", targetBase);
  const cleaned = stripTrackingParams(request.nextUrl.searchParams);
  dest.search = cleaned.toString() ? `?${cleaned.toString()}` : "";
  return NextResponse.redirect(dest, 301);
}

/** Internal Node resolver: 301 to the live story's /{category}/{slug} on the News host, or 410 Gone. */
const NEWS_RESOLVE_PREFIX = "/api/news-legacy";

function newsResolveRewrite(request: NextRequest, slug: string, locale = "en"): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = `${NEWS_RESOLVE_PREFIX}/${locale}/${slug}`;
  url.search = "";
  return NextResponse.rewrite(url);
}

/**
 * News lives ONLY on news.ebenezerdigital.info. On every other host, /blog/news, /news and
 * anything under them (incl. locale-prefixed variants via localeRewrite) never renders:
 * listings → 301 News home; single slugs → resolver (301 to canonical story or 410 Gone).
 */
function offNewsHostNewsGate(
  request: NextRequest,
  host: string,
  pathname: string,
  locale = "en"
): NextResponse | null {
  if (isNewsHost(host)) return null;
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  let rest: string | null = null;
  if (path === "/blog/news" || path === "/news") rest = "";
  else if (path.startsWith("/blog/news/")) rest = path.slice("/blog/news/".length);
  else if (path.startsWith("/news/")) rest = path.slice("/news/".length);
  if (rest === null) return null;

  const prefix = locale !== "en" && publishedLocaleSet().has(locale) ? `/${locale}` : "";
  const segs = rest.split("/").filter(Boolean);
  if (segs.length === 0) return absoluteRedirect(request, NEWS_URL, prefix || "/");
  if (segs.length === 2 && isNewsCategorySegment(segs[0])) {
    return absoluteRedirect(request, NEWS_URL, `${prefix}/${segs[0]}/${segs[1]}`);
  }
  return newsResolveRewrite(request, segs[segs.length - 1], locale);
}

/** Only bounce clearly misplaced news/journal paths — do not reshuffle other hosts. */
function foreignSectionRedirect(
  request: NextRequest,
  host: string,
  pathname: string,
  locale = "en"
): NextResponse | null {
  // News APIs belong on the News host only (feeds/sitemap ownership).
  if (!isNewsHost(host) && pathname.startsWith("/api/news")) {
    return absoluteRedirect(request, NEWS_URL, pathname);
  }

  // Store / tools / saas / .com / .info / journal etc. must not serve the news desk.
  const newsGate = offNewsHostNewsGate(request, host, pathname, locale);
  if (newsGate) return newsGate;

  if (!isNewsHost(host)) {
    if (pathname.startsWith("/blog/newsroom")) {
      return absoluteRedirect(request, NEWS_URL, pathname.replace(/^\/blog/, "") || "/newsroom");
    }
  }

  // Same for journal — only when this host is not journal/news/.com (studio has its own redirects)
  const h = hostName(host);
  const studio =
    h === "ebenezerdigital.com" || h === "www.ebenezerdigital.com";
  if (!isJournalHost(host) && !isNewsHost(host) && !studio) {
    if (pathname === "/blog" || pathname === "/blog/") {
      return absoluteRedirect(request, JOURNAL_URL, "/");
    }
    if (pathname.startsWith("/blog/")) {
      return absoluteRedirect(request, JOURNAL_URL, pathname.replace(/^\/blog/, "") || "/");
    }
  }

  return null;
}

function localeRewrite(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;
  const m = pathname.match(/^\/([a-z]{2})(\/.*)?$/i);
  if (!m) return null;
  const locale = m[1].toLowerCase();
  if (!LOCALES.has(locale)) return null;

  const rest = m[2] || "/";
  const host = request.headers.get("host") || "";

  // /{locale}/ai on the studio host → AI subdomain (one hop; e.g. /id/ai → ai…/id)
  if (isStudioHost(host) && (rest === "/ai" || rest === "/ai/" || rest.startsWith("/ai/"))) {
    const aiRoot = rest === "/ai" || rest === "/ai/";
    const aiPath = locale === "en" ? (aiRoot ? "/" : rest) : aiRoot ? `/${locale}` : `/${locale}${rest}`;
    return absoluteRedirect(request, AI_URL, aiPath);
  }

  const dedicatedPrettyHost =
    isToolsHost(host) ||
    isJournalHost(host) ||
    isNewsHost(host) ||
    isProductsCatalogHost(host) ||
    isStoreHost(host) ||
    isApexInfoHost(host) ||
    isNetworkHost(host);

  const allowed =
    rest === "/" ||
    dedicatedPrettyHost ||
    rest.startsWith("/products") ||
    rest.startsWith("/blog") ||
    rest.startsWith("/saas") ||
    rest.startsWith("/services") ||
    rest.startsWith("/pricing") ||
    rest.startsWith("/quote") ||
    rest.startsWith("/web-design-madurai") ||
    rest.startsWith("/web-design-tamil-nadu") ||
    rest.startsWith("/work") ||
    rest.startsWith("/portfolio") ||
    rest.startsWith("/contact") ||
    rest.startsWith("/process") ||
    rest.startsWith("/why") ||
    rest.startsWith("/faq") ||
    rest.startsWith("/careers") ||
    rest.startsWith("/case-studies") ||
    rest.startsWith("/media") ||
    rest.startsWith("/products-overview") ||
    rest.startsWith("/testimonials") ||
    rest.startsWith("/trust") ||
    rest.startsWith("/stats") ||
    rest.startsWith("/completed-projects") ||
    rest.startsWith("/website-showcase") ||
    rest.startsWith("/ai") ||
    rest.startsWith("/news") ||
    rest.startsWith("/tools") ||
    rest.startsWith("/catalog") ||
    rest.startsWith("/discover") ||
    rest.startsWith("/info") ||
    rest.startsWith("/network") ||
    rest.startsWith("/about") ||
    rest.startsWith("/search") ||
    rest.startsWith("/privacy") ||
    rest.startsWith("/terms") ||
    rest.startsWith("/sitemap") ||
    rest.startsWith("/insights") ||
    rest.startsWith("/compare") ||
    rest.startsWith("/guides") ||
    rest.startsWith("/recommend");

  if (!allowed) return null;

  // Locale prefixes must not bypass cross-host content gates
  // (e.g. store…/hi/blog/news → news host).
  const foreignLocalized = foreignSectionRedirect(request, host, rest, locale);
  if (foreignLocalized) return foreignLocalized;

  // Studio keeps full-page locales (en, ta, hi). Other hosts may use chrome locales
  // (journal, news, info, store, tools, network) so the UI language can change.
  const localeOk =
    publishedLocaleSet().has(locale) ||
    LOCALES.has(locale) ||
    (!isStudioHost(host) && chromeLocaleSet().has(locale));
  if (!localeOk) {
    const url = request.nextUrl.clone();
    url.pathname = rest === "/" ? "/" : rest;
    return NextResponse.redirect(url, 301);
  }

  if (locale === "en") {
    const url = request.nextUrl.clone();
    url.pathname = rest;
    return NextResponse.redirect(url, 301);
  }

  // GSC (.info): legacy story paths under a locale on the News host (/{loc}/blog/news/{slug},
  // /{loc}/{slug}) → resolver: one 301 to /{loc}/{category}/{slug} (published locales) or the
  // English story, or 410 when the story is gone. They used to 404 or render a 200 duplicate.
  if (isNewsHost(host)) {
    const p = rest.length > 1 && rest.endsWith("/") ? rest.slice(0, -1) : rest;
    const bn = p.match(/^\/blog\/news\/([^/]+)$/);
    const cat = p.match(/^\/([^/]+)\/([^/]+)$/);
    const flat = p.match(/^\/([^/]+)$/);
    let legacySlug: string | null = null;
    if (bn) legacySlug = bn[1];
    else if (cat && isNewsCategorySegment(cat[1]) && isLegacySourceDomainSlug(cat[2])) {
      // Purged www-* under /{cat}/{slug} must 410 (page rewrite skips the resolver).
      legacySlug = cat[2];
    } else if (
      flat &&
      !SHARED_ROOT_RESERVED.has(flat[1]) &&
      flat[1] !== "newsroom" &&
      flat[1] !== "affiliate-disclosure" &&
      !isNewsCategorySegment(flat[1])
    ) {
      legacySlug = flat[1];
    }
    if (legacySlug) return newsResolveRewrite(request, legacySlug, locale);
  }

  let target = rest;
  if (rest === "/") {
    if (isStoreHost(host)) target = "/products";
    else if (isNewsHost(host)) target = "/blog/news";
    else if (isAiHost(host)) target = "/ai";
    else if (isSaasHost(host)) target = "/saas";
    else if (isDiscoverHost(host)) target = "/discover";
    else if (isApexInfoHost(host)) target = "/info";
    else if (isJournalHost(host)) target = "/blog";
    else if (isToolsHost(host)) target = "/tools";
    else if (isProductsCatalogHost(host)) target = "/catalog";
    else if (isNetworkHost(host)) target = "/network";
    else target = "/";
  } else if (isApexInfoHost(host)) {
    if (rest === "/about" || rest.startsWith("/about/")) target = "/info/about";
    else if (rest === "/search" || rest.startsWith("/search/")) target = "/info/search";
    else if (rest === "/contact" || rest.startsWith("/contact/")) target = "/info/contact";
    else if (rest === "/privacy" || rest.startsWith("/privacy/")) target = "/site-legal/privacy";
    else if (rest === "/terms" || rest.startsWith("/terms/")) target = "/site-legal/terms";
    else if (
      rest === "/sitemap" ||
      rest === "/sitemap.html" ||
      rest.startsWith("/sitemap/")
    ) {
      target = "/site-sitemap";
    } else {
      target = mapPrettyPathForHost(host, rest) || rest;
    }
  } else if (isStoreHost(host)) {
    target = storeInternalPathForLocale(rest);
  } else {
    const mapped = mapPrettyPathForHost(host, rest);
    if (mapped) target = mapped;
  }

  const url = request.nextUrl.clone();
  url.pathname = target;
  const res = rewriteWithLocale(request, url, locale);
  // Unpublished locale shells stay noindex (belt + suspenders — already redirected above).
  // News stories in open locales: the page decides per story (quality gate), so no blanket header.
  const newsStory =
    isNewsHost(host) &&
    isNewsIndexableLocale(locale) &&
    /^\/[^/]+\/[^/]+\/?$/.test(rest) &&
    isNewsCategorySegment(rest.split("/")[1]);
  if (locale !== "en" && !publishedLocaleSet().has(locale) && !newsStory) {
    res.headers.set("x-robots-tag", "noindex, follow");
  }
  return res;
}

const WWW_APEX_DOMAINS = [
  "ebenezerdigital.com",
  "ebenezerdigital.info",
  "ebenezerdigital.net",
  "ebenezerdigital.store",
  "ebenezer.store",
];

function wwwToApexRedirect(request: NextRequest, pathname: string): NextResponse | null {
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const h = hostName(rawHost.split(",")[0].trim());
  if (!h.startsWith("www.")) return null;
  const apex = h.slice(4);
  if (!WWW_APEX_DOMAINS.some((d) => apex === d || apex.endsWith(`.${d}`))) return null;
  if (pathname.startsWith("/api/") || pathname.startsWith("/.well-known/")) return null;
  const target = `https://${apex}${pathname}${request.nextUrl.search}`;
  return NextResponse.redirect(target, 308);
}

const TRUST_REDIRECT_KINDS = new Set(["tools", "products", "store", "journal", "news"]);

function trustPageRedirect(host: string, pathname: string): NextResponse | null {
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p !== "/about" && p !== "/contact") return null;
  const kind = siteKindFromHost(host);
  if (!TRUST_REDIRECT_KINDS.has(kind)) return null;
  const studio = CANONICAL_URLS.studio.replace(/\/$/, "");
  if (p === "/about") {
    return NextResponse.redirect(kind === "news" ? `${NEWS_URL}/newsroom/about` : `${studio}/why`, 301);
  }
  return NextResponse.redirect(`${studio}/contact`, 301);
}

/** Free-tools host swap (see lib/free-tools-routing.ts). */
function freeToolsSwap(request: NextRequest, host: string, pathname: string): NextResponse | null {
  if (isToolsHost(host)) {
    const moved = toolsHostMovedPath(pathname);
    return moved ? absoluteRedirect(request, "https://ebenezerdigital.net", moved) : null;
  }
  if (isNetworkHost(host)) {
    const loc = /^\/([a-z]{2})(\/.*)?$/i.exec(pathname);
    if (loc && LOCALES.has(loc[1].toLowerCase())) {
      const locale = loc[1].toLowerCase();
      const rest = loc[2] || "/";
      // Site blog under .net keeps its own rewrite (ta/hi only).
      if (/^\/blog(\/|$)/.test(rest)) return null;
      const r = netFreeRoute(rest);
      if (!r) return null;
      if ("redirect" in r) {
        const dest = r.redirect === "/" ? `/${locale}` : `/${locale}${r.redirect}`;
        return absoluteRedirect(request, "https://ebenezerdigital.net", dest);
      }
      const url = request.nextUrl.clone();
      url.pathname = r.rewrite;
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-eben-locale", locale);
      requestHeaders.set("x-eben-public-path", pathname);
      return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }
    const r = netFreeRoute(pathname);
    if (!r) return null;
    if ("redirect" in r) return absoluteRedirect(request, "https://ebenezerdigital.net", r.redirect);
    const url = request.nextUrl.clone();
    url.pathname = r.rewrite;
    return NextResponse.rewrite(url);
  }
  const p = pathname.replace(/\/+$/, "");
  if (p === "/free" || p.startsWith("/free/")) {
    const r = netFreeRoute(p);
    return absoluteRedirect(request, "https://ebenezerdigital.net", r && "redirect" in r ? r.redirect : "/");
  }
  return null;
}

/**
 * Per-host blogs (lib/site-blog.ts): <host>/blog, /blog/<slug> and /{ta|hi}/blog/<slug> render the
 * host's own blog under its own layout (/<dir>/site-blog/…). Journal + news hosts are untouched;
 * /blog/news* and /blog/newsroom* still go to the news gate. .com keeps /insights: /blog → /insights.
 */
function siteBlogDir(host: string): string | null {
  const h = hostName(host);
  if (h === "tools.ebenezerdigital.com") return "tools";
  if (isNetworkHost(host)) return "free";
  if (isDiscoverHost(host)) return "discover";
  if (isProductsCatalogHost(host)) return "catalog";
  if (isAiHost(host)) return "ai";
  if (isSaasHost(host)) return "saas";
  if (isStoreHost(host)) return "products";
  if (isApexInfoHost(host)) return "info";
  return null;
}
function siteBlogRewrite(request: NextRequest, host: string, pathname: string): NextResponse | null {
  if (isStudioHost(host)) {
    const p = pathname.replace(/\/+$/, "") || "/";
    if (p === "/blog") return absoluteRedirect(request, `https://${hostName(host)}`, "/insights");
    return null;
  }
  const dir = siteBlogDir(host);
  if (!dir) return null;
  // Site blogs are only translated into ta/hi. Other locale prefixes (/fr/blog/<slug>, …) used to
  // fall through to the journal redirect and 404 there — send them to the English post instead.
  const other = /^\/([a-z]{2})\/blog(\/[a-z0-9][a-z0-9-]{0,140})?\/?$/.exec(pathname);
  if (other && other[1] !== "ta" && other[1] !== "hi" && other[2] !== "/news" && other[2] !== "/newsroom") {
    return absoluteRedirect(request, `https://${hostName(host)}`, `/blog${other[2] || ""}`);
  }
  // Topic hubs: /blog/topic/<category-slug> and /{ta|hi}/blog/topic/<slug>.
  const topic = /^(?:\/(ta|hi))?\/blog\/topic\/([a-z0-9][a-z0-9-]{0,140})\/?$/.exec(pathname);
  if (topic) {
    const url = request.nextUrl.clone();
    url.pathname = `/${dir}/site-blog/topic/${topic[2]}`;
    if (topic[1]) url.searchParams.set("hl", topic[1]);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-eben-public-path", pathname);
    if (topic[1]) requestHeaders.set("x-eben-locale", topic[1]);
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  }
  const m = /^(?:\/(ta|hi))?\/blog(?:\/([a-z0-9][a-z0-9-]{0,140}))?\/?$/.exec(pathname);
  if (!m) return null;
  const slug = m[2];
  if (slug === "news" || slug === "newsroom" || slug === "topic") return null;
  const url = request.nextUrl.clone();
  url.pathname = `/${dir}/site-blog${slug ? `/${slug}` : ""}`;
  if (m[1]) {
    url.searchParams.set("hl", m[1]);
  }
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-eben-public-path", pathname);
  if (m[1]) requestHeaders.set("x-eben-locale", m[1]);
  return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host") || "";
  const token = request.cookies.get("auth-token")?.value;

  // Cheap reject for probe noise — never run host/locale/News logic for these.
  const lower = pathname.toLowerCase();
  if (
    lower.startsWith("/wp-admin") ||
    lower.startsWith("/wp-login") ||
    lower.startsWith("/wordpress") ||
    lower === "/xmlrpc.php" ||
    lower === "/install.php" ||
    lower.endsWith(".php") ||
    lower.endsWith(".asp") ||
    lower.endsWith(".aspx") ||
    lower.endsWith(".cgi")
  ) {
    return new NextResponse(null, { status: 404 });
  }

  // SEO: consolidate www.* → apex for Ebenezer properties (duplicate-host fix).
  // APIs and ACME challenges are left alone so in-flight clients never break.
  const wwwRedirect = wwwToApexRedirect(request, pathname);
  if (wwwRedirect) return wwwRedirect;

  // E-E-A-T: hosts without their own About/Contact pages 301 to the company pages
  // (they were 404/410, so crawlers and AI engines could not find who runs the site).
  const trust = trustPageRedirect(host, pathname);
  if (trust) return trust;

  const productsGuideRedirect = productsGuideSlugRedirect(request, host, pathname);
  if (productsGuideRedirect) return productsGuideRedirect;

  // /robots.txt and /sitemap.xml are in the matcher ONLY so www.* can 308 to apex above.
  // On every other host they must reach app/robots.ts and app/sitemap.xml/route.ts
  // untouched — host pretty-path rewrites (store /products/*, news /blog/news/*,
  // journal /blog/*, tools /tools/*, products /catalog/*) would otherwise swallow them.
  if (pathname === "/robots.txt" || pathname === "/sitemap.xml") {
    return NextResponse.next();
  }
  // Free tools live on ebenezerdigital.net; tools.ebenezerdigital.com is the software picks site.
  // Old tools-host tool/category URLs 301 to .net; .net pretty URLs rewrite to app/free/*.
  const freeSwap = freeToolsSwap(request, host, pathname);
  if (freeSwap) return freeSwap;

  const siteBlog = siteBlogRewrite(request, host, pathname);
  if (siteBlog) return siteBlog;

  const localized = localeRewrite(request);
  if (localized) return localized;

  const legal = legalSitemapRewrite(request, pathname);
  if (legal) return legal;

  const foreign = foreignSectionRedirect(request, host, pathname);
  if (foreign) return foreign;

  const netDup = networkDuplicateRedirect(request, host, pathname);
  if (netDup) return netDup;

  // SaaS sign-in / sign-up live on the billing app at saas.ebenezerdigital.com (/login, /register).
  // The old Eben-side /saas/login (owner-only form whose cookie gates nothing) and the
  // placeholder /saas/register must not render on .net / store / info / tools hosts.
  if (!isSaasHost(host)) {
    const saasPath = pathname.replace(/\/$/, "") || "/";
    if (saasPath === "/saas/login") return absoluteRedirect(request, SAAS_URL, "/login");
    if (saasPath === "/saas/register") return absoluteRedirect(request, SAAS_URL, "/register");
  }

  if (pathname === "/tools/learn" || pathname.startsWith("/tools/learn/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/tools\/learn/, "/tools/blog");
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/products/learn" || pathname.startsWith("/products/learn/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/products\/learn/, "/products/blog");
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/discover/learn" || pathname.startsWith("/discover/learn/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.replace(/^\/discover\/learn/, "/discover/blog");
    return NextResponse.redirect(url, 308);
  }

  const isProdStudio =
    hostName(host) === "ebenezerdigital.com" || hostName(host) === "www.ebenezerdigital.com";

  // Move AI off path-on-.com → ai subdomain (live hosts only)
  if (isProdStudio && (pathname === "/ai" || pathname.startsWith("/ai/"))) {
    return absoluteRedirect(request, AI_URL, pathname === "/ai" || pathname === "/ai/" ? "/" : pathname);
  }

  // Move SaaS off path-on-.com → saas subdomain
  if (isProdStudio && (pathname === "/saas" || pathname.startsWith("/saas/"))) {
    const rest =
      pathname === "/saas" || pathname === "/saas/" ? "/" : pathname.replace(/^\/saas/, "") || "/";
    return absoluteRedirect(request, SAAS_URL, rest);
  }

  // Move Discover off path-on-.com → discover subdomain
  if (isProdStudio && (pathname === "/discover" || pathname.startsWith("/discover/"))) {
    return absoluteRedirect(
      request,
      DISCOVER_URL,
      pathname === "/discover" || pathname === "/discover/" ? "/" : pathname
    );
  }

  // Move journal, news & newsroom off .com → correct subdomains
  if (isProdStudio && (pathname === "/blog" || pathname.startsWith("/blog/"))) {
    if (pathname === "/blog/news" || pathname.startsWith("/blog/news/")) {
      const rest =
        pathname === "/blog/news" || pathname === "/blog/news/"
          ? "/"
          : pathname.replace(/^\/blog\/news/, "") || "/";
      return absoluteRedirect(request, NEWS_URL, rest);
    }
    if (pathname.startsWith("/blog/newsroom")) {
      return absoluteRedirect(
        request,
        NEWS_URL,
        pathname.replace(/^\/blog/, "") || "/newsroom"
      );
    }
    return absoluteRedirect(
      request,
      JOURNAL_URL,
      pathname === "/blog" || pathname === "/blog/" ? "/" : pathname.replace(/^\/blog/, "") || "/"
    );
  }

  // Move digital store off .com → store subdomain
  if (isProdStudio && (pathname === "/products" || pathname.startsWith("/products/"))) {
    return absoluteRedirect(
      request,
      STORE_URL,
      pathname === "/products" || pathname === "/products/" ? "/" : pathname.replace(/^\/products/, "") || "/"
    );
  }

  // Move info gateway off .com → .info apex
  if (isProdStudio && (pathname === "/info" || pathname.startsWith("/info/"))) {
    const rest =
      pathname === "/info" || pathname === "/info/"
        ? "/"
        : pathname.replace(/^\/info/, "") || "/";
    return absoluteRedirect(request, INFO_URL, rest);
  }

  // Move news channel → news subdomain
  if (
    (isApexInfoHost(host) || isJournalHost(host)) &&
    !isNewsHost(host) &&
    (pathname === "/blog/news" || pathname.startsWith("/blog/news/"))
  ) {
    const rest =
      pathname === "/blog/news" || pathname === "/blog/news/"
        ? "/"
        : pathname.replace(/^\/blog\/news/, "") || "/";
    return absoluteRedirect(request, NEWS_URL, rest);
  }

  // Apex .info = Information Network gateway (not full journal)
  if (isApexInfoHost(host)) {
    if (pathname === "/news" || pathname === "/news/") {
      return absoluteRedirect(request, NEWS_URL, "/");
    }
    if (pathname === "/journal" || pathname === "/journal/") {
      return absoluteRedirect(request, JOURNAL_URL, "/");
    }
    // Blog hub stays on .info; individual Journal articles keep journal canonicals.
    if (pathname === "/blog" || pathname === "/blog/") {
      const url = request.nextUrl.clone();
      url.pathname = "/info/blog";
      return NextResponse.rewrite(url);
    }
    if (pathname.startsWith("/blog/")) {
      return absoluteRedirect(request, JOURNAL_URL, pathname.replace(/^\/blog/, "") || "/");
    }

    const url = request.nextUrl.clone();
    if (pathname === "/" || pathname === "") {
      url.pathname = "/info";
      return NextResponse.rewrite(url);
    }
    if (pathname === "/about" || pathname === "/about/") {
      url.pathname = "/info/about";
      return NextResponse.rewrite(url);
    }
    if (pathname === "/search" || pathname === "/search/") {
      url.pathname = "/info/search";
      return NextResponse.rewrite(url);
    }
    if (pathname === "/contact" || pathname === "/contact/") {
      url.pathname = "/info/contact";
      return NextResponse.rewrite(url);
    }
    if (pathname === "/tech-news" || pathname === "/tech-news/") {
      url.pathname = "/info/tech-news";
      return NextResponse.rewrite(url);
    }
    if (pathname.startsWith("/guides/") || pathname === "/guides") {
      url.pathname = pathname === "/guides" ? "/info/guides" : `/info${pathname}`;
      return NextResponse.rewrite(url);
    }
    if (pathname.startsWith("/info/guides/")) {
      const rest = pathname.slice("/info".length) || "/guides";
      return absoluteRedirect(request, `https://${hostName(host)}`, rest);
    }
  }

  if (isAiHost(host)) {
    if (pathname === "/" || pathname === "") {
      const url = request.nextUrl.clone();
      url.pathname = "/ai";
      return NextResponse.rewrite(url);
    }
  }

  if (isSaasHost(host)) {
    const saasPath = pathname.replace(/\/+$/, "") || "/";
    if (saasPath === "/gst-billing" || saasPath === "/shop-inventory") {
      const url = request.nextUrl.clone();
      url.pathname = `/saas${saasPath}`;
      return NextResponse.rewrite(url);
    }
    if (saasPath === "/saas/gst-billing" || saasPath === "/saas/shop-inventory" || saasPath === "/saas") {
      return absoluteRedirect(request, `https://${hostName(host)}`, saasPath.replace(/^\/saas/, "") || "/");
    }
    if (pathname === "/" || pathname === "") {
      const url = request.nextUrl.clone();
      url.pathname = "/saas";
      return NextResponse.rewrite(url);
    }
  }

  if (isDiscoverHost(host)) {
    if (pathname === "/discover" || pathname === "/discover/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }
    if (pathname.startsWith("/discover/")) {
      const rest = pathname.slice("/discover".length) || "/";
      return absoluteRedirect(request, `https://${hostName(host)}`, rest);
    }
    if (pathname === "/learn" || pathname.startsWith("/learn/")) {
      const rest = pathname.replace(/^\/learn/, "") || "";
      return absoluteRedirect(request, `https://${hostName(host)}`, `/blog${rest}`);
    }
    if (pathname === "/" || pathname === "") {
      const url = request.nextUrl.clone();
      url.pathname = "/discover";
      return NextResponse.rewrite(url);
    }
    if (pathname === "/blog" || pathname.startsWith("/blog/")) {
      const url = request.nextUrl.clone();
      url.pathname = `/discover${pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  if (isNewsHost(host)) {
    if (pathname === "/blog/news" || pathname === "/blog/news/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }

    // Non-canonical story paths (flat /<slug>, /blog/news/<slug>) → Node resolver: single 301
    // to /{category}/{slug}, or 410 when the story is gone. Canonical /{category}/{slug} always
    // renders through the page below (it 301s legacy www-* slugs itself). Do NOT route category
    // paths by isLegacySourceDomainSlug — it also matches normal "-in-" headlines and looped them.
    {
      const p = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
      const bn = p.match(/^\/blog\/news\/([^/]+)$/);
      const flat = p.match(/^\/([^/]+)$/);
      let resolveSlug: string | null = null;
      if (bn) resolveSlug = bn[1];
      else if (
        flat &&
        !SHARED_ROOT_RESERVED.has(flat[1]) &&
        flat[1] !== "newsroom" &&
        flat[1] !== "affiliate-disclosure" &&
        !isNewsCategorySegment(flat[1])
      ) {
        resolveSlug = flat[1];
      }
      if (resolveSlug) return newsResolveRewrite(request, resolveSlug, "en");
    }

    if (pathname.startsWith("/blog/news/")) {
      // Single hop: page issues 301 → /{category}/{slug} (avoid /blog/news → /slug → /cat/slug chain)
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-eben-public-path", pathname);
      requestHeaders.set("x-eben-news-surface", "article");
      return NextResponse.next({ request: { headers: requestHeaders } });
    }
    if (pathname.startsWith("/blog/newsroom/")) {
      const rest = pathname.replace(/^\/blog/, "") || "/newsroom";
      return absoluteRedirect(request, `https://${hostName(host)}`, rest);
    }
    // Legacy www-* under /{category}/{slug}: resolver (301/410). Live stories keep page rewrite.
    {
      const p = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
      const catSlug = p.match(/^\/([^/]+)\/([^/]+)$/);
      if (
        catSlug &&
        isNewsCategorySegment(catSlug[1]) &&
        isLegacySourceDomainSlug(catSlug[2])
      ) {
        return newsResolveRewrite(request, catSlug[2], "en");
      }
    }
    const mapped = mapPrettyPathForHost(host, pathname);
    if (mapped) {
      const url = request.nextUrl.clone();
      url.pathname = mapped;
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-eben-public-path", pathname);
      const isHome = pathname === "/" || pathname === "";
      requestHeaders.set("x-eben-news-surface", isHome ? "home" : "article");
      return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }
  }

  if (isJournalHost(host)) {
    if (pathname === "/news" || pathname === "/news/") {
      return absoluteRedirect(request, NEWS_URL, "/");
    }
    if (pathname === "/blog" || pathname === "/blog/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }
    if (pathname.startsWith("/blog/") && !pathname.startsWith("/blog/news")) {
      const rest = pathname.slice("/blog".length) || "/";
      return absoluteRedirect(request, `https://${hostName(host)}`, rest);
    }
    const mapped = mapPrettyPathForHost(host, pathname);
    if (mapped) {
      const url = request.nextUrl.clone();
      url.pathname = mapped;
      return NextResponse.rewrite(url);
    }
  }

  if (isStoreHost(host)) {
    const storeReserved = new Set([
      "products",
      "privacy",
      "terms",
      "sitemap",
      "account",
      "checkout",
      "success",
      "category",
      "roadmap",
      "api",
      "admin",
      "_next",
      "blog",
      "learn",
      // Root metadata routes (favicon) must not be rewritten to /products/<slug>.
      "icon",
      "apple-icon",
      "favicon.ico",
      "manifest.webmanifest",
    ]);
    if (pathname === "/learn" || pathname.startsWith("/learn/")) {
      const rest = pathname.replace(/^\/learn/, "") || "";
      return absoluteRedirect(request, `https://${hostName(host)}`, `/blog${rest}`);
    }
    if (pathname === "/blog" || pathname.startsWith("/blog/")) {
      const url = request.nextUrl.clone();
      url.pathname = `/products${pathname}`;
      return NextResponse.rewrite(url);
    }
    // Amazon.in digital picks + buying guides (app/products/amazon).
    if (/^\/amazon\/guides\/[a-z0-9-]+\/?$/.test(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = `/products${pathname.replace(/\/$/, "")}`;
      return NextResponse.rewrite(url);
    }
    if (pathname.startsWith("/products/amazon/guides/")) {
      return absoluteRedirect(request, `https://${hostName(host)}`, pathname.replace(/^\/products/, ""));
    }
    // GSC: /category/{slug} is the canonical (sitemap + rel=canonical) but had no rewrite → 404.
    const storeCat = pathname.match(/^\/category\/([^/]+)\/?$/);
    if (storeCat) {
      const url = request.nextUrl.clone();
      url.pathname = `/products/category/${storeCat[1]}`;
      return NextResponse.rewrite(url);
    }
    const storeCatOld = pathname.match(/^\/products\/category\/([^/]+)\/?$/);
    if (storeCatOld) {
      return absoluteRedirect(request, `https://${hostName(host)}`, `/category/${storeCatOld[1]}`);
    }
    const productPretty = pathname.match(/^\/products\/([^/]+)\/?$/);
    const storePages = new Set(["category", "roadmap", "checkout", "account", "success"]);
    if (productPretty && !storePages.has(productPretty[1])) {
      return absoluteRedirect(request, `https://${hostName(host)}`, `/${productPretty[1]}`);
    }
    if (
      pathname === "/checkout" ||
      pathname === "/account" ||
      pathname === "/success" ||
      pathname === "/roadmap"
    ) {
      const url = request.nextUrl.clone();
      url.pathname = `/products${pathname}`;
      return NextResponse.rewrite(url);
    }
    if (pathname === "/products" || pathname === "/products/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }
    if (pathname === "/" || pathname === "") {
      const url = request.nextUrl.clone();
      url.pathname = "/products";
      return NextResponse.rewrite(url);
    }
    const rootSlug = pathname.match(/^\/([^/]+)\/?$/);
    if (rootSlug && !storeReserved.has(rootSlug[1])) {
      const url = request.nextUrl.clone();
      url.pathname = `/products/${rootSlug[1]}`;
      return NextResponse.rewrite(url);
    }
  }

  if (isToolsHost(host)) {
    // Store product pages are canonical on the store host (e.g. /products/task-tracker).
    const toolsProduct = pathname.match(/^\/products(?:\/(.*))?$/);
    if (toolsProduct) {
      const rest = (toolsProduct[1] || "").replace(/\/$/, "");
      const first = rest.split("/")[0];
      const storePages = new Set(["category", "roadmap", "checkout", "account", "success"]);
      const dest = !rest
        ? "/"
        : !rest.includes("/") && !storePages.has(first)
          ? `/${rest}`
          : `/products/${rest}`;
      return absoluteRedirect(request, STORE_URL, dest);
    }
    if (pathname === "/tools" || pathname === "/tools/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }
    if (pathname.startsWith("/tools/")) {
      const rest = pathname.slice("/tools".length) || "/";
      return absoluteRedirect(request, `https://${hostName(host)}`, rest);
    }
    const mapped = mapPrettyPathForHost(host, pathname);
    if (mapped) {
      const url = request.nextUrl.clone();
      url.pathname = mapped;
      return NextResponse.rewrite(url);
    }
  }

  // Main site /catalog/* duplicates the products host — send visitors (and Google) to the canonical host.
  if ((hostName(host) === "ebenezerdigital.com" || hostName(host) === "www.ebenezerdigital.com") &&
      (pathname === "/catalog" || pathname.startsWith("/catalog/"))) {
    const rest = pathname.slice("/catalog".length) || "/";
    return absoluteRedirect(request, "https://products.ebenezerdigital.com", rest);
  }

  if (isProductsCatalogHost(host)) {
    // Old "/products" link on the catalog home used to 404 here.
    if (pathname === "/products" || pathname === "/products/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }
    if (pathname === "/catalog" || pathname === "/catalog/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }
    if (pathname.startsWith("/catalog/")) {
      const rest = pathname.slice("/catalog".length) || "/";
      return absoluteRedirect(request, `https://${hostName(host)}`, rest);
    }
    const mapped = mapPrettyPathForHost(host, pathname);
    if (mapped) {
      const url = request.nextUrl.clone();
      url.pathname = mapped;
      return NextResponse.rewrite(url);
    }
  }

  if (isNetworkHost(host)) {
    if (pathname === "/network" || pathname === "/network/") {
      return absoluteRedirect(request, `https://${hostName(host)}`, "/");
    }
    const mapped = mapNetworkPrettyPath(pathname);
    if (mapped) {
      const url = request.nextUrl.clone();
      url.pathname = mapped;
      return NextResponse.rewrite(url);
    }
    if (pathname.startsWith("/network")) {
      return NextResponse.next();
    }
  }

  if (isLoginPath(pathname)) {
    return NextResponse.next();
  }

  // Keep /saas/login on the Eben app (port 3000). Bare /login is proxied by nginx to :3001.
  if (isSaasLoginPath(pathname)) {
    return NextResponse.next();
  }

  if (pathname === "/saas" || pathname === "/saas/") {
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") && !isTokenPresent(token)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    const res = NextResponse.redirect(loginUrl);
    res.cookies.set("auth-token", "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  }

  return nextWithSiteKind(request);
}

export const config = {
  matcher: [
    /*
     * Run on all page routes (pretty slugs on tools/journal/news/store hosts).
     * Skip Next static assets, images, and files with extensions.
     * robots.txt and sitemap.xml are otherwise excluded by the extension skip,
     * so www to apex never saw them. Explicit matchers let wwwToApexRedirect 308 them.
     * After the www check, middleware() passes them straight through (no host rewrites).
     */
    "/robots.txt",
    "/sitemap.xml",
    "/free-tools-sitemap.xml",
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:css|js|map|json|xml|txt|ico|png|jpg|jpeg|gif|webp|svg|woff2?|ttf|eot)$).*)",
  ],
};
