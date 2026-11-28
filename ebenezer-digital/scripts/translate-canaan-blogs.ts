/**
 * Translate top Canaan blog posts en -> ta/hi into BlogPost.*Ta/*Hi columns.
 * Usage (from ~/ebenezer-digital):
 *   npx tsx scripts/translate-canaan-blogs.ts [--limit=200] [--concurrency=1]
 * RAM-gated; skips posts that already look translated.
 */
import { existsSync, readFileSync, appendFileSync, writeFileSync, mkdirSync } from "fs";
import { createRequire } from "module";
import { checkTranslation, flushTranslationCache, translateTexts } from "../lib/translate";
import { EXTRA_LLM_NAMES } from "../lib/translate/providers/extra";
import type { ProviderName } from "../lib/translate/types";

const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");

const CANAAN_DB = "/home/dani/agntix-template/prisma/data/content.db";
const LOG_DIR = "/home/dani/canaan-blog-tr";
const MIN_AVAIL_MB = Number(process.env.MIN_AVAIL_MB || 900);
const LIMIT = Number((process.argv.find((a) => a.startsWith("--limit=")) || "--limit=200").split("=")[1]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PROVIDERS_TA: ProviderName[] = ["cache", "indictrans2", "gemini-lite", "groq", "cohere", ...EXTRA_LLM_NAMES];
const PROVIDERS_HI: ProviderName[] = ["cache", "indictrans2", "gemini-lite", "groq", "cohere", ...EXTRA_LLM_NAMES];

function memAvail(): number {
  const m = /MemAvailable:\s+(\d+)/.exec(readFileSync("/proc/meminfo", "utf8"));
  return m ? Math.round(Number(m[1]) / 1024) : 0;
}
function buildRunning(): boolean {
  try {
    const { buildLockHeld } = require("../lib/build-lock");
    if (buildLockHeld()) return true;
  } catch {}
  return false;
}
async function gate() {
  let warned = false;
  while (buildRunning() || memAvail() < MIN_AVAIL_MB) {
    if (!warned) console.log(`[gate] paused build=${buildRunning()} avail=${memAvail()}MB`);
    warned = true;
    await sleep(20_000);
  }
  if (warned) console.log(`[gate] resumed avail=${memAvail()}MB`);
}

function needsTranslation(en: string | null, loc: string | null, lang: "ta" | "hi"): boolean {
  if (!en || !en.trim()) return false;
  if (!loc || !loc.trim() || loc.trim() === en.trim()) return true;
  // Title/body copied English, or mostly Latin vs target script
  const letters = (loc.match(/[A-Za-z]/g) || []).length;
  const script =
    lang === "ta"
      ? (loc.match(/[\u0B80-\u0BFF]/g) || []).length
      : (loc.match(/[\u0900-\u097F]/g) || []).length;
  return letters > 3 * (script + 1);
}

function parseBody(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (Array.isArray(v)) return v.map(String);
  } catch {}
  return [raw];
}

type Cand = {
  slug: string;
  titleEn: string;
  excerptEn: string;
  bodyEn: string;
  seoTitleEn: string;
  seoDescriptionEn: string;
  tagsEn: string;
  titleTa: string;
  titleHi: string;
  excerptTa: string;
  excerptHi: string;
  bodyTa: string;
  bodyHi: string;
  seoTitleTa: string;
  seoTitleHi: string;
  seoDescriptionTa: string;
  seoDescriptionHi: string;
  tagsTa: string;
  tagsHi: string;
  featured: number;
  destinationId: string | null;
  publishedAt: number;
};

async function translateField(text: string, lang: "ta" | "hi"): Promise<string | null> {
  if (!text || !/\p{L}/u.test(text)) return text;
  const providers = lang === "ta" ? PROVIDERS_TA : PROVIDERS_HI;
  const res = await translateTexts({ texts: [text], src: "en", tgt: lang, providers });
  const item = res.items[0];
  if (!item || item.fallback || !item.text) return null;
  const issues = checkTranslation(text, item.text, lang);
  if (issues.length) {
    console.log(`  check warn ${lang}: ${issues.slice(0, 2).join("; ")}`);
  }
  return item.text;
}

async function translateBody(enParts: string[], lang: "ta" | "hi"): Promise<string[] | null> {
  const out: string[] = [];
  const providers = lang === "ta" ? PROVIDERS_TA : PROVIDERS_HI;
  const BATCH = 8;
  for (let i = 0; i < enParts.length; i += BATCH) {
    await gate();
    const chunk = enParts.slice(i, i + BATCH);
    const res = await translateTexts({ texts: chunk, src: "en", tgt: lang, providers });
    for (let k = 0; k < chunk.length; k++) {
      const item = res.items[k];
      if (!item || item.fallback || !item.text) return null;
      out.push(item.text);
    }
    flushTranslationCache();
    await sleep(400);
  }
  return out;
}

function pickCandidates(db: any, limit: number): Cand[] {
  const rows = db
    .prepare(
      `SELECT slug, titleEn, excerptEn, bodyEn, seoTitleEn, seoDescriptionEn, tagsEn,
              titleTa, titleHi, excerptTa, excerptHi, bodyTa, bodyHi,
              seoTitleTa, seoTitleHi, seoDescriptionTa, seoDescriptionHi, tagsTa, tagsHi,
              featured, destinationId, publishedAt
       FROM BlogPost
       WHERE status = published
         AND slug NOT LIKE %-honeymoon-visit
         AND slug NOT LIKE %-complete-travel-guide
       ORDER BY featured DESC, CASE WHEN destinationId IS NOT NULL THEN 0 ELSE 1 END, publishedAt DESC`,
    )
    .all() as Cand[];

  const out: Cand[] = [];
  for (const r of rows) {
    const needTa = needsTranslation(r.bodyEn, r.bodyTa, "ta") || needsTranslation(r.titleEn, r.titleTa, "ta");
    const needHi = needsTranslation(r.bodyEn, r.bodyHi, "hi") || needsTranslation(r.titleEn, r.titleHi, "hi");
    if (!needTa && !needHi) continue;
    // Prefer substance: skip empty bodies
    if (!r.bodyEn || r.bodyEn.length < 40) continue;
    out.push(r);
    if (out.length >= limit) break;
  }
  return out;
}

async function main() {
  mkdirSync(LOG_DIR, { recursive: true });
  const progressFile = `${LOG_DIR}/progress.jsonl`;
  const done = new Set<string>();
  if (existsSync(progressFile)) {
    for (const line of readFileSync(progressFile, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        const j = JSON.parse(line);
        if (j.ok) done.add(`${j.slug}:${j.lang}`);
      } catch {}
    }
  }

  const db = new Database(CANAAN_DB);
  db.pragma("journal_mode = WAL");
  const cands = pickCandidates(db, LIMIT);
  console.log(`candidates=${cands.length} limit=${LIMIT} already_done_keys=${done.size} avail=${memAvail()}MB`);

  const upd = db.prepare(
    `UPDATE BlogPost SET
      titleTa=@titleTa, titleHi=@titleHi,
      excerptTa=@excerptTa, excerptHi=@excerptHi,
      bodyTa=@bodyTa, bodyHi=@bodyHi,
      seoTitleTa=@seoTitleTa, seoTitleHi=@seoTitleHi,
      seoDescriptionTa=@seoDescriptionTa, seoDescriptionHi=@seoDescriptionHi,
      tagsTa=@tagsTa, tagsHi=@tagsHi,
      updatedAt=@updatedAt
     WHERE slug=@slug`,
  );

  let ok = 0,
    fail = 0;
  for (const [idx, post] of cands.entries()) {
    console.log(`\n[${idx + 1}/${cands.length}] ${post.slug} feat=${post.featured} bodyLen=${(post.bodyEn || "").length}`);
    const enParts = parseBody(post.bodyEn);
    let titleTa = post.titleTa,
      titleHi = post.titleHi;
    let excerptTa = post.excerptTa,
      excerptHi = post.excerptHi;
    let bodyTa = post.bodyTa,
      bodyHi = post.bodyHi;
    let seoTitleTa = post.seoTitleTa,
      seoTitleHi = post.seoTitleHi;
    let seoDescriptionTa = post.seoDescriptionTa,
      seoDescriptionHi = post.seoDescriptionHi;
    let tagsTa = post.tagsTa,
      tagsHi = post.tagsHi;

    for (const lang of ["ta", "hi"] as const) {
      const key = `${post.slug}:${lang}`;
      if (done.has(key)) {
        console.log(`  skip ${lang} (progress)`);
        continue;
      }
      const needsBody = needsTranslation(post.bodyEn, lang === "ta" ? post.bodyTa : post.bodyHi, lang);
      const needsTitle = needsTranslation(post.titleEn, lang === "ta" ? post.titleTa : post.titleHi, lang);
      if (!needsBody && !needsTitle) {
        appendFileSync(progressFile, JSON.stringify({ slug: post.slug, lang, ok: true, skip: "already" }) + "\n");
        continue;
      }
      try {
        await gate();
        if (needsTitle && post.titleEn) {
          const t = await translateField(post.titleEn, lang);
          if (!t) throw new Error("title fail");
          if (lang === "ta") titleTa = t;
          else titleHi = t;
        }
        if (post.excerptEn && needsTranslation(post.excerptEn, lang === "ta" ? post.excerptTa : post.excerptHi, lang)) {
          const t = await translateField(post.excerptEn, lang);
          if (t) {
            if (lang === "ta") excerptTa = t;
            else excerptHi = t;
          }
        }
        if (post.seoTitleEn && needsTranslation(post.seoTitleEn, lang === "ta" ? post.seoTitleTa : post.seoTitleHi, lang)) {
          const t = await translateField(post.seoTitleEn, lang);
          if (t) {
            if (lang === "ta") seoTitleTa = t;
            else seoTitleHi = t;
          }
        }
        if (
          post.seoDescriptionEn &&
          needsTranslation(post.seoDescriptionEn, lang === "ta" ? post.seoDescriptionTa : post.seoDescriptionHi, lang)
        ) {
          const t = await translateField(post.seoDescriptionEn, lang);
          if (t) {
            if (lang === "ta") seoDescriptionTa = t;
            else seoDescriptionHi = t;
          }
        }
        if (post.tagsEn && needsTranslation(post.tagsEn, lang === "ta" ? post.tagsTa : post.tagsHi, lang)) {
          const t = await translateField(post.tagsEn, lang);
          if (t) {
            if (lang === "ta") tagsTa = t;
            else tagsHi = t;
          }
        }
        if (needsBody && enParts.length) {
          const parts = await translateBody(enParts, lang);
          if (!parts) throw new Error("body fail");
          const raw = JSON.stringify(parts);
          if (lang === "ta") bodyTa = raw;
          else bodyHi = raw;
        }
        appendFileSync(
          progressFile,
          JSON.stringify({ slug: post.slug, lang, ok: true, at: new Date().toISOString() }) + "\n",
        );
        console.log(`  OK ${lang}`);
        ok++;
      } catch (e: any) {
        fail++;
        appendFileSync(
          progressFile,
          JSON.stringify({ slug: post.slug, lang, ok: false, err: String(e?.message || e) }) + "\n",
        );
        console.log(`  FAIL ${lang}: ${e?.message || e}`);
      }
      await sleep(300);
    }

    upd.run({
      slug: post.slug,
      titleTa,
      titleHi,
      excerptTa,
      excerptHi,
      bodyTa,
      bodyHi,
      seoTitleTa,
      seoTitleHi,
      seoDescriptionTa,
      seoDescriptionHi,
      tagsTa,
      tagsHi,
      updatedAt: Date.now(),
    });
  }

  // write stream closed via appendFileSync progress file
  writeFileSync(`${LOG_DIR}/summary.json`, JSON.stringify({ ok, fail, candidates: cands.length, at: new Date().toISOString() }, null, 2));
  console.log(`\nDONE ok=${ok} fail=${fail}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
