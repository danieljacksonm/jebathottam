/**
 * (Re)make host-blog covers as topic-specific scene illustrations (lib/site-blog-cover.ts). Replaces abstract AI art and
 * stock photos; drops the cover (→ designed title + category cover) when no illustration can be made.
 *   npx tsx scripts/site-blog-covers.ts [--dry-run] [--force] [--only=<slug>] [--scene="..."] [--designed]
 * The scene used is stored on the post as coverScene, so a re-run reuses (or --scene overrides) it.
 * Always look at the result: regenerate with --force / a better --scene, or --designed to fall back to the designed cover.
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
import { SITE_BLOG_DIR, SITE_BLOG_KINDS, type SiteBlogKind } from "../lib/site-blog";
import { makeSiteBlogCover, fallbackScene } from "../lib/site-blog-cover";

loadProjectEnv();
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const DRY = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");
const DESIGNED = process.argv.includes("--designed");
const ONLY = arg("only");
const SCENE = arg("scene");

async function main() {
  for (const kind of SITE_BLOG_KINDS as readonly SiteBlogKind[]) {
    const dir = path.join(SITE_BLOG_DIR, kind);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const file = path.join(dir, f);
      const p = JSON.parse(fs.readFileSync(file, "utf8"));
      if (ONLY && p.slug !== ONLY) continue;
      const scene: string = SCENE || p.coverScene || fallbackScene(p.title, p.category || "");
      const next = DESIGNED ? {} : await makeSiteBlogCover(kind, p.slug, p.title, p.category || "", scene, { force: FORCE });
      console.log(`[covers] ${kind}/${p.slug}: ${next.coverImage || "designed cover"}  (${scene})`);
      if (DRY) continue;
      delete p.coverImage; delete p.coverAlt; delete p.coverCaption;
      Object.assign(p, next, { coverScene: scene });
      fs.writeFileSync(file + ".tmp", JSON.stringify(p, null, 2));
      fs.renameSync(file + ".tmp", file);
    }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
