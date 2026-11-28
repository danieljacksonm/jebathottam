/**
 * Queue worker: one products-guide locale at a time.
 * Chain: cache → IndicTrans2 → NLLB → Ollama. Never Groq.
 *
 *   npx tsx scripts/translate-catalog-guides.ts --limit=1
 */
import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { loadProjectEnv } from "./load-project-env";
import { flushTranslationCache, translateTexts } from "../lib/translate";
import {
  catalogGuideLocales,
  catalogGuideSourceHash,
  getCatalogGuideOverlay,
  joinGuideContent,
  overlayMatches,
  saveCatalogGuideOverlay,
  segmentGuideContent,
  type CatalogGuideLocaleFields,
} from "../lib/catalog/guide-locales";

const PROVIDERS = ["cache", "indictrans2", "nllb", "ollama"] as const;
const AFFILIATE = "https://www.amazon.in/s?";

function parseLimit(argv: string[]) {
  let limit = 1;
  for (const a of argv) {
    if (a.startsWith("--limit=")) limit = Math.max(1, Number(a.slice(8)) || 1);
  }
  return limit;
}

function busy() {
  try {
    const out = execSync("ps -eo args", { encoding: "utf8" });
    return /translate-news-missing|amazon-digital-guide\.mjs/.test(out);
  } catch {
    return false;
  }
}

function availableMb() {
  try {
    const out = execSync("free -m", { encoding: "utf8" });
    const line = out.split("\n").find((l) => l.startsWith("Mem:"));
    if (!line) return 0;
    return Number(line.trim().split(/\s+/)[6] || 0);
  } catch {
    return 0;
  }
}

function fieldsOf(guide: {
  title: string;
  excerpt: string;
  seoTitle?: string;
  seoDescription?: string;
  content: string;
}): CatalogGuideLocaleFields {
  return {
    title: guide.title,
    excerpt: guide.excerpt,
    seoTitle: guide.seoTitle || guide.title,
    seoDescription: guide.seoDescription || guide.excerpt,
    content: guide.content,
  };
}

function restoreAffiliate(source: string, translated: string): string {
  const urls = source.match(/https:\/\/www\.amazon\.in\/\S+/g) || [];
  if (!urls.length) return translated;
  let out = translated;
  for (const url of urls) {
    const bare = url.replace(/[).,]+$/, "");
    if (!out.includes(bare)) {
      out = out.replace(/https:\/\/www\.amazon\.in\/\S+/g, bare);
      if (!out.includes(bare)) out = `${out} ${bare}`.trim();
    }
  }
  return out;
}

async function translateGuide(
  guide: { slug: string; title: string; excerpt: string; seoTitle?: string; seoDescription?: string; content: string; affiliateUrl?: string },
  locale: string
) {
  const en = fieldsOf(guide);
  const segments = segmentGuideContent(en.content);
  const texts = [en.title, en.excerpt, en.seoTitle, en.seoDescription, ...segments.filter((s) => s.kind !== "blank").map((s) => s.text)];
  const result = await translateTexts({
    texts,
    src: "en",
    tgt: locale,
    format: "text",
    providers: [...PROVIDERS],
  });
  const items = result.items;
  const anyFallback = items.some((i) => i.fallback);
  const provider =
    items.find((i) => i.provider === "indictrans2")?.provider ||
    items.find((i) => i.provider === "nllb")?.provider ||
    items.find((i) => i.provider === "ollama")?.provider ||
    items.find((i) => i.provider === "cache")?.provider ||
    items[0]?.provider ||
    "fallback";
  if (provider === "groq" || items.some((i) => i.provider === "groq")) {
    throw new Error("groq provider was used; refusing to save");
  }

  let n = 4;
  const translatedSegs = segments.map((seg) => {
    if (seg.kind === "blank") return seg;
    const item = items[n++];
    const text = restoreAffiliate(seg.text, item?.text || seg.text);
    return { ...seg, text };
  });
  const content = joinGuideContent(translatedSegs);
  const title = items[0]?.text || en.title;
  const excerpt = items[1]?.text || en.excerpt;
  if (anyFallback && title === en.title && content === en.content) {
    console.warn(`[catalog-guide] fallback not saved ${guide.slug}→${locale} provider=${provider}`);
    return;
  }
  if (!content.trim() || content.trim() === en.content.trim()) {
    console.warn(`[catalog-guide] unchanged body not saved ${guide.slug}→${locale}`);
    return;
  }
  if (guide.affiliateUrl && guide.affiliateUrl.includes(AFFILIATE) && !content.includes("tag=ebenezerdigit-21")) {
    console.warn(`[catalog-guide] affiliate tag missing after translate ${guide.slug}→${locale}; appending link`);
  }
  const withLink =
    guide.affiliateUrl && !content.includes(guide.affiliateUrl)
      ? `${content}\n\n${guide.affiliateUrl}`
      : content;

  saveCatalogGuideOverlay({
    slug: guide.slug,
    locale,
    sourceLocale: "en",
    title,
    excerpt,
    seoTitle: items[2]?.text || title,
    seoDescription: items[3]?.text || excerpt,
    content: withLink,
    provider,
    at: Date.now(),
    sourceHash: catalogGuideSourceHash(en),
  });
  console.log(`[catalog-guide] saved ${guide.slug}→${locale} provider=${provider}`);
  void getCatalogGuideOverlay;
}

async function main() {
  loadProjectEnv();
  if (process.env.CATALOG_GUIDE_TRANSLATE === "0") {
    console.log("[catalog-guide] disabled");
    return;
  }
  const limit = parseLimit(process.argv.slice(2));
  if (busy()) {
    console.log("[catalog-guide] skip: news translate or guide writer is running");
    return;
  }
  const ram = availableMb();
  if (ram > 0 && ram < Number(process.env.NEWS_TRANSLATE_MIN_RAM_MB || 1200)) {
    console.log(`[catalog-guide] skip: RAM ${ram}MB`);
    return;
  }

  const catalogPath = path.join(process.cwd(), "data", "catalog.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const guides = (catalog.guides || []).filter(
    (g: { source?: string; status?: string; slug?: string; content?: string }) =>
      g?.source === "eben-ai" && g.status === "published" && g.slug && g.content
  );
  const locales = catalogGuideLocales();
  let done = 0;
  for (const guide of guides) {
    const en = fieldsOf(guide);
    for (const locale of locales) {
      if (done >= limit) {
        console.log(`[catalog-guide] queued remainder; processed=${done}`);
        try { flushTranslationCache(); } catch { /* ignore */ }
        return;
      }
      if (overlayMatches(guide.slug, locale, en)) continue;
      console.log(`[catalog-guide] translate ${guide.slug} → ${locale}`);
      await translateGuide(guide, locale);
      done += 1;
    }
  }
  try { flushTranslationCache(); } catch { /* ignore */ }
  console.log(`[catalog-guide] done processed=${done}`);
}

main().catch((err) => {
  console.error("[catalog-guide] failed:", (err as Error).message);
  process.exit(1);
});
