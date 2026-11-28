import type { SeoLocale } from "./seo-locales";
import { isSeoLocaleCode } from "./seo-locales";

/**
 * Central multilingual config.
 * Only locales with real, curated translation bundles are published.
 * Do not add a locale here until its data/i18n/messages/{code}.json is complete
 * and free of machine-translation API error strings.
 */
export type LocaleMeta = {
  code: SeoLocale;
  name: string;
  nativeName: string;
  htmlLang: string;
  ogLocale: string;
  dir: "ltr" | "rtl";
};

/** Locales that may appear in URLs, hreflang, sitemap, and the language switcher. */
export const PUBLISHED_LOCALES = ["en", "ta", "hi", "ml", "te", "kn", "ar", "fr", "de", "es"] as const satisfies readonly SeoLocale[];

export type PublishedLocale = (typeof PUBLISHED_LOCALES)[number];

export const LOCALE_META: Record<PublishedLocale, LocaleMeta> = {
  en: {
    code: "en",
    name: "English",
    nativeName: "English",
    htmlLang: "en",
    ogLocale: "en_US",
    dir: "ltr",
  },
  ta: {
    code: "ta",
    name: "Tamil",
    nativeName: "தமிழ்",
    htmlLang: "ta",
    ogLocale: "ta_IN",
    dir: "ltr",
  },
  hi: {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    htmlLang: "hi",
    ogLocale: "hi_IN",
    dir: "ltr",
  },
  ml: {
    code: "ml",
    name: "Malayalam",
    nativeName: "മലയാളം",
    htmlLang: "ml",
    ogLocale: "ml_IN",
    dir: "ltr",
  },
  te: {
    code: "te",
    name: "Telugu",
    nativeName: "తెలుగు",
    htmlLang: "te",
    ogLocale: "te_IN",
    dir: "ltr",
  },
  kn: {
    code: "kn",
    name: "Kannada",
    nativeName: "ಕನ್ನಡ",
    htmlLang: "kn",
    ogLocale: "kn_IN",
    dir: "ltr",
  },
  ar: {
    code: "ar",
    name: "Arabic",
    nativeName: "العربية",
    htmlLang: "ar",
    ogLocale: "ar_AE",
    dir: "rtl",
  },
  fr: {
    code: "fr",
    name: "French",
    nativeName: "Français",
    htmlLang: "fr",
    ogLocale: "fr_FR",
    dir: "ltr",
  },
  de: {
    code: "de",
    name: "German",
    nativeName: "Deutsch",
    htmlLang: "de",
    ogLocale: "de_DE",
    dir: "ltr",
  },
  es: {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    htmlLang: "es",
    ogLocale: "es_ES",
    dir: "ltr",
  },
};

export function isPublishedLocaleCode(code: string): code is PublishedLocale {
  return (PUBLISHED_LOCALES as readonly string[]).includes(code);
}

export function assertSeoOrPublished(code: string): SeoLocale | null {
  if (!isSeoLocaleCode(code)) return null;
  return code;
}

/** Detect poisoned machine-translation API dumps (never render these). */
export function isCorruptTranslationText(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const v = value.toUpperCase();
  return (
    v.includes("MYMEMORY WARNING") ||
    v.includes("AVAILABLE FREE TRANSLATIONS") ||
    v.includes("QUERY LENGTH LIMIT") ||
    v.includes("PLEASE USE POST")
  );
}
