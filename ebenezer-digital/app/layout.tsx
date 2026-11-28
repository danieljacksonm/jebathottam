import type { Metadata } from "next";
import { headers } from "next/headers";
import { Syne, DM_Sans, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import pageUiOverlay from "@/data/i18n/page-ui.json";
import { getHostPages } from "@/lib/i18n/host-pages";
import "./studio/studio.css";
import SiteChrome from "./studio/SiteChrome";
import { db } from "@/lib/db";
import GlobalStyles from "./components/GlobalStyles";
import { Analytics } from "@/components/Analytics";
import { TrackingScripts } from "@/components/TrackingScripts";
import { RootJsonLd } from "@/components/RootJsonLd";
import { SiteKindProvider } from "@/components/SiteKindProvider";
import { rootMetadataForKind, siteKindFromHost, type SiteKind } from "@/lib/site-url";
import { loadMessages } from "@/lib/i18n/load-messages";
import CuelinksWidget from "@/components/affiliate/CuelinksWidget";

/** Ebenezer-owned hosts that load the Cuelinks widget (never client sites; studio only via /blog layout). */
const CUELINKS_KINDS = new Set<string>(["products", "discover", "tools", "network", "info", "journal", "store"]);
import { isPublishedLocale } from "@/lib/i18n/published-locales";

const syne = Syne({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  variable: "--font-syne",
  // Display only — keep payload tiny for LCP (hero H1).
  weight: ["700", "800"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  variable: "--font-dm-sans",
  weight: ["400", "600"],
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  variable: "--font-serif",
  weight: ["400", "600"],
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const h = headers();
  const kind = siteKindFromHost(h.get("x-forwarded-host") || h.get("host"));
  const locale = (h.get("x-eben-locale") || "en") as import("@/lib/site-url").SeoLocale;
  const baseRaw = rootMetadataForKind(kind);
  const base: Metadata = { ...baseRaw, other: { ...((baseRaw.other || {}) as Record<string, string>), "impact-site-verification": "7e3e220f-557f-440e-84be-525206e8b879", "cuelinks-verification": "VERIFY-CL-K9A8JSDX" } };
  const unpublishedRobots = !isPublishedLocale(locale)
    ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } as const }
    : {};
  if (kind !== "studio") {
    return { ...base, ...unpublishedRobots };
  }

  const messages = loadMessages(locale);
  return {
    ...base,
    ...unpublishedRobots,
    title: messages.home.metaTitle,
    description: messages.home.metaDescription,
    openGraph: {
      ...base.openGraph,
      title: messages.home.metaTitle,
      description: messages.home.metaDescription,
      locale: locale === "ta" ? "ta_IN" : locale === "hi" ? "hi_IN" : "en_US",
    },
    twitter: {
      ...base.twitter,
      title: messages.home.metaTitle,
      description: messages.home.metaDescription,
    },
  };
}

let _settingsCache: { at: number; value: { siteName?: string; siteDescription?: string; socialLinks?: Record<string, string> } | undefined } | null = null;
const SETTINGS_TTL_MS = 60_000;

async function getCachedFooterSettings() {
  const now = Date.now();
  if (_settingsCache && now - _settingsCache.at < SETTINGS_TTL_MS) return _settingsCache.value;
  try {
    const s = (await db.getSettings()) as unknown as Record<string, unknown>;
    const value = {
      siteName: (s.siteName as string) || undefined,
      siteDescription: (s.siteDescription as string) || undefined,
      socialLinks: (s.socialLinks as Record<string, string>) || {},
    };
    _settingsCache = { at: now, value };
    return value;
  } catch {
    _settingsCache = { at: now, value: undefined };
    return undefined;
  }
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const h = headers();
  const kindHeader = h.get("x-eben-site-kind") as SiteKind | null;
  const siteKind = kindHeader || siteKindFromHost(h.get("x-forwarded-host") || h.get("host"));
  const locale = h.get("x-eben-locale") || "en";
  const footerSettings = siteKind === "studio" ? await getCachedFooterSettings() : undefined;
  const dir = locale === "ar" || locale === "he" || locale === "fa" || locale === "ur" ? "rtl" : "ltr";

  return (
    <html lang={locale} dir={dir} className={`${syne.variable} ${dmSans.variable} ${sourceSerif.variable}`}>
      <head>
        <meta name="impact-site-verification" {...({ value: "7e3e220f-557f-440e-84be-525206e8b879" } as Record<string, string>)} />
        <meta name="theme-color" content="#10b981" />
        <meta httpEquiv="content-language" content={locale} />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.__EBEN_PAGE_UI__=${JSON.stringify(
              locale in pageUiOverlay ? { [locale]: (pageUiOverlay as Record<string, unknown>)[locale] } : {}
            ).replace(/</g, "\\u003c")};window.__EBEN_HOST_PAGES__=${JSON.stringify(
              locale === "en" ? {} : { [locale]: getHostPages(locale) }
            ).replace(/</g, "\\u003c")};`,
          }}
        />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt" />
      </head>
      <body className="font-sans min-h-screen bg-[#070708] text-white antialiased overflow-x-hidden">
        <SiteKindProvider kind={siteKind}>
          <RootJsonLd />
          <Analytics />
          <TrackingScripts />
          <SiteChrome siteKind={siteKind} footerSettings={footerSettings}>{children}</SiteChrome>
          <GlobalStyles />
          {CUELINKS_KINDS.has(siteKind) ? <CuelinksWidget /> : null}
        </SiteKindProvider>
      </body>
    </html>
  );
}
