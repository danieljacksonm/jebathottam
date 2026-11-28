/**
 * Pre-generate AI illustrations for content that lacks a fitting image. Pages only READ the results (findAiImage),
 * so nothing is generated at request time. Paced and capped by lib/ai-image.ts (free daily limits).
 *
 *   npx tsx scripts/ai-images-backfill.ts [--best] [--journal] [--news] [--max=10] [--dry-run]
 * (no section flags = all). Suggested cron (IST night, after 05:30 IST the CF quota has reset at 00:00 UTC):
 *   40 5 * * * cd ~/ebenezer-digital && set -a && . ./.env && set +a && npx tsx scripts/ai-images-backfill.ts --max=15 >> data/ai-images/backfill.log 2>&1
 */
import { createHash } from "crypto";
import { db } from "../lib/db";
import { isWeakImage } from "../lib/news-photos";
import { listBestPages } from "../lib/catalog/autopilot";
import { findAiImage, generate, AiImagePolicyError, type GenerateOptions } from "../lib/ai-image";

const args = process.argv.slice(2);
const has = (f: string) => args.includes(f);
const all = !has("--best") && !has("--journal") && !has("--news");
const MAX = Number((args.find((a) => a.startsWith("--max=")) || "--max=10").slice(6));
const DRY = has("--dry-run");
const FORCE = has("--force"); // regenerate even if a key already has an image
const ARRANGE = ["seen from above on a warm paper surface", "on a soft navy backdrop", "arranged on a sage green table", "in gentle morning light on off-white"];
const pick = (s: string) => ARRANGE[parseInt(createHash("md5").update(s).digest("hex").slice(0, 6), 16) % ARRANGE.length];
const clean = (s: string) => s.replace(/["“”'‘’]/g, "").replace(/\s+/g, " ").trim().slice(0, 160);

type Job = { key: string; subject: string; opts: GenerateOptions };
const BAND_WORDS: Record<string, string> = { smartphones: "slim generic unbranded rounded slabs suggesting pocket devices" };

(async () => {
  const jobs: Job[] = [];
  if (all || has("--best")) {
    for (const p of listBestPages()) {
      const obj = BAND_WORDS[p.categoryId] || `generic unbranded abstract objects suggesting ${p.categoryId.replace(/-/g, " ")}`;
      jobs.push({ key: `best:${p.slug}`, subject: `${obj}, a small stack of ochre coins and a simple balance scale weighing value against features, ${pick(p.slug)}, calm buying-guide mood`, opts: { purpose: "guide-header", width: 1600, height: 600, style: "isometric", alt: `${clean(p.title)} — guide header` } });
    }
  }
  if (all || has("--journal")) {
    for (const p of await db.getBlogPosts(true)) {
      if (p.coverImage && !isWeakImage(p.coverImage)) continue;
      jobs.push({ key: `journal:${p.slug}`, subject: `a visual metaphor for the theme of ${clean(p.title)}${p.category ? ` (${p.category})` : ""}`, opts: { purpose: "article-illustration", width: 1600, height: 900, style: "paper-cut", alt: clean(p.title) } });
    }
  }
  if (all || has("--news")) {
    for (const n of (await db.getNewsArticles(true)).slice(0, 60)) {
      if (n.coverImage && !isWeakImage(n.coverImage)) continue;
      jobs.push({ key: `news:${n.slug}`, subject: `an abstract, non-documentary visual metaphor for the topic ${clean(n.topic || "world news")} in ${clean(n.region || "the world")}`, opts: { purpose: "news-illustration", width: 1600, height: 900, style: "editorial", alt: clean(n.title) } });
    }
  }
  const todo = jobs.filter((j) => FORCE || !findAiImage(j.key));
  console.log(`[ai-images] ${jobs.length} candidates, ${todo.length} without image, running ${Math.min(MAX, todo.length)}${DRY ? " (dry-run)" : ""}`);
  let done = 0;
  for (const j of todo.slice(0, MAX)) {
    if (DRY) { console.log("would generate", j.key); continue; }
    try { const r = await generate(j.subject, { ...j.opts, key: j.key, force: FORCE }); done++; console.log("ok", j.key, r.model, r.url); }
    catch (e) {
      if (e instanceof AiImagePolicyError) { console.log("skip (policy)", j.key, e.message); continue; }
      console.log("stop", j.key, (e as Error).message); break; // quota/provider failure: stop for today
    }
  }
  console.log(`[ai-images] generated ${done}`);
})();
