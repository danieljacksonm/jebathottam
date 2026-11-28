/**
 * Audit and fix repeated cover images on auto-written articles.
 *   npx tsx scripts/assign-unique-images.ts --audit
 *   npx tsx scripts/assign-unique-images.ts --apply [--surface=journal|insights] [--limit=20]
 * A post needs a new image when its effective cover is missing, shared with another post (same URL
 * or same file), or the generic generated card. Needs PEXELS_API_KEY / UNSPLASH_ACCESS_KEY / PIXABAY_API_KEY.
 * Hold /tmp/journal-writer.lock and /tmp/com-blog-writer.lock while applying.
 */
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { loadProjectEnv } from "./load-project-env";
import { loadArticles } from "../lib/content-engine";
import { JOURNAL_DEFAULT_HERO } from "../lib/journal-images";
import { assignUniqueImage, imageProviders, loadImageRegistry } from "../lib/content-quality/unique-images";

type Item = { surface: "journal" | "insights"; slug: string; title: string; category: string; effective: string };
const log = (...m: unknown[]) => console.log(`[unique-images ${new Date().toISOString().slice(0, 19)}Z]`, ...m);
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);

async function main() {
  loadProjectEnv();
  const prisma = new PrismaClient();
  try {
    const items: Item[] = [];
    const journal = await prisma.journalPost.findMany({ where: { status: "published" }, select: { slug: true, title: true, category: true, coverImage: true }, orderBy: { publishedAt: "desc" } });
    for (const j of journal) {
      const c = j.coverImage?.trim() || "";
      items.push({ surface: "journal", slug: j.slug, title: j.title, category: j.category || "", effective: !c || c.includes("/images/journal/hero.jpg") ? `default:${JOURNAL_DEFAULT_HERO.split("?")[0]}` : c.split("?")[0] });
    }
    for (const a of loadArticles("studio-insights").filter((x) => x.status === "published" && x.indexable !== false))
      items.push({ surface: "insights", slug: a.slug, title: a.title, category: a.category, effective: a.coverImage?.split("?")[0] || "none" });

    const groups = new Map<string, Item[]>();
    for (const it of items) groups.set(it.effective, [...(groups.get(it.effective) || []), it]);
    // same file under different names (registry hashes)
    const reg = loadImageRegistry();
    const byHash = new Map<string, string[]>();
    for (const e of Object.values(reg.entries)) byHash.set(e.sha256, [...(byHash.get(e.sha256) || []), e.key]);
    const need = items.filter((it) => it.effective === "none" || it.effective.startsWith("/api/journal-cover/") || (groups.get(it.effective)?.length || 0) > 1);
    log(`audit: ${items.length} published posts (${items.filter((i) => i.surface === "journal").length} journal, ${items.filter((i) => i.surface === "insights").length} insights)`);
    for (const [img, g] of Array.from(groups)) if (g.length > 1) log(`  SHARED by ${g.length} posts: ${img}`);
    for (const [h, keys] of Array.from(byHash)) if (keys.length > 1) log(`  SAME FILE (sha256 ${h.slice(0, 12)}): ${keys.join(", ")}`);
    log(`  no image: ${items.filter((i) => i.effective === "none").length}; generic generated card: ${items.filter((i) => i.effective.startsWith("/api/journal-cover/")).length}`);
    log(`  posts needing a unique image: ${need.length}`);
    if (!process.argv.includes("--apply")) return;

    if (!imageProviders().length) {
      log("no image provider key set (PEXELS_API_KEY / UNSPLASH_ACCESS_KEY / PIXABAY_API_KEY) — nothing changed");
      return;
    }
    const surface = arg("surface");
    const limit = Number(arg("limit") || 20);
    let done = 0;
    for (const it of need.filter((i) => !surface || i.surface === surface).slice(0, limit)) {
      const img = await assignUniqueImage(`${it.surface}-${it.slug}`.slice(0, 90), it.title, it.category, { log });
      if (!img) {
        log(`  ${it.surface}/${it.slug}: no unique image found — left as is`);
        continue;
      }
      if (it.surface === "journal") await prisma.journalPost.update({ where: { slug: it.slug }, data: { coverImage: img.publicPath } });
      else {
        const file = path.join(process.cwd(), "data", "content", `studio-insights-${it.slug}.article.json`);
        const a = JSON.parse(fs.readFileSync(file, "utf8"));
        fs.writeFileSync(file, JSON.stringify({ ...a, coverImage: img.publicPath }, null, 2));
      }
      done++;
      await new Promise((r) => setTimeout(r, 3000)); // stay far below provider rate limits
    }
    log(`applied: ${done} posts got a unique image`);
  } finally {
    await prisma.$disconnect();
  }
}
main();
