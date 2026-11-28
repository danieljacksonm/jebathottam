/**
 * Automatic news → all chrome/target locales via Eben AI.
 * Chain: cache → IndicTrans2 (Indic) → NLLB (HF Space, non-Indic) → Mozhi/DuckDuckGo (non-Indic) → Ollama qwen (local gaps) → Groq (disabled unless enabled).
 *
 * Target locales default to CHROME_LOCALES minus en (UI-translated set).
 * Override: NEWS_AUTO_LOCALES=ta,hi,ml,...
 * Published/SEO index list is NOT expanded here (stays en/ta/hi).
 *
 * RAM-safe: single-flight queue, free-RAM gate, never parallel MT jobs.
 * Call sites:
 *  - on-first-request: scheduleNewsLocaleTranslate from applyNewsLocale
 *  - on-ingest: enqueueNewsLocalesAfterIngest after wire refresh
 *  - cron/CLI: scripts/translate-news-missing.ts
 */
import { buildLockHeld } from "@/lib/build-lock";
import { execSync } from "child_process";
import { CHROME_LOCALES } from "@/lib/i18n/site-chrome";
import { checkTranslation, flushTranslationCache, translateTexts } from "@/lib/translate";
import { EXTRA_LLM_NAMES } from "@/lib/translate/providers/extra";
import { INDICTRANS2_LANGS } from "@/lib/translate/languages";
import {
  getNewsLocaleOverlay,
  newsSourceHash,
  saveNewsLocaleOverlay,
  type NewsLocaleFields,
} from "@/lib/news-localize";

/** Default news overlay targets = chrome locales except English. */
export function newsAutoLocales(): string[] {
  const raw = process.env.NEWS_AUTO_LOCALES?.trim();
  if (raw) {
    return raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s && s !== "en");
  }
  return (CHROME_LOCALES as readonly string[]).filter((c) => c !== "en");
}

const MIN_AVAILABLE_MB = Number(process.env.NEWS_TRANSLATE_MIN_RAM_MB || 1200);
const GAP_MS = Number(process.env.NEWS_AUTO_GAP_MS || 800);
/** Providers: IndicTrans2 for Indic where supported; Groq fills non-Indic + gaps. */
// Ollama removed: slow on the VPS and often returns the wrong script. Cloud LLMs fall through on rate limits.
const AUTO_PROVIDERS = ["cache", "indictrans2", "gemini", "cohere", "gemini-lite", "openrouter", "groq", ...EXTRA_LLM_NAMES, "nllb", "mozhi"] as const;

/** SEO locales first: hi, ta, then other IndicTrans2 langs, then the rest (stable within a tier). */
export function sortLocalesByPriority(locales: string[]): string[] {
  const tier = (l: string) => (l === "hi" ? 0 : l === "ta" ? 1 : INDICTRANS2_LANGS.has(l) ? 2 : 3);
  return locales
    .map((l, i) => ({ l, i }))
    .sort((a, b) => tier(a.l) - tier(b.l) || a.i - b.i)
    .map((x) => x.l);
}

export type AutoTranslateArticle = {
  slug: string;
  title: string;
  dek: string;
  body: string[];
};

type Job = { article: AutoTranslateArticle; locales: string[] };

let chain: Promise<void> = Promise.resolve();
let pending = 0;
const inflightKeys = new Set<string>();

function availableRamMb(): number {
  try {
    const out = execSync("free -m", { encoding: "utf8" });
    const line = out.split("\n").find((l) => l.startsWith("Mem:"));
    if (!line) return 0;
    const parts = line.trim().split(/\s+/);
    return Number(parts[6] || parts[3] || 0);
  } catch {
    return 0;
  }
}

function jobKey(slug: string, locale: string) {
  return `${slug}::${locale}`;
}

function needsTranslate(article: AutoTranslateArticle, locale: string): boolean {
  const loc = locale.toLowerCase();
  if (!loc || loc === "en") return false;
  const en: NewsLocaleFields = {
    title: article.title,
    dek: article.dek,
    body: [...(article.body || [])],
  };
  if (!en.title || !en.dek) return false;
  const overlay = getNewsLocaleOverlay(article.slug, loc);
  if (!overlay) return true;
  // Overlays produced by the retired Ollama fallback are low quality: redo them with the cloud chain.
  if ((overlay as { provider?: string }).provider === "ollama") return true;
  const hash = newsSourceHash(en);
  return Boolean(overlay.sourceHash && overlay.sourceHash !== hash);
}

async function translateOne(
  article: AutoTranslateArticle,
  locale: string
): Promise<"saved" | "skipped" | "fallback"> {
  if (buildLockHeld()) {
    console.warn(`[news-auto] skip ${article.slug}→${locale}: next build holds ~/.build.lock`);
    return "skipped";
  }
  const ram = availableRamMb();
  if (ram > 0 && ram < MIN_AVAILABLE_MB) {
    console.warn(`[news-auto] skip ${article.slug}→${locale}: RAM ${ram} < ${MIN_AVAILABLE_MB}`);
    return "skipped";
  }

  const en: NewsLocaleFields = {
    title: article.title,
    dek: article.dek,
    body: article.body?.length ? [...article.body] : [article.dek],
  };
  const sourceHash = newsSourceHash(en);
  // Explainer blocks carry "## " / "- " / "1. " prefixes: translate the text only, restore after.
  const PREFIX = /^(#{2,3}\s+|[-*]\s+|\d+\.\s+)/;
  const prefixes = en.body.map((b) => (b.match(PREFIX) || [""])[0]);
  const bare = en.body.map((b, i) => b.slice(prefixes[i].length));
  const texts = [en.title, en.dek, ...bare];

  const result = await translateTexts({
    texts,
    src: "en",
    tgt: locale,
    format: "text",
    providers: [...AUTO_PROVIDERS],
  });

  const items = result.items;
  const anyFallback = items.some((i) => i.fallback);
  const provider =
    items.find((i) => i.provider === "indictrans2")?.provider ||
    items.find((i) => ["gemini", "cohere", "gemini-lite", "openrouter"].includes(i.provider))?.provider ||
    items.find((i) => i.provider === "nllb")?.provider ||
    items.find((i) => i.provider === "mozhi")?.provider ||
    items.find((i) => i.provider === "ollama")?.provider ||
    items.find((i) => i.provider === "groq")?.provider ||
    items.find((i) => i.provider === "cache")?.provider ||
    items[0]?.provider ||
    "fallback";

  const fields: NewsLocaleFields = {
    title: items[0]?.text ?? en.title,
    dek: items[1]?.text ?? en.dek,
    body: items.slice(2).map((i, idx) => i?.text ?? bare[idx]),
  };

  // Publish guard: never write looping / absurd MT to news overlays (fall back to English field).
  const guard = (src: string, out: string) => checkTranslation(src, out, locale, "text");
  if (guard(en.title, fields.title).length) fields.title = en.title;
  if (guard(en.dek, fields.dek).length) fields.dek = en.dek;
  fields.body = fields.body.map((b, idx) => {
    const pre = prefixes[idx] || "";
    const t = String(b || "").replace(PREFIX, "");
    return guard(bare[idx] || "", t).length ? en.body[idx] : `${pre}${t}`;
  });

  if (anyFallback && fields.title === en.title && fields.dek === en.dek) {
    const issues = items.flatMap((i) => i.issues).slice(0, 4).join("|") || "none";
    console.warn(`[news-auto] fallback not saved ${article.slug}→${locale} provider=${provider} issues=${issues}`);
    return "fallback";
  }

  saveNewsLocaleOverlay({
    slug: article.slug,
    locale,
    sourceLocale: "en",
    title: fields.title,
    dek: fields.dek,
    body: fields.body,
    provider,
    at: Date.now(),
    sourceHash,
  });
  console.log(`[news-auto] saved ${article.slug}→${locale} provider=${provider} ms=${result.ms}`);
  return "saved";
}

async function runJob(job: Job) {
  for (const locale of sortLocalesByPriority(job.locales)) {
    const key = jobKey(job.article.slug, locale);
    try {
      if (!needsTranslate(job.article, locale)) continue;
      await translateOne(job.article, locale);
      if (GAP_MS > 0) await new Promise((r) => setTimeout(r, GAP_MS));
    } catch (e) {
      console.error(`[news-auto] failed ${key}:`, (e as Error).message);
    } finally {
      inflightKeys.delete(key);
    }
  }
  try {
    flushTranslationCache();
  } catch {
    /* ignore */
  }
}

/**
 * Non-blocking: enqueue missing locale overlays for one article.
 * Safe on request path — returns immediately; work is serialized.
 */
export function scheduleNewsLocaleTranslate(
  article: AutoTranslateArticle,
  locale?: string | null
): void {
  if (process.env.NEWS_AUTO_TRANSLATE === "0") return;
  const allowed = new Set(newsAutoLocales());
  const locales = locale
    ? [locale.toLowerCase()].filter((l) => l && l !== "en" && allowed.has(l))
    : Array.from(allowed);
  const needed = locales.filter((l) => {
    const key = jobKey(article.slug, l);
    if (inflightKeys.has(key)) return false;
    if (!needsTranslate(article, l)) return false;
    inflightKeys.add(key);
    return true;
  });
  if (!needed.length) return;

  pending++;
  const job: Job = { article, locales: sortLocalesByPriority(needed) };
  chain = chain
    .then(() => runJob(job))
    .catch((e) => console.error("[news-auto] queue error:", (e as Error).message))
    .finally(() => {
      pending--;
    });
}

/** After wire ingest: enqueue items for all auto locales. */
export function enqueueNewsLocalesAfterIngest(
  items: AutoTranslateArticle[],
  opts?: { limit?: number }
): { queued: number; pending: number } {
  if (process.env.NEWS_AUTO_TRANSLATE === "0") return { queued: 0, pending };
  const limit = opts?.limit ?? Number(process.env.NEWS_AUTO_INGEST_LIMIT || 40);
  let queued = 0;
  for (const item of items.slice(0, limit)) {
    if (!item?.slug || !item.title) continue;
    const before = inflightKeys.size;
    scheduleNewsLocaleTranslate(item);
    if (inflightKeys.size > before) queued++;
  }
  return { queued, pending };
}

export async function drainNewsAutoTranslateQueue(): Promise<void> {
  await chain;
}

export function newsAutoTranslatePending(): number {
  return pending;
}

export function missingNewsLocales(
  article: AutoTranslateArticle,
  locales = newsAutoLocales()
): string[] {
  return locales.filter((l) => needsTranslate(article, l));
}
