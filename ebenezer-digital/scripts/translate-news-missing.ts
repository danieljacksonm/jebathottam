/**
 * Fill missing news locale overlays for all chrome/target locales.
 * Uses Eben AI: cache → IndicTrans2 → NLLB → Mozhi → Ollama. Newest articles first. RAM-safe serialized queue.
 *
 *   npx tsx scripts/translate-news-missing.ts
 *   npx tsx scripts/translate-news-missing.ts --limit=20 --locales=ta,hi,ml,te,kn,ar,fr,de,es
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
import { WORLD_NEWS } from "../app/blog/news/data";
import { listPublishedExplainers } from "../lib/news-explainers";
import { INDICTRANS2_LANGS } from "../lib/translate/languages";
import {
  drainNewsAutoTranslateQueue,
  missingNewsLocales,
  newsAutoLocales,
  scheduleNewsLocaleTranslate,
  type AutoTranslateArticle,
} from "../lib/news-auto-translate";

function parseArgs(argv: string[]) {
  let limit = Number(process.env.NEWS_AUTO_BATCH_LIMIT || 30);
  let locales: string[] | null = null;
  for (const a of argv) {
    if (a.startsWith("--limit=")) limit = Math.max(1, Number(a.slice(8)) || limit);
    else if (a.startsWith("--locales="))
      locales = a
        .slice(10)
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s && s !== "en");
  }
  return { limit, locales };
}

type Dated = AutoTranslateArticle & { ts: number };

/** Parse publishedAt / at / date (ISO string or epoch ms/s) → epoch ms, 0 when unknown. */
function articleTs(n: { publishedAt?: unknown; at?: unknown; date?: unknown }): number {
  for (const v of [n.publishedAt, n.at, n.date]) {
    if (typeof v === "number" && Number.isFinite(v) && v > 0) return v < 1e12 ? v * 1000 : v;
    if (typeof v === "string" && v.trim()) {
      const t = Date.parse(v);
      if (Number.isFinite(t)) return t;
    }
  }
  return 0;
}

function loadLive(): Dated[] {
  const file = path.join(process.cwd(), "data", "live-news-cache.json");
  if (!fs.existsSync(file)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const items = Array.isArray(raw) ? raw : raw.items || [];
    return items
      .filter((n: { slug?: string; title?: string }) => n?.slug && n?.title)
      .map((n: { slug: string; title: string; dek?: string; body?: string[]; publishedAt?: unknown; at?: unknown; date?: unknown }) => ({
        ts: articleTs(n),
        slug: n.slug,
        title: n.title,
        dek: n.dek || n.title,
        body: n.body?.length ? n.body : [n.dek || n.title],
      }));
  } catch {
    return [];
  }
}

async function main() {
  loadProjectEnv();
  const { limit, locales: localeOverride } = parseArgs(process.argv.slice(2));
  if (localeOverride?.length) {
    process.env.NEWS_AUTO_LOCALES = localeOverride.join(",");
  }
  const locales = newsAutoLocales();
  console.log(`[news-missing] locales=${locales.join(",")} limit=${limit}`);

  const seed: Dated[] = WORLD_NEWS.filter((a) => a.title && a.dek).map((a) => ({
    ts: articleTs(a as { publishedAt?: unknown }),
    slug: a.slug,
    title: a.title,
    dek: a.dek,
    body: a.body?.length ? [...a.body] : [a.dek],
  }));
  const live = loadLive();
  // Original explainers: always queued ahead of summaries of the same age (they are the SEO pages).
  const explainers: Dated[] = listPublishedExplainers().map((e) => ({
    ts: articleTs(e) + 6 * 3600_000,
    slug: e.slug,
    title: e.title,
    dek: e.dek,
    body: [...e.body],
  }));
  const bySlug = new Map<string, Dated>();
  for (const a of [...seed, ...live, ...explainers]) bySlug.set(a.slug, a);
  const pool = Array.from(bySlug.values());

  const needing = pool.filter((a) => missingNewsLocales(a, locales).length > 0);
  // Newest first (publishedAt/at/date); tie-break by Indic gap count so SEO locales still win.
  const indicGap = (x: AutoTranslateArticle) =>
    missingNewsLocales(x, locales).filter((l) => INDICTRANS2_LANGS.has(l)).length;
  needing.sort((a, b) => b.ts - a.ts || indicGap(b) - indicGap(a));
  console.log(`[news-missing] articles=${pool.length} needing=${needing.length}`);

  const batch = needing.slice(0, limit);
  for (const a of batch) {
    const miss = missingNewsLocales(a, locales);
    console.log(`[news-missing] queue ${a.slug} → ${miss.join(",")}`);
    const { ts: _ts, ...article } = a;
    scheduleNewsLocaleTranslate(article);
  }

  await drainNewsAutoTranslateQueue();

  const leftover = pool.filter((a) => missingNewsLocales(a, locales).length > 0).length;
  console.log(`[news-missing] done. processed=${batch.length} leftover_articles=${leftover}`);
}

main().catch((e) => {
  console.error("[news-missing] failed:", (e as Error).message);
  process.exit(1);
});
