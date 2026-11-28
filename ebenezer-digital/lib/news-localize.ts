/**
 * News locale overlays for dynamic English news → ta/hi (and other Indic).
 * Prefer file store under data/translate-cache/news (same tree as MT memory).
 * No LocalizedContent / DB migrate required for news.
 *
 * Overlays from sample/auto queue (cache→IndicTrans2→Groq) or cron missing-fill.
 * Render: apply when available; missing/stale schedules auto-translate and keeps English until ready.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "fs";
import { join } from "path";

import { scheduleNewsLocaleTranslate } from "@/lib/news-auto-translate";

export type NewsLocaleFields = {
  title: string;
  dek: string;
  body: string[];
};

export type NewsLocaleOverlay = NewsLocaleFields & {
  slug: string;
  locale: string;
  sourceLocale: "en";
  provider: string;
  at: number;
  /** Source English fingerprint — skip stale overlays when English changed. */
  sourceHash: string;
};

const ROOT = process.env.NEWS_LOCALE_CACHE_DIR || join(process.cwd(), "data", "translate-cache", "news");

function dirFor(locale: string) {
  return join(ROOT, locale.toLowerCase());
}

function fileFor(locale: string, slug: string) {
  const safe = slug.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
  return join(dirFor(locale), `${safe}.json`);
}

/** Stable hash of English fields so we can detect stale overlays. */
export function newsSourceHash(fields: NewsLocaleFields): string {
  const payload = `${fields.title}\u0000${fields.dek}\u0000${fields.body.join("\u0001")}`;
  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function getNewsLocaleOverlay(slug: string, locale: string): NewsLocaleOverlay | null {
  const loc = locale.toLowerCase();
  if (!loc || loc === "en") return null;
  try {
    const path = fileFor(loc, slug);
    if (!existsSync(path)) return null;
    const raw = JSON.parse(readFileSync(path, "utf8")) as NewsLocaleOverlay;
    if (!raw?.title || !Array.isArray(raw.body)) return null;
    return raw;
  } catch {
    return null;
  }
}

export function saveNewsLocaleOverlay(overlay: NewsLocaleOverlay): string {
  const loc = overlay.locale.toLowerCase();
  mkdirSync(dirFor(loc), { recursive: true });
  const path = fileFor(loc, overlay.slug);
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(overlay, null, 2));
  renameSync(tmp, path);
  return path;
}

export function listNewsLocaleSlugs(locale: string): string[] {
  const dir = dirFor(locale);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

type Localizable = {
  slug: string;
  title: string;
  dek: string;
  body: string[];
  seoTitle?: string;
  seoDescription?: string;
};

/**
 * Apply a validated overlay when present and still matching English source.
 * Missing / stale → return English unchanged (caller keeps fallback).
 */
export function applyNewsLocale<T extends Localizable>(
  article: T,
  locale: string | null | undefined,
  opts?: { schedule?: boolean }
): T {
  const loc = (locale || "en").toLowerCase();
  if (!loc || loc === "en") return article;
  const overlay = getNewsLocaleOverlay(article.slug, loc);
  const hash = newsSourceHash({ title: article.title, dek: article.dek, body: article.body });
  if (!overlay || (overlay.sourceHash && overlay.sourceHash !== hash)) {
    // Missing/stale: queue auto-translate (non-blocking). English until overlay ready.
    // List endpoints pass schedule:false so a 100-item poll cannot start a backfill.
    if (opts?.schedule !== false) {
      scheduleNewsLocaleTranslate(
        { slug: article.slug, title: article.title, dek: article.dek, body: article.body },
        loc
      );
    }
    return article;
  }
  return {
    ...article,
    title: overlay.title,
    dek: overlay.dek,
    body: overlay.body.length ? overlay.body : article.body,
    seoTitle: article.seoTitle ? overlay.title : article.seoTitle,
    seoDescription: article.seoDescription ? overlay.dek : article.seoDescription,
  };
}

export function applyNewsLocaleList<T extends Localizable>(
  items: T[],
  locale: string | null | undefined,
  opts?: { schedule?: boolean }
): T[] {
  const loc = (locale || "en").toLowerCase();
  if (!loc || loc === "en") return items;
  return items.map((a) => applyNewsLocale(a, loc, opts));
}
