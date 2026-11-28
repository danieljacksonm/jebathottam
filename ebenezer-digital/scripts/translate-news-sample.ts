/**
 * Sample/batch news → locales via Eben AI (cache → IndicTrans2 → Groq).
 *
 * Usage:
 *   npx tsx scripts/translate-news-sample.ts
 *   npx tsx scripts/translate-news-sample.ts --limit=3 --locales=ta,hi
 *   npx tsx scripts/translate-news-sample.ts --slugs=slug-a,slug-b
 *
 * Aborts when free RAM is tight. Writes:
 *   - string MT memory: data/translate-cache/en-{locale}.json
 *   - article overlays: data/translate-cache/news/{locale}/{slug}.json
 *
 * No MyMemory, no DB migrate.
 */
import { execSync } from "child_process";
import { loadProjectEnv } from "./load-project-env";
import { WORLD_NEWS } from "../app/blog/news/data";
import { flushTranslationCache, translateTexts } from "../lib/translate";
import {
  newsSourceHash,
  saveNewsLocaleOverlay,
  type NewsLocaleFields,
} from "../lib/news-localize";

const MIN_AVAILABLE_MB = Number(process.env.NEWS_TRANSLATE_MIN_RAM_MB || 1200);
const DEFAULT_LIMIT = 3;
const DEFAULT_LOCALES = ["ta", "hi"];

function parseArgs(argv: string[]) {
  let limit = DEFAULT_LIMIT;
  let locales = [...DEFAULT_LOCALES];
  let slugs: string[] | null = null;
  for (const a of argv) {
    if (a.startsWith("--limit=")) limit = Math.max(1, Number(a.slice(8)) || DEFAULT_LIMIT);
    else if (a.startsWith("--locales="))
      locales = a
        .slice(10)
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
    else if (a.startsWith("--slugs="))
      slugs = a
        .slice(8)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
  }
  return { limit, locales, slugs };
}

function availableRamMb(): number {
  try {
    const out = execSync("free -m", { encoding: "utf8" });
    const line = out.split("\n").find((l) => l.startsWith("Mem:"));
    if (!line) return 0;
    const parts = line.trim().split(/\s+/);
    // total used free shared buff/cache available
    return Number(parts[6] || parts[3] || 0);
  } catch {
    return 0;
  }
}

function pickArticles(limit: number, slugs: string[] | null) {
  const pool = WORLD_NEWS.filter((a) => a.title && a.dek && a.body?.length);
  if (slugs?.length) {
    const set = new Set(slugs);
    const found = pool.filter((a) => set.has(a.slug));
    if (!found.length) throw new Error(`No seed articles match slugs: ${slugs.join(",")}`);
    return found;
  }
  // Prefer featured / shorter bodies for a cheap sample.
  return [...pool]
    .sort((a, b) => {
      const af = a.featured ? 0 : 1;
      const bf = b.featured ? 0 : 1;
      if (af !== bf) return af - bf;
      const al = a.body.join(" ").length;
      const bl = b.body.join(" ").length;
      return al - bl;
    })
    .slice(0, limit);
}

async function translateFields(en: NewsLocaleFields, tgt: string): Promise<{
  fields: NewsLocaleFields;
  provider: string;
  fallback: boolean;
  issues: string[];
}> {
  const texts = [en.title, en.dek, ...en.body];
  const result = await translateTexts({
    texts,
    src: "en",
    tgt,
    format: "text",
    // cache → IndicTrans2 (Indic) → Groq (non-Indic / gaps). No MyMemory.
    providers: ["cache", "indictrans2", "groq"],
  });
  const items = result.items;
  const anyFallback = items.some((i) => i.fallback);
  const issues = items.flatMap((i) => i.issues);
  const provider =
    items.find((i) => i.provider === "indictrans2")?.provider ||
    items.find((i) => i.provider === "groq")?.provider ||
    items.find((i) => i.provider === "cache")?.provider ||
    items[0]?.provider ||
    "fallback";
  return {
    fields: {
      title: items[0]?.text ?? en.title,
      dek: items[1]?.text ?? en.dek,
      body: items.slice(2).map((i, idx) => i?.text ?? en.body[idx]),
    },
    provider,
    fallback: anyFallback,
    issues,
  };
}

async function main() {
  loadProjectEnv();
  const { limit, locales, slugs } = parseArgs(process.argv.slice(2));
  const ram = availableRamMb();
  console.log(`[news-translate] available RAM: ${ram} MiB (min ${MIN_AVAILABLE_MB})`);
  if (ram > 0 && ram < MIN_AVAILABLE_MB) {
    console.error(`[news-translate] abort: free RAM too tight (${ram} < ${MIN_AVAILABLE_MB})`);
    process.exit(2);
  }

  const articles = pickArticles(limit, slugs);
  console.log(
    `[news-translate] sample ${articles.length} article(s) → ${locales.join(",")}: ${articles
      .map((a) => a.slug)
      .join(", ")}`
  );

  let ok = 0;
  let skipped = 0;

  for (const article of articles) {
    const en: NewsLocaleFields = {
      title: article.title,
      dek: article.dek,
      body: [...article.body],
    };
    const sourceHash = newsSourceHash(en);

    for (const locale of locales) {
      const before = availableRamMb();
      if (before > 0 && before < MIN_AVAILABLE_MB) {
        console.error(`[news-translate] abort mid-run: RAM ${before} MiB`);
        flushTranslationCache();
        process.exit(2);
      }

      console.log(`[news-translate] ${article.slug} → ${locale} …`);
      const out = await translateFields(en, locale);
      if (out.fallback) {
        skipped++;
        console.warn(
          `  fallback (not saved as published overlay). provider=${out.provider} issues=${out.issues.join("|") || "none"}`
        );
        // Still save only if title actually changed (partial success).
        if (out.fields.title === en.title && out.fields.dek === en.dek) continue;
      }

      const path = saveNewsLocaleOverlay({
        slug: article.slug,
        locale,
        sourceLocale: "en",
        title: out.fields.title,
        dek: out.fields.dek,
        body: out.fields.body,
        provider: out.provider,
        at: Date.now(),
        sourceHash,
      });
      ok++;
      console.log(
        `  saved ${path} provider=${out.provider} title=${JSON.stringify(out.fields.title).slice(0, 80)}`
      );
    }
  }

  flushTranslationCache();
  console.log(`[news-translate] done. overlays_written=${ok} fallback_skips=${skipped}`);
}

main().catch((e) => {
  console.error("[news-translate] failed:", (e as Error).message);
  try {
    flushTranslationCache();
  } catch {
    /* ignore */
  }
  process.exit(1);
});
