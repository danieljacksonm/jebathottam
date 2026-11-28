/**
 * News locales that Google may index (story pages, hreflang, locale + Google News sitemaps).
 * Edge-safe (no fs) so middleware can import it.
 *
 * Opening a language = add its code here after a quality check of its overlays
 * (data/translate-cache/news/{code}). Each story is still gated individually by
 * lib/news-locale-index.ts, so a bad translation stays noindex even in an open locale.
 *
 * Quality check 9 Oct 2026 — kept OUT (noindex) until re-translated: de, ja, ko, zh
 * (NLLB drops quoted words, leaves English/other-script fragments, invents names).
 */
export const NEWS_INDEXABLE_LOCALES = [
  "ta", "hi", "mr", "bn", "gu", "kn", "ml", "pa", "te", "ur",
  "es", "fr", "pt", "id", "tr", "ar", "ru",
] as const;

const SET = new Set<string>(NEWS_INDEXABLE_LOCALES);

export function isNewsIndexableLocale(locale: string | null | undefined): boolean {
  return !!locale && SET.has(locale.toLowerCase());
}
