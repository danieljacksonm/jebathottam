import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { originForKind, requestHostFromHeaders, siteKindFromHost } from "@/lib/site-url";

/** AI crawlers explicitly allowed (in addition to *). */
/** SEO-tool crawlers that only add load (no search traffic): blocked everywhere. */
const BLOCKED_AGENTS = ["SemrushBot", "AhrefsBot", "MJ12bot", "DotBot"];

const AI_AGENTS = [
  // Search engines
  "Googlebot",
  "Bingbot",
  "Applebot",
  // OpenAI (training, ChatGPT search, user-initiated browsing)
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  // Anthropic
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Claude-Web",
  "anthropic-ai",
  // Gemini / AI Overviews, Perplexity, Apple Intelligence
  "Google-Extended",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot-Extended",
  // Common Crawl (used by many AI corpora)
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  const kind = siteKindFromHost(requestHostFromHeaders(headers()));
  const base = originForKind(kind);

  const sitemaps =
    kind === "news"
      ? [`${base}/sitemap.xml`, `${base}/api/news/sitemap`]
      : [`${base}/sitemap.xml`];

  const sharedDisallow = [
    "/admin/",
    "/api/admin/",
    "/api/auth/",
    "/login",
    "/register",
    "/app",
    "/products/checkout",
    "/products/account",
    "/info/search",
    "/search",
  ];

  // News APIs are owned by the News host — other properties should not advertise them.
  const sharedAllow =
    kind === "news"
      ? [
          "/",
          "/llms.txt",
          "/llms-full.txt",
          "/sitemap.html",
          "/sitemaps/",
          "/api/blog/rss",
          "/api/news/rss",
          "/api/news/ical",
          "/api/news/sitemap",
          "/api/news/sitemap/",
        ]
      : ["/", "/llms.txt", "/llms-full.txt", "/sitemap.html", "/sitemaps/", "/api/blog/rss"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: sharedAllow,
        disallow: sharedDisallow,
      },
      ...AI_AGENTS.map((userAgent) => ({
        userAgent,
        allow: sharedAllow,
        disallow: sharedDisallow,
      })),
      ...BLOCKED_AGENTS.map((userAgent) => ({ userAgent, disallow: "/" })),
    ],
    sitemap: sitemaps.length === 1 ? sitemaps[0] : sitemaps,
    host: base.replace(/^https:\/\//, ""),
  };
}
