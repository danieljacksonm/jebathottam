import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { pageMetadata, type SeoLocale } from "@/lib/site-url";
import { isSeoLocaleCode } from "@/lib/i18n/seo-locales";
import { BlogShell } from "./BlogShell";
import CuelinksWidget from "@/components/affiliate/CuelinksWidget";

export async function generateMetadata(): Promise<Metadata> {
  if (headers().get("x-eben-site-kind") === "news") return {};
  const raw = (headers().get("x-eben-locale") || "en").toLowerCase();
  const locale = (isSeoLocaleCode(raw) ? raw : "en") as SeoLocale;
  const base = pageMetadata({
    title: "Ebenezer Journal | Deep guides and digital insight",
    description:
      "Deep guides, technology analysis, and practical tutorials from Ebenezer Digital — written for professionals.",
    path: "/blog",
    locale,
  });
  return {
    ...base,
    other: { google: "notranslate", "cuelinks-verification": "VERIFY-CL-K9A8JSDX" },
    openGraph: {
      ...base.openGraph,
      title: "Ebenezer Journal",
      description: "Deep guides and digital insight for professionals.",
    },
    alternates: {
      ...base.alternates,
      types: {
        "application/rss+xml": [{ url: "/api/blog/rss", title: "Ebenezer Journal RSS" }],
      },
    },
  };
}

export default function BlogLayout({ children }: { children: ReactNode }) {
  // News host rewrites "/" and "/ta" to /blog/news, so the browser pathname
  // does not start with /blog/news. Site kind is the reliable signal.
  const kind = headers().get("x-eben-site-kind");
  if (kind === "news") return <>{children}</>;
  // Main .com blogs (studio host): load Cuelinks here; other hosts get it from the root layout.
  return (
    <>
      <BlogShell>{children}</BlogShell>
      {kind === "studio" || !kind ? <CuelinksWidget /> : null}
    </>
  );
}
