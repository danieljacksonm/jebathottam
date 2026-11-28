/**
 * Pick a topic-matched Pixabay cover for one published host-blog post (human-in-the-loop backfill).
 *   npx tsx scripts/site-blog-pixabay.ts --slug=<slug> --q="query|need1,need2" [--q=...] --list   # previews → /tmp/pix/<slug>/
 *   npx tsx scripts/site-blog-pixabay.ts --slug=<slug> --pick=<pixabayId> --q=...                   # store as cover
 *   npx tsx scripts/site-blog-pixabay.ts --slug=<slug> --designed                                   # drop photo → designed cover
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
import { SITE_BLOG_DIR, SITE_BLOG_KINDS } from "../lib/site-blog";
import { blogCoverPath, pixabayCandidates, savePixabayCover, type PhotoQuery } from "../lib/site-blog-pixabay";

loadProjectEnv();
const args = process.argv.slice(2);
const one = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const slug = one("slug")!;
const queries: PhotoQuery[] = args.filter((a) => a.startsWith("--q=")).map((a) => { const [q, need = ""] = a.slice(4).split("|"); return { q, need: need.split(",").filter(Boolean), min: 1 }; });

async function main() {
  const kind = SITE_BLOG_KINDS.find((k) => fs.existsSync(path.join(SITE_BLOG_DIR, k, `${slug}.json`)));
  if (!kind) throw new Error("post not found");
  const file = path.join(SITE_BLOG_DIR, kind, `${slug}.json`);
  const post = JSON.parse(fs.readFileSync(file, "utf8"));
  const save = (patch: Record<string, unknown>) => { delete post.coverImage; delete post.coverAlt; delete post.coverCaption; Object.assign(post, patch); fs.writeFileSync(file + ".tmp", JSON.stringify(post, null, 2)); fs.renameSync(file + ".tmp", file); };
  if (args.includes("--designed")) { save({}); console.log("designed cover"); return; }
  const cands = await pixabayCandidates(queries, 16);
  if (args.includes("--list")) {
    const dir = `/tmp/pix/${slug}`; fs.mkdirSync(dir, { recursive: true });
    for (const c of cands) {
      const r = await fetch(c.webformatURL); fs.writeFileSync(`${dir}/${c.id}.jpg`, Buffer.from(await r.arrayBuffer()));
      console.log(`${c.id}\tscore=${c.score}\tlikes=${c.likes}\t${c.query}\t${c.tags}`);
    }
    return;
  }
  const id = Number(one("pick"));
  const hit = cands.find((c) => c.id === id);
  if (!hit) throw new Error("pick not among relevance-checked candidates");
  const e = await savePixabayCover(`site-blog-${kind}-${slug}`.slice(0, 80) + `-px${id}`.slice(0, 10), hit, hit.query);
  if (!e) throw new Error("save failed / duplicate");
  save({ coverImage: blogCoverPath(e), coverAlt: post.title, coverSource: { provider: "pixabay", pageUrl: hit.pageURL, creator: hit.user, license: "Pixabay Content License" } });
  console.log("saved", post.coverImage);
}
main().catch((e) => { console.error(String(e).replace(/key=[^&\s]+/g, "key=***")); process.exit(1); });
