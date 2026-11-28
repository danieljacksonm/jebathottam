/**
 * One-shot: translate a single catalog guide slug into one locale.
 * Chain: cache → IndicTrans2 → NLLB → Ollama. Never Groq.
 *
 *   npx tsx scripts/translate-catalog-guide-one.ts --slug=best-laptop --locale=ta
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
import { flushTranslationCache, translateTexts } from "../lib/translate";
import {
  catalogGuideSourceHash,
  joinGuideContent,
  saveCatalogGuideOverlay,
  segmentGuideContent,
  type CatalogGuideLocaleFields,
} from "../lib/catalog/guide-locales";

const PROVIDERS = ["cache", "indictrans2", "nllb", "ollama"] as const;
const AFFILIATE = "https://www.amazon.in/s?";

function arg(name: string, argv: string[]) {
  const prefix = `--${name}=`;
  const hit = argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : "";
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
      // Prefer restoring the exact bare affiliate URL (tag preserved).
      out = out.replace(/https:\/\/www\.amazon\.in\/\S+/g, bare);
      if (!out.includes(bare)) out = `${out} ${bare}`.trim();
    }
  }
  // Ensure tag is never dropped/changed.
  if (source.includes("tag=ebenezerdigit-21") && !out.includes("tag=ebenezerdigit-21")) {
    const tagged = source.match(/https:\/\/www\.amazon\.in\/[^\s)]+tag=ebenezerdigit-21/);
    if (tagged) out = out.replace(/https:\/\/www\.amazon\.in\/\S+/g, tagged[0]);
  }
  return out;
}

async function main() {
  loadProjectEnv();
  if (process.env.GROQ_TRANSLATE_DISABLED !== "1") {
    console.warn("[one] forcing GROQ_TRANSLATE_DISABLED=1");
    process.env.GROQ_TRANSLATE_DISABLED = "1";
  }
  const argv = process.argv.slice(2);
  const slug = arg("slug", argv);
  const locale = arg("locale", argv).toLowerCase();
  if (!slug || !locale || locale === "en") {
    console.error("Usage: --slug=best-laptop --locale=ta");
    process.exit(1);
  }

  const catalogPath = path.join(process.cwd(), "data", "catalog.json");
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  const guide = (catalog.guides || []).find(
    (g: { slug?: string; status?: string; content?: string }) =>
      g?.slug === slug && g.status === "published" && g.content
  );
  if (!guide) {
    console.error(`[one] guide not found or not published: ${slug}`);
    process.exit(1);
  }

  const en = fieldsOf(guide);
  const segments = segmentGuideContent(en.content);
  const texts = [
    en.title,
    en.excerpt,
    en.seoTitle,
    en.seoDescription,
    ...segments.filter((s) => s.kind !== "blank").map((s) => s.text),
  ];
  console.log(`[one] translate ${slug} → ${locale} segments=${texts.length}`);
  const result = await translateTexts({
    texts,
    src: "en",
    tgt: locale,
    format: "text",
    providers: [...PROVIDERS],
  });
  const items = result.items;
  if (items.some((i) => i.provider === "groq")) {
    throw new Error("groq provider was used; refusing to save");
  }
  const provider =
    items.find((i) => i.provider === "indictrans2")?.provider ||
    items.find((i) => i.provider === "nllb")?.provider ||
    items.find((i) => i.provider === "ollama")?.provider ||
    items.find((i) => i.provider === "cache")?.provider ||
    items[0]?.provider ||
    "fallback";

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
  const seoTitle = items[2]?.text || title;
  const seoDescription = items[3]?.text || excerpt;

  if (!content.trim() || content.trim() === en.content.trim()) {
    console.error(`[one] unchanged body; not saving ${slug}→${locale}`);
    process.exit(2);
  }
  if (title.trim() === en.title.trim() && items.some((i) => i.fallback)) {
    console.error(`[one] fallback English title; not saving ${slug}→${locale}`);
    process.exit(2);
  }

  const withLink =
    guide.affiliateUrl && !content.includes(guide.affiliateUrl.replace(/[).,]+$/, ""))
      ? `${content}\n\n${guide.affiliateUrl}`
      : content;

  if (guide.affiliateUrl?.includes(AFFILIATE) && !withLink.includes("tag=ebenezerdigit-21")) {
    console.warn(`[one] affiliate tag missing after translate; check content`);
  }

  const outPath = saveCatalogGuideOverlay({
    slug: guide.slug,
    locale,
    sourceLocale: "en",
    title,
    excerpt,
    seoTitle,
    seoDescription,
    content: withLink,
    provider,
    at: Date.now(),
    sourceHash: catalogGuideSourceHash(en),
  });
  try {
    flushTranslationCache();
  } catch {
    /* ignore */
  }
  console.log(`[one] saved ${slug}→${locale} provider=${provider} path=${outPath}`);
  console.log(`[one] title: ${title}`);
}

main().catch((err) => {
  console.error("[one] failed:", (err as Error).message);
  process.exit(1);
});
