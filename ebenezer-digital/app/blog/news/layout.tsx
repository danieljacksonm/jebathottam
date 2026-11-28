import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { NewsChrome } from "./components/NewsChrome";
import { JOURNAL_URL, NEWS_URL, pageMetadata, type SeoLocale } from "@/lib/site-url";
import { isSeoLocaleCode } from "@/lib/i18n/seo-locales";
import { listPublicNewsForHome, latestNewsPublishedAt } from "@/lib/news-service";
import { applyNewsLocaleList } from "@/lib/news-localize";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const raw = (headers().get("x-eben-locale") || "en").toLowerCase();
  const locale = (isSeoLocaleCode(raw) ? raw : "en") as SeoLocale;
  const base = pageMetadata({
    title: "Ebenezer News | What is happening now",
    description:
      "Ebenezer News — technology, AI and digital world news. Fast enough for breaking news. Clear enough to trust.",
    path: "/blog/news",
    locale,
  });
  return {
    ...base,
    other: { google: "notranslate", "cuelinks-verification": "VERIFY-CL-K9A8JSDX" },
    alternates: {
      ...base.alternates,
      types: {
        "application/rss+xml": [{ url: `${NEWS_URL}/api/news/rss`, title: "Ebenezer World News RSS" }],
        "application/xml": [{ url: `${NEWS_URL}/api/news/sitemap`, title: "Ebenezer World News Sitemap" }],
      },
    },
  };
}

export default async function NewsLayout({ children }: { children: ReactNode }) {
  // Article surfaces must not trigger a full list into client chrome.
  const surface = (headers().get("x-eben-news-surface") || "home").toLowerCase();
  const locale = (headers().get("x-eben-locale") || "en").toLowerCase();
  let initialArticles: Awaited<ReturnType<typeof listPublicNewsForHome>> = [];
  if (surface === "home") {
    try {
      initialArticles = applyNewsLocaleList(await listPublicNewsForHome(), locale);
    } catch {
      /* wire can fail — client will retry */
    }
  }
  const initialUpdatedAt = latestNewsPublishedAt(initialArticles);

  const newsOrg = {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: "Ebenezer News",
    url: NEWS_URL,
    logo: `${NEWS_URL}/brand/eben-mark.svg`,
    sameAs: [JOURNAL_URL, NEWS_URL],
    publishingPrinciples: `${NEWS_URL}/newsroom/editorial-policy`,
    correctionsPolicy: `${NEWS_URL}/newsroom/editorial-policy`,
    ethicsPolicy: `${NEWS_URL}/newsroom/editorial-policy`,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "newsroom",
      url: `${NEWS_URL}/newsroom/contact`,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(newsOrg) }} />
      <NewsChrome initialArticles={initialArticles} initialUpdatedAt={initialUpdatedAt}>
        {children}
      </NewsChrome>
    </>
  );
}
