import { AMAZON_GUIDES } from "@/app/products/amazon/data";
import { COMPARE_PAGES } from "@/lib/catalog/editorial";
import { bestTa, compareTa, productTa } from "@/lib/catalog/buyer-i18n";
import { listActiveProducts } from "@/lib/catalog/query";
import { canonicalFor } from "@/lib/site-url";
import type { MetadataRoute } from "next";
import fs from "fs";
import path from "path";
import { STORE_PRODUCTS } from "@/app/products/data";
import { STORE_CATEGORY_PAGES } from "@/app/products/taxonomy";
import { getEduPosts } from "@/lib/edu-blog";
import { db } from "@/lib/db";
import { listPublicNewsForSitemap } from "@/lib/news-service";
import {
  AI_URL,
  DISCOVER_URL,
  INFO_URL,
  JOURNAL_URL,
  NEWS_URL,
  PRODUCTS_URL,
  SAAS_URL,
  SITE_URL,
  STORE_URL,
  TOOLS_URL,
  NETWORK_URL,
  articleLanguageAlternates,
  originForKind,
  publicUrlForInternalPath,
  type SiteKind,
} from "@/lib/site-url";
import { loadArticles } from "@/lib/content-engine";
import { CATALOG_CATEGORIES, CATALOG_PRODUCTS } from "@/app/catalog/data";
import { TOOLS } from "@/app/tools/data";
import { TOOLS_GUIDES } from "@/app/tools/guides/data";
import { getLiveTools } from "@/lib/network/registry";
import { FREE_CATEGORY_SLUGS, FREE_TOOL_SLUGS, NET_ONLY_TOOL_SLUGS } from "@/lib/free-tools-routing";
import { TOOL_CATEGORY_GROUPS } from "@/app/tools/taxonomy";
import { NETWORK_GUIDES } from "@/lib/network/guides";
import { newsPublicUrl } from "@/lib/news-url";
import { newsHreflang, newsLocaleIndexable, newsLocaleUrl } from "@/lib/news-locale-index";
import { isNewsIndexableLocale } from "@/lib/news-index-locales";
import { listWriterJournalPosts } from "@/lib/journal-writer-posts";

function kindFromOrigin(origin: string): SiteKind {
  if (origin === INFO_URL) return "info";
  if (origin === JOURNAL_URL) return "journal";
  if (origin === NEWS_URL) return "news";
  if (origin === STORE_URL) return "store";
  if (origin === PRODUCTS_URL) return "products";
  if (origin === TOOLS_URL) return "tools";
  if (origin === AI_URL) return "ai";
  if (origin === SAAS_URL) return "saas";
  if (origin === DISCOVER_URL) return "discover";
  if (origin === NETWORK_URL) return "network";
  return "studio";
}

function page(
  origin: string,
  path: string,
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
  priority: number,
  lastModified?: Date,
  withLanguages = false,
  kind?: SiteKind,
  internalPath?: string
): MetadataRoute.Sitemap[number] {
  const cleanPath = path || "";
  const resolvedKind = kind ?? kindFromOrigin(origin);
  const ip =
    internalPath ??
    (cleanPath.startsWith("/blog") ||
    cleanPath.startsWith("/info") ||
    cleanPath.startsWith("/products") ||
    cleanPath.startsWith("/tools") ||
    cleanPath.startsWith("/catalog") ||
    cleanPath.startsWith("/network")
      ? cleanPath
      : resolvedKind === "info"
        ? cleanPath === "" || cleanPath === "/"
          ? "/info"
          : `/info${cleanPath}`
        : resolvedKind === "journal"
          ? cleanPath === "" || cleanPath === "/"
            ? "/blog"
            : cleanPath.startsWith("/blog")
              ? cleanPath
              : `/blog${cleanPath}`
          : resolvedKind === "news"
            ? cleanPath === "" || cleanPath === "/"
              ? "/blog/news"
              : cleanPath.startsWith("/blog")
                ? cleanPath
                : `/blog/news${cleanPath}`
            : cleanPath || "/");

  const entry: MetadataRoute.Sitemap[number] = {
    url: publicUrlForInternalPath(ip, resolvedKind),
    lastModified: lastModified || new Date(),
    changeFrequency,
    priority,
  };
  if (withLanguages) {
    // XML sitemaps: only en + x-default matching `<loc>`.
    // Full locale clusters belong in HTML <link rel="alternate">, not here —
    // news/.net locale URLs 301 and Search Console reports "Couldn't fetch".
    entry.alternates = {
      languages: articleLanguageAlternates(ip, resolvedKind),
    };
  }
  return entry;
}

async function studioSitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = [
    "",
    "/services",
    "/services/web-development",
    "/services/saas-development",
    "/services/ai-solutions",
    "/services/business-automation",
    "/services/travel-booking",
    "/services/data-entry",
    "/services/website-design",
    "/services/ecommerce-development",
    "/services/seo-services",
    "/services/facebook-instagram-ads",
    "/pricing",
    "/quote",
    "/web-design-madurai",
    "/web-design-tamil-nadu",
    "/work",
    "/portfolio",
    "/case-studies",
    "/products-overview",
    "/media",
    "/faq",
    "/contact",
    "/insights",
    "/guides",
    "/privacy",
    "/terms",
    "/sitemap",
    "/process",
    "/why",
    "/careers",
    "/website-showcase",
    "/trust",
  ];
  const pages = routes.map((route) =>
    page(SITE_URL, route, "weekly", route === "" ? 1 : 0.7, undefined, true, "studio", route || "/")
  );
  try {
    const portfolio = await db.getPortfolio(true);
    const { portfolioSlug } = await import("@/lib/portfolio-slug");
    for (const p of portfolio) {
      const slug = portfolioSlug(p);
      pages.push(
        page(SITE_URL, `/work/${slug}`, "monthly", 0.75, p.updatedAt || p.createdAt, true, "studio", `/work/${slug}`)
      );
    }
  } catch {
    /* portfolio optional */
  }
  for (const post of loadArticles("studio-insights")) {
    if (post.indexable === false || post.status === "draft") continue;
    pages.push(
      page(
        SITE_URL,
        `/insights/${post.slug}`,
        "monthly",
        0.75,
        new Date(post.publishedAt),
        true,
        "studio",
        `/insights/${post.slug}`
      )
    );
  }
  return pages;
}

async function aiSitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    page(AI_URL, "", "weekly", 1, undefined, true),
    page(AI_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(AI_URL, "/terms", "yearly", 0.2, undefined, true),
    page(AI_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];
}

async function saasSitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    page(SAAS_URL, "", "weekly", 1, undefined, true),
    page(SAAS_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(SAAS_URL, "/terms", "yearly", 0.2, undefined, true),
    page(SAAS_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];
}

async function discoverSitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    page(DISCOVER_URL, "", "weekly", 1, undefined, true),
    page(DISCOVER_URL, "/discover/blog", "daily", 0.9, undefined, true, "discover", "/discover/blog"),
    page(DISCOVER_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(DISCOVER_URL, "/terms", "yearly", 0.2, undefined, true),
    page(DISCOVER_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];
}

async function infoSitemap(): Promise<MetadataRoute.Sitemap> {
  // Do not list /blog — middleware 301s it to journal.ebenezerdigital.info (cross-host).
  const pages: MetadataRoute.Sitemap = [
    page(INFO_URL, "", "daily", 1, undefined, true),
    page(INFO_URL, "/guides", "weekly", 0.8, undefined, true, "info", "/info/guides"),
    page(INFO_URL, "/about", "monthly", 0.7, undefined, true),
    page(INFO_URL, "/contact", "monthly", 0.5, undefined, true),
    page(INFO_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(INFO_URL, "/terms", "yearly", 0.2, undefined, true),
    page(INFO_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];
  for (const post of loadArticles("info-guides")) {
    if (post.indexable === false) continue;
    pages.push(
      page(
        INFO_URL,
        `/guides/${post.slug}`,
        "monthly",
        0.65,
        new Date(post.publishedAt),
        true,
        "info",
        `/info/guides/${post.slug}`
      )
    );
  }
  return pages;
}

function articlePage(
  origin: string,
  internalPath: string,
  kind: SiteKind,
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
  priority: number,
  lastModified?: Date
): MetadataRoute.Sitemap[number] {
  return {
    url: publicUrlForInternalPath(internalPath, kind),
    lastModified: lastModified || new Date(),
    changeFrequency,
    priority,
    alternates: {
      languages: articleLanguageAlternates(internalPath, kind),
    },
  };
}

async function journalSitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    page(JOURNAL_URL, "", "hourly", 1, undefined, true),
    page(JOURNAL_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(JOURNAL_URL, "/terms", "yearly", 0.2, undefined, true),
    page(JOURNAL_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];

  const seen = new Set<string>();
  try {
    const cmsPosts = await db.getBlogPosts(true, { includeEdu: false });
    for (const p of cmsPosts) {
      if (seen.has(p.slug)) continue;
      seen.add(p.slug);
      pages.push(
        articlePage(
          JOURNAL_URL,
          `/blog/${p.slug}`,
          "journal",
          "weekly",
          0.7,
          p.updatedAt || p.publishedAt || new Date()
        )
      );
    }
  } catch {
    /* CMS store can fail on VPS; still return edu journal URLs */
  }

  // Quality-gated articles from scripts/journal-writer.ts (Prisma JournalPost, writer author only,
  // status=published AND indexable=true). Older templated JournalPost rows are not listed.
  try {
    for (const p of await listWriterJournalPosts()) {
      if (seen.has(p.slug)) continue;
      seen.add(p.slug);
      pages.push(
        articlePage(JOURNAL_URL, `/blog/${p.slug}`, "journal", "weekly", 0.75, p.updatedAt || p.publishedAt)
      );
    }
  } catch {
    /* DB down → keep the rest of the sitemap */
  }

  // Thin learn-* explainers stay reachable but noindex, and out of the sitemap.
  for (const p of getEduPosts()) {
    if (p.slug.startsWith("learn-")) continue;
    if (seen.has(p.slug)) continue;
    seen.add(p.slug);
    pages.push(
      articlePage(
        JOURNAL_URL,
        `/blog/${p.slug}`,
        "journal",
        "monthly",
        0.55,
        p.publishedAt ? new Date(p.publishedAt) : new Date()
      )
    );
  }

  return pages;
}

async function newsSitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    // Home only once — `/blog/news` and `` both canonicalize to news host `/`
    page(NEWS_URL, "/blog/news", "hourly", 1, undefined, true),
    page(NEWS_URL, "/blog/newsroom/about", "monthly", 0.5, undefined, true),
    page(NEWS_URL, "/blog/newsroom/editorial-policy", "monthly", 0.5, undefined, true),
    page(NEWS_URL, "/blog/newsroom/contact", "monthly", 0.5, undefined, true),
    page(NEWS_URL, "/blog/newsroom/feeds", "weekly", 0.6, undefined, true),
    page(NEWS_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(NEWS_URL, "/terms", "yearly", 0.2, undefined, true),
    page(NEWS_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];

  try {
    // Sitemap: last 7 days only. The article page itself stays up after that.
    const news = await listPublicNewsForSitemap();
    for (const n of news) {
      const loc = newsPublicUrl(n.region, n.slug);
      pages.push({
        url: loc,
        lastModified: new Date(n.publishedAt),
        changeFrequency: "hourly",
        priority: 0.8,
        alternates: { languages: newsHreflang(n) },
      });
    }
  } catch {
    /* live news can fail; index pages still go out */
  }

  return pages;
}

/**
 * /sitemaps/locale/{locale} on the News host: translated story URLs (last 7 days) that pass
 * the per-story quality gate, each with the full reciprocal hreflang cluster.
 */
export async function newsLocaleSitemap(locale: string): Promise<MetadataRoute.Sitemap> {
  if (!isNewsIndexableLocale(locale)) return [];
  const news = await listPublicNewsForSitemap();
  const out: MetadataRoute.Sitemap = [];
  for (const n of news) {
    if (!newsLocaleIndexable(n, locale)) continue;
    out.push({
      url: newsLocaleUrl(n.region, n.slug, locale),
      lastModified: new Date(n.publishedAt),
      changeFrequency: "hourly",
      priority: 0.7,
      alternates: { languages: newsHreflang(n) },
    });
  }
  return out;
}

function storeSitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    page(STORE_URL, "", "weekly", 1, undefined, true),
    page(STORE_URL, "/products/blog", "daily", 0.9, undefined, true, "store", "/products/blog"),
    page(STORE_URL, "/products/roadmap", "monthly", 0.5, undefined, true),
    page(STORE_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(STORE_URL, "/terms", "yearly", 0.2, undefined, true),
    page(STORE_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];
  pages.push(page(STORE_URL, "/products/amazon", "weekly", 0.8, new Date("2026-10-09"), true));
  for (const g of AMAZON_GUIDES) {
    pages.push(page(STORE_URL, `/products/amazon/guides/${g.slug}`, "monthly", 0.7, new Date(g.updated), true));
  }
  for (const c of STORE_CATEGORY_PAGES) {
    pages.push(page(STORE_URL, `/products/category/${c.slug}`, "weekly", 0.75, undefined, true));
  }
  for (const p of STORE_PRODUCTS) {
    if (p.status !== "published") continue;
    pages.push(
      page(STORE_URL, `/products/${p.slug}`, "weekly", 0.8, new Date(p.publishedAt), true)
    );
  }
  return pages;
}

function productsCatalogSitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    page(PRODUCTS_URL, "", "weekly", 1, undefined, true),
    page(PRODUCTS_URL, "/catalog/compare", "weekly", 0.6, undefined, true),
    page(PRODUCTS_URL, "/catalog/recommend", "weekly", 0.7, undefined, true),
    page(PRODUCTS_URL, "/catalog/guides", "weekly", 0.75, undefined, true),
    page(PRODUCTS_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(PRODUCTS_URL, "/terms", "yearly", 0.2, undefined, true),
    page(PRODUCTS_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];
  for (const c of CATALOG_CATEGORIES) {
    pages.push(page(PRODUCTS_URL, `/catalog/${c.slug}`, "weekly", 0.8, undefined, true));
  }
  // Products added at runtime by scripts/product-autopilot.ts live in data/catalog.json (merged over the seed).
  const liveProducts = new Map(CATALOG_PRODUCTS.map((p) => [p.slug, p as { slug: string; status: string; updatedAt: string }]));
  try {
    const live = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "catalog.json"), "utf8"));
    for (const p of live.products || []) if (p?.slug) liveProducts.set(p.slug, p);
  } catch {
    /* seed only */
  }
  for (const p of [...liveProducts.values()].filter((x) => x.status === "active")) {
    pages.push(page(PRODUCTS_URL, `/catalog/p/${p.slug}`, "weekly", 0.85, new Date(p.updatedAt), true));
  }
  // Price comparison (data/price-compare/products.json, refreshed every ~6h).
  pages.push(page(PRODUCTS_URL, "/catalog/prices", "daily", 0.85, undefined, true));
  for (const c of ["smartphones", "laptops", "ssd", "ram", "monitors", "earbuds"]) pages.push(page(PRODUCTS_URL, `/catalog/prices/${c}`, "daily", 0.8, undefined, true));
  try {
    for (const p of JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "price-compare", "products.json"), "utf8"))) {
      if (p?.slug) pages.push(page(PRODUCTS_URL, `/catalog/prices/p/${p.slug}`, "daily", 0.75, undefined, true));
    }
  } catch {
    /* none yet */
  }
  pages.push(page(PRODUCTS_URL, "/catalog/best", "weekly", 0.8, undefined, true));
  // Localized buyer pages (only while the overlay matches the current English): own <loc> + en/ta/hi alternates.
  const withBuyerLocales = (ip: string, lm: Date, pr: number, locs: ("ta" | "hi")[]) => {
    if (!locs.length) return;
    const en = canonicalFor(ip);
    const languages: Record<string, string> = { en, "x-default": en };
    for (const loc of locs) languages[loc] = canonicalFor(ip, loc);
    const enEntry = pages.find((p) => p.url === en);
    if (enEntry) enEntry.alternates = { languages };
    for (const loc of locs) {
      pages.push({ url: languages[loc], lastModified: lm, changeFrequency: "weekly", priority: pr, alternates: { languages } });
    }
  };
  for (const c of COMPARE_PAGES) {
    pages.push(page(PRODUCTS_URL, `/catalog/compare/${c.slug}`, "weekly", 0.75, new Date(c.updatedAt), true));
    const locs = (["ta", "hi"] as const).filter((loc) => !!compareTa(c, loc));
    withBuyerLocales(`/catalog/compare/${c.slug}`, new Date(c.updatedAt), 0.7, [...locs]);
  }
  // Localized product detail pages (/ta/p/..., /hi/p/...) when buyer overlay matches.
  try {
    for (const prod of listActiveProducts()) {
      const locs = (["ta", "hi"] as const).filter((loc) => !!productTa(prod, loc));
      withBuyerLocales(`/catalog/p/${prod.slug}`, new Date(prod.updatedAt), 0.8, [...locs]);
    }
  } catch {
    /* catalog optional at build */
  }
  try {
    for (const b of JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "catalog-best-pages.json"), "utf8"))) {
      if (b?.slug) pages.push(page(PRODUCTS_URL, `/catalog/best/${b.slug}`, "weekly", 0.8, new Date(b.updatedAt), true));
      if (b?.slug) {
        const locs = (["ta", "hi"] as const).filter((loc) => !!bestTa(b, loc));
        withBuyerLocales(`/catalog/best/${b.slug}`, new Date(b.updatedAt), 0.75, [...locs]);
      }
    }
  } catch {
    /* none yet */
  }
  for (const slug of [
    "best-laptop-under-50000",
    "best-ssd-for-gaming",
    "best-ram-for-laptops",
  ]) {
    pages.push(page(PRODUCTS_URL, `/catalog/guides/${slug}`, "monthly", 0.7, undefined, true));
  }
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "catalog.json"), "utf8"));
    const seen = new Set(pages.map((item) => item.url));
    for (const guide of raw.guides || []) {
      if (!guide || guide.status !== "published" || guide.source !== "eben-ai" || !guide.slug) continue;
      const entry = page(
        PRODUCTS_URL,
        `/catalog/guides/${guide.slug}`,
        "weekly",
        0.72,
        guide.updatedAt ? new Date(guide.updatedAt) : undefined,
        true
      );
      if (!seen.has(entry.url)) pages.push(entry);
    }
  } catch {
    /* catalog.json optional at build */
  }
  for (const budget of ["50000", "60000", "70000", "80000", "100000"]) {
    pages.push(page(PRODUCTS_URL, `/catalog/laptops/under-${budget}`, "weekly", 0.7, undefined, true));
  }
  return pages;
}

function toolsSitemap(): MetadataRoute.Sitemap {
  // tools.ebenezerdigital.com = software picks (affiliate showcase). Free tools live on .net.
  const pages: MetadataRoute.Sitemap = [
    page(TOOLS_URL, "", "weekly", 1, undefined, true),
    page(TOOLS_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(TOOLS_URL, "/terms", "yearly", 0.2, undefined, true),
    page(TOOLS_URL, "/sitemap", "monthly", 0.3, undefined, true),
    page(TOOLS_URL, "/tools/compare", "weekly", 0.85, undefined, true),
    page(TOOLS_URL, "/tools/guides", "weekly", 0.75, undefined, true),
    page(TOOLS_URL, "/tools/methodology", "monthly", 0.7, undefined, true),
    page(TOOLS_URL, "/tools/blog", "daily", 0.9, undefined, true, "tools", "/tools/blog"),
    page(TOOLS_URL, "/affiliate-disclosure", "yearly", 0.3, undefined, true),
  ];
  for (const g of TOOL_CATEGORY_GROUPS) {
    pages.push(page(TOOLS_URL, `/tools/category/${g.id}`, "weekly", 0.85, undefined, false, "tools", `/tools/category/${g.id}`));
  }
  // Business mini-apps that stayed on the tools host (not part of the 82 moved free tools).
  for (const route of ["/tools/proposal-generator", "/tools/qr-menu-generator", "/tools/expense-tracker", "/tools/task-tracker"]) {
    pages.push(page(TOOLS_URL, route, "weekly", 0.6, undefined, true));
  }
  for (const tool of TOOLS) {
    pages.push(page(TOOLS_URL, `/tools/${tool.id}`, "weekly", 0.85, undefined, true, "tools", `/tools/${tool.id}`));
  }
  for (const g of TOOLS_GUIDES) {
    pages.push(
      page(TOOLS_URL, `/tools/guides/${g.slug}`, "monthly", 0.7, undefined, true, "tools", `/tools/guides/${g.slug}`)
    );
  }
  for (const slug of [
    "chatgpt-vs-claude",
    "cursor-vs-github-copilot",
    "canva-vs-adobe-express",
    "zoho-invoice-vs-quickbooks",
    "notion-vs-asana",
  ]) {
    pages.push(
      page(TOOLS_URL, `/tools/compare/${slug}`, "monthly", 0.8, undefined, true, "tools", `/tools/compare/${slug}`)
    );
  }
  return pages;
}

function networkSitemap(): MetadataRoute.Sitemap {
  // ebenezerdigital.net = home of every free tool: /, /tools, /{category}, /tools/{slug} (English only).
  const net = (path: string, freq: MetadataRoute.Sitemap[number]["changeFrequency"], prio: number, lastModified?: Date) => ({
    url: `${NETWORK_URL}${path}`,
    lastModified: lastModified ?? new Date(),
    changeFrequency: freq,
    priority: prio,
  });
  const pages: MetadataRoute.Sitemap = [
    net("", "daily", 1),
    net("/tools", "daily", 0.95),
    ...FREE_CATEGORY_SLUGS.map((c) => net(`/${c}`, "weekly", 0.9)),
    ...FREE_TOOL_SLUGS.map((s) => net(`/tools/${s}`, "weekly", 0.85)),
    ...NET_ONLY_TOOL_SLUGS.map((s) => {
      const t = getLiveTools().find((x) => x.slug === s);
      return net(`/tools/${s}`, "weekly", 0.8, t ? new Date(t.updatedAt) : undefined);
    }),
    page(NETWORK_URL, "/developers", "weekly", 0.6, undefined, true),
    page(NETWORK_URL, "/resources", "weekly", 0.6, undefined, true),
    page(NETWORK_URL, "/guides", "weekly", 0.7, undefined, true),
    page(NETWORK_URL, "/finder", "weekly", 0.5, undefined, true),
    page(NETWORK_URL, "/about", "monthly", 0.4, undefined, true),
    page(NETWORK_URL, "/contact", "monthly", 0.4, undefined, true),
    page(NETWORK_URL, "/privacy", "yearly", 0.2, undefined, true),
    page(NETWORK_URL, "/terms", "yearly", 0.2, undefined, true),
    page(NETWORK_URL, "/affiliate-disclosure", "yearly", 0.2, undefined, true),
    page(NETWORK_URL, "/sitemap", "monthly", 0.3, undefined, true),
  ];
  for (const g of NETWORK_GUIDES) {
    pages.push(
      page(
        NETWORK_URL,
        `/guides/${g.slug}`,
        "monthly",
        0.7,
        new Date(g.updatedAt),
        true,
        "network",
        `/network/guides/${g.slug}`
      )
    );
  }
  return pages;
}

const SITEMAP_MEM_MS = 5 * 60 * 1000;
const sitemapMem = new Map<SiteKind, { at: number; pages: MetadataRoute.Sitemap }>();

export async function sitemapForKind(kind: SiteKind): Promise<MetadataRoute.Sitemap> {
  const hit = sitemapMem.get(kind);
  if (hit && Date.now() - hit.at < SITEMAP_MEM_MS) return hit.pages;

  let pages: MetadataRoute.Sitemap;
  if (kind === "info") pages = await infoSitemap();
  else if (kind === "journal") pages = await journalSitemap();
  else if (kind === "news") pages = await newsSitemap();
  else if (kind === "store") pages = storeSitemap();
  else if (kind === "products") pages = productsCatalogSitemap();
  else if (kind === "tools") pages = toolsSitemap();
  else if (kind === "ai") pages = await aiSitemap();
  else if (kind === "saas") pages = await saasSitemap();
  else if (kind === "discover") pages = await discoverSitemap();
  else if (kind === "network") pages = networkSitemap();
  else pages = await studioSitemap();

  // Do not append /sitemap.html — it duplicates /sitemap (canonical → /sitemap).
  sitemapMem.set(kind, { at: Date.now(), pages });
  return pages;
}
