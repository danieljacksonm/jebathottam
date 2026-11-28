import { readFileSync, statSync } from "fs";
import path from "path";
import type { Metadata } from "next";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { getPublishedLocales } from "@/lib/i18n/published-locales";
import { NETWORK_URL } from "@/lib/site-url";
import { isNxLocale, makeT, nxHref, type NxDict, type NxT } from "./i18n";
import { X_HANDLE } from "@/lib/social-profiles";

const DIR = path.join(process.cwd(), "data", "i18n", "network-ui");
const cache = new Map<string, { mtime: number; dict: NxDict }>();
let clientKeys: { mtime: number; keys: Set<string> } | null = null;

/** Locale pack, re-read when the file changes (translations land without a rebuild). */
export function getNxDict(locale: string): NxDict {
  if (!locale || locale === "en" || !isNxLocale(locale)) return {};
  const file = path.join(DIR, `${locale}.json`);
  try {
    const mtime = statSync(file).mtimeMs;
    const hit = cache.get(locale);
    if (hit && hit.mtime === mtime) return hit.dict;
    const dict = JSON.parse(readFileSync(file, "utf8")) as NxDict;
    cache.set(locale, { mtime, dict });
    return dict;
  } catch {
    return {};
  }
}

function getClientKeys(): Set<string> {
  const file = path.join(DIR, "en.json");
  try {
    const mtime = statSync(file).mtimeMs;
    if (clientKeys && clientKeys.mtime === mtime) return clientKeys.keys;
    const en = JSON.parse(readFileSync(file, "utf8")) as { client?: string[] };
    clientKeys = { mtime, keys: new Set(en.client || []) };
    return clientKeys.keys;
  } catch {
    return new Set();
  }
}

/** Only the strings client components render — keeps the RSC payload small. */
export function getNxClientDict(locale: string): NxDict {
  const dict = getNxDict(locale);
  const keys = getClientKeys();
  const out: NxDict = {};
  for (const k of Object.keys(dict)) if (keys.has(k)) out[k] = dict[k];
  return out;
}

export function getNx(): { locale: string; t: NxT; href: (p: string) => string } {
  const raw = resolveRequestLocale();
  const locale = isNxLocale(raw) ? raw : "en";
  const t = makeT(getNxDict(locale));
  return { locale, t, href: (p: string) => nxHref(p, locale) };
}

/**
 * Page metadata for .net: self-canonical per locale, hreflang only for published locales
 * (en/ta/hi), noindex for the other chrome locales — same policy as the other hosts.
 */
export function nxMetadata({
  internalPath,
  title,
  description,
  absoluteTitle = false,
}: {
  internalPath: string;
  title: string;
  description: string;
  absoluteTitle?: boolean;
}): Metadata {
  const { locale } = getNx();
  const published = getPublishedLocales() as readonly string[];
  const url = (loc: string) => {
    const p = nxHref(internalPath, loc);
    return `${NETWORK_URL}${p === "/" ? "" : p}`;
  };
  const languages: Record<string, string> = {};
  for (const loc of published) if (isNxLocale(loc)) languages[loc] = url(loc);
  languages["x-default"] = url("en");
  const index = published.includes(locale);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url(locale), languages },
    openGraph: {
      title,
      description,
      url: url(locale),
      siteName: "Ebenezer Digital Network",
      type: "website",
      images: [{ url: `${NETWORK_URL}/og-image.jpg`, width: 1200, height: 630, alt: "Ebenezer Digital Network" }],
    },
    twitter: { card: "summary_large_image", site: X_HANDLE, title, description, images: [`${NETWORK_URL}/og-image.jpg`] },
    robots: index
      ? { index: true, follow: true }
      : { index: false, follow: true, googleBot: { index: false, follow: true } },
  };
}
