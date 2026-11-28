/**
 * Translate blog card title/excerpt/category for info home → ta/hi.
 * Providers: cache → IndicTrans2 → Ollama only. Never Groq.
 *
 * Usage: npx tsx scripts/translate-blog-cards.ts [ta] [hi]
 */
import { execSync } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { flushTranslationCache, translateTexts } from "../lib/translate";
import {
  blogSourceHash,
  getBlogLocaleOverlay,
  saveBlogLocaleOverlay,
} from "../lib/blog-localize";
import { getEduPosts } from "../lib/edu-blog";

type Post = { slug: string; title: string; excerpt?: string; category?: string; status?: string };

function loadPosts(): Post[] {
  const store = JSON.parse(readFileSync(join(process.cwd(), "data/store.json"), "utf8")) as {
    blogPosts?: Post[];
  };
  const cms = (store.blogPosts || []).filter((p) => !p.status || p.status === "published");
  // Include a few edu posts that appear on the info home (latest after CMS).
  const edu = getEduPosts()
    .slice(0, 8)
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: p.category,
      status: "published",
    }));
  const seen = new Set(cms.map((p) => p.slug));
  return [...cms, ...edu.filter((p) => !seen.has(p.slug))];
}

async function translatePost(post: Post, locale: string) {
  const en = {
    title: post.title,
    excerpt: post.excerpt || "",
    category: post.category || "",
  };
  if (!en.title.trim()) return "skip-empty";
  const hash = blogSourceHash(en);
  const existing = getBlogLocaleOverlay(post.slug, locale);
  if (existing && existing.sourceHash === hash) return "cached";

  const texts: string[] = [];
  if (en.title.trim()) texts.push(en.title);
  if (en.excerpt.trim()) texts.push(en.excerpt);
  if (en.category.trim()) texts.push(en.category);

  const result = await translateTexts({
    texts,
    src: "en",
    tgt: locale,
    format: "text",
    providers: ["cache", "indictrans2", "ollama"],
  });

  let i = 0;
  const title = en.title.trim() ? result.items[i++].text : en.title;
  const excerpt = en.excerpt.trim() ? result.items[i++].text : en.excerpt;
  const category = en.category.trim() ? result.items[i++].text : en.category;
  if (result.items.every((it) => it.fallback)) return "fallback";

  const provider = result.items.map((it) => it.provider).join("+") || "none";
  saveBlogLocaleOverlay({
    slug: post.slug,
    locale,
    sourceLocale: "en",
    title,
    excerpt,
    category,
    provider,
    at: Date.now(),
    sourceHash: hash,
  });
  return "saved:" + provider;
}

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

async function main() {
  process.env.GROQ_TRANSLATE_DISABLED = "1";
  const locales = (process.argv.slice(2).length ? process.argv.slice(2) : ["ta", "hi"]).map((s) =>
    s.toLowerCase()
  );
  const posts = loadPosts();
  console.log("[blog-cards] posts=" + posts.length + " locales=" + locales.join(","));
  for (const locale of locales) {
    for (const post of posts) {
      const avail = availableRamMb();
      if (avail && avail < 900) {
        console.warn("[blog-cards] low RAM " + avail + "MB — pause");
        await new Promise((r) => setTimeout(r, 5000));
      }
      const status = await translatePost(post, locale);
      console.log("[blog-cards] " + locale + " " + post.slug + " → " + status);
    }
  }
  flushTranslationCache();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
