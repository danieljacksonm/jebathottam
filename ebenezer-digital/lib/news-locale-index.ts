/**
 * Per-story indexing gate for translated News pages.
 * A /{locale}/{category}/{slug} page is indexable (self-canonical, in hreflang + sitemaps) only when:
 *  - the locale is open in NEWS_INDEXABLE_LOCALES, and
 *  - a fresh overlay exists (sourceHash matches current English), and
 *  - the overlay passes cheap quality checks (script, English leftovers, gaps, repetition, length).
 * Otherwise the page stays published but noindex with an English canonical.
 */
import { getNewsLocaleOverlay, newsSourceHash } from "@/lib/news-localize";
import { NEWS_INDEXABLE_LOCALES, isNewsIndexableLocale } from "@/lib/news-index-locales";
import { NEWS_URL } from "@/lib/site-url";
import { newsPublicPath } from "@/lib/news-url";

type Story = { slug: string; region: string; title: string; dek: string; body: string[] };

const SCRIPT: Record<string, RegExp> = {
  hi: /[\u0900-\u097F]/, mr: /[\u0900-\u097F]/, ta: /[\u0B80-\u0BFF]/, te: /[\u0C00-\u0C7F]/,
  kn: /[\u0C80-\u0CFF]/, ml: /[\u0D00-\u0D7F]/, bn: /[\u0980-\u09FF]/, gu: /[\u0A80-\u0AFF]/,
  pa: /[\u0A00-\u0A7F]/, ur: /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFEFF]/,
  ar: /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFEFF]/, ru: /[\u0400-\u04FF]/,
  ja: /[\u3040-\u30FF\u4E00-\u9FFF]/, zh: /[\u4E00-\u9FFF]/, ko: /[\uAC00-\uD7AF\u1100-\u11FF]/,
};
const LATIN = /[A-Za-z\u00C0-\u024F]/;
// RegExp constructor: the tsconfig has no ES2018 target, so no /u literals.
const LETTER = new RegExp("\\p{L}", "u");
// Former LOOP regex replaced by hasLoop() below (catastrophic backtracking).
const LATIN_LOCALES = new Set(["es", "fr", "pt", "id", "tr", "de", "it", "nl"]);
const EN_STOP = new Set(
  "the and of to in is that for with was on as by are from this have has will be it its at an which their they said".split(" ")
);

/**
 * Linear-time version of LOOP.test(): is some 6-60 char unit repeated 4+ times in a row?
 * The regex backtracks catastrophically (~40 ms per 800-char story; x stories x 17 locales it
 * pinned the event loop for minutes after every restart, so sitemaps and pages timed out).
 */
function hasLoop(text: string): boolean {
  const n = text.length;
  for (let p = 6; p <= 60 && p * 4 <= n; p++) {
    let run = 0;
    for (let i = 0; i + p < n; i++) {
      if (text.charCodeAt(i) === text.charCodeAt(i + p)) {
        if (++run >= 3 * p) return true;
      } else run = 0;
    }
  }
  return false;
}

function repeats(text: string): boolean {
  if (hasLoop(text)) return true;
  const w = text.split(/\s+/).filter(Boolean);
  if (w.length < 8) return false;
  for (const n of [2, 3, 4]) {
    const counts = new Map<string, number>();
    let max = 0;
    for (let i = 0; i + n <= w.length; i++) {
      const g = w.slice(i, i + n).join(" ");
      const c = (counts.get(g) || 0) + 1;
      counts.set(g, c);
      if (c > max) max = c;
    }
    if (max >= 4 && max * n > w.length * 0.3) return true;
  }
  return false;
}

/** Pure quality check for one translated story (exported for scripts/tests). */
export function newsOverlayLooksGood(
  locale: string,
  en: { title: string; dek: string; body: string[] },
  tr: { title: string; dek: string; body: string[] }
): boolean {
  const title = (tr.title || "").trim();
  if (!title || title.length > en.title.length * 3 + 40) return false;
  if (title.toLowerCase() === en.title.trim().toLowerCase()) return false;
  // NLLB drops quoted words and leaves double-space gaps.
  if (/\S {2,}\S/.test(`${title} ${tr.dek || ""}`)) return false;
  const text = [title, tr.dek || "", ...(tr.body || [])].join(" ");
  const enText = [en.title, en.dek, ...en.body].join(" ");
  const letters = Array.from(text).filter((c) => LETTER.test(c));
  if (!letters.length) return false;
  const script = SCRIPT[locale];
  if (script) {
    const inScript = letters.filter((c) => script.test(c)).length / letters.length;
    const latin = letters.filter((c) => LATIN.test(c)).length / letters.length;
    if (inScript < 0.6 || latin > 0.25) return false;
    if (1 - inScript - latin > 0.02) return false; // other-script leaks
  } else if (LATIN_LOCALES.has(locale)) {
    const latin = letters.filter((c) => LATIN.test(c)).length / letters.length;
    if (latin < 0.98) return false;
    const words = text.toLowerCase().match(/[a-z]+/g) || [];
    const stop = words.filter((x) => EN_STOP.has(x)).length;
    if (words.length && stop / words.length > 0.12) return false;
  } else {
    return false;
  }
  if (repeats(text) || repeats(title)) return false;
  const ratio = text.length / Math.max(1, enText.length);
  if (ratio < 0.5 || ratio > 2.6) return false;
  return true;
}

const memo = new Map<string, boolean>();
// Negatives are re-checked at most every 10 min (the quality gate is CPU-heavy on long bodies).
const NEG_TTL_MS = 10 * 60 * 1000;
const negMemo = new Map<string, number>();

// newsSourceHash walks the whole story body. Sitemaps call this ~300x per story (17 locale
// sitemaps x 17 hreflang checks), which blocked the event loop for 20-90 s. Memoise per story
// version: slug + title + body shape changes whenever the English text is edited.
const hashMemo = new Map<string, string>();
function storyHash(story: Story): string {
  let len = 0;
  for (const p of story.body || []) len += (p || "").length;
  const k = `${story.slug}|${story.title}|${(story.dek || "").length}|${(story.body || []).length}|${len}`;
  let h = hashMemo.get(k);
  if (!h) {
    h = newsSourceHash({ title: story.title, dek: story.dek, body: story.body });
    if (hashMemo.size > 20000) hashMemo.clear();
    hashMemo.set(k, h);
  }
  return h;
}

/** Is /{locale}/… of this story indexable? (English always true.) */
export function newsLocaleIndexable(story: Story, locale: string): boolean {
  const loc = (locale || "en").toLowerCase();
  if (loc === "en") return true;
  if (!isNewsIndexableLocale(loc)) return false;
  const hash = storyHash(story);
  const key = `${story.slug}|${loc}|${hash}`;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const negAt = negMemo.get(key);
  if (negAt !== undefined && Date.now() - negAt < NEG_TTL_MS) return false;
  const o = getNewsLocaleOverlay(story.slug, loc);
  const ok = !!o && (!o.sourceHash || o.sourceHash === hash) && newsOverlayLooksGood(loc, story, o);
  // Only cache positives forever; negatives may become good after re-translation.
  if (ok) {
    if (memo.size > 20000) memo.clear();
    memo.set(key, true);
  } else {
    if (negMemo.size > 50000) negMemo.clear();
    negMemo.set(key, Date.now());
  }
  return ok;
}

/** Indexable non-English locales for a story. */
export function newsIndexableLocalesFor(story: Story): string[] {
  return NEWS_INDEXABLE_LOCALES.filter((l) => newsLocaleIndexable(story, l));
}

export function newsLocaleUrl(region: string, slug: string, locale: string): string {
  const base = NEWS_URL.replace(/\/$/, "");
  const path = newsPublicPath(region, slug);
  return locale === "en" ? `${base}${path}` : `${base}/${locale}${path}`;
}

/** Full hreflang cluster (en + x-default + passing locales). */
export function newsHreflang(story: Story): Record<string, string> {
  const en = newsLocaleUrl(story.region, story.slug, "en");
  const out: Record<string, string> = { en };
  for (const l of newsIndexableLocalesFor(story)) out[l] = newsLocaleUrl(story.region, story.slug, l);
  out["x-default"] = en;
  return out;
}

/** Translated title for a story in a locale (null when the gate fails). */
export function newsIndexableTitle(story: Story, locale: string): string | null {
  if (!newsLocaleIndexable(story, locale)) return null;
  return getNewsLocaleOverlay(story.slug, locale)?.title || null;
}

export type NewsSitemapRow = { loc: string; lang: string; title: string; publishedAt: string };

/** Google News rows: English URL + every passing translated URL (title in that language). */
export function newsGoogleNewsRows(
  items: Array<Story & { publishedAt: string }>
): NewsSitemapRow[] {
  const rows: NewsSitemapRow[] = [];
  for (const n of items) {
    rows.push({ loc: newsLocaleUrl(n.region, n.slug, "en"), lang: "en", title: n.title, publishedAt: n.publishedAt });
    for (const l of NEWS_INDEXABLE_LOCALES) {
      const t = newsIndexableTitle(n, l);
      if (t) rows.push({ loc: newsLocaleUrl(n.region, n.slug, l), lang: l, title: t, publishedAt: n.publishedAt });
    }
  }
  return rows;
}
