/**
 * Topic-matched Pixabay cover photos for host blogs (self-hosted in data/content-images, served by /api/content-image).
 * Relevance check: a hit is only accepted when Pixabay's own tags share enough topic terms with the query
 * (every query lists its required terms), so unrelated "nice" photos (e.g. a guitar maker for a Canva article) are skipped.
 * No match → caller uses the designed cover. No attribution badge (Pixabay Content License does not require one).
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { IMAGE_DIR, imagePublicPath, loadImageRegistry, usedBy, hashImage, safeImageKey, type ImageEntry } from "./content-quality/unique-images";

export type PixabayHit = { id: number; tags: string; pageURL: string; previewURL: string; webformatURL: string; largeImageURL: string; user: string; likes: number; imageWidth: number; imageHeight: number };
/** A search query plus the terms that must appear in a hit's tags (any `need` terms, at least `min` of them). */
export type PhotoQuery = { q: string; need: string[]; min?: number };

const tagSet = (tags: string) => new Set(tags.toLowerCase().split(/\s*,\s*/).flatMap((t) => [t, ...t.split(/\s+/)]).map((t) => t.replace(/s$/, "")));
export function relevance(hit: Pick<PixabayHit, "tags">, need: string[]): number {
  const t = tagSet(hit.tags);
  return need.filter((n) => t.has(n.toLowerCase().replace(/s$/, ""))).length;
}

export async function searchPixabay(q: string, perPage = 30): Promise<PixabayHit[]> {
  const key = process.env.PIXABAY_API_KEY?.trim();
  if (!key) throw new Error("PIXABAY_API_KEY not set");
  const url = `https://pixabay.com/api/?key=${key}&q=${encodeURIComponent(q)}&image_type=photo&orientation=horizontal&safesearch=true&per_page=${perPage}&min_width=1200&order=popular`;
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "EbenezerDigital-ImageBot/1.0" } });
  if (!r.ok) throw new Error(`pixabay HTTP ${r.status}`);
  return (((await r.json()) as { hits?: PixabayHit[] }).hits || []);
}

/** Ranked, relevance-checked candidates for a list of queries (most specific first). */
export async function pixabayCandidates(queries: PhotoQuery[], limit = 12): Promise<(PixabayHit & { query: string; score: number })[]> {
  const out: (PixabayHit & { query: string; score: number })[] = [];
  const seen = new Set<number>();
  for (const pq of queries) {
    let hits: PixabayHit[] = [];
    try { hits = await searchPixabay(pq.q); } catch { continue; }
    for (const h of hits) {
      if (seen.has(h.id)) continue;
      const score = relevance(h, pq.need);
      if (score < (pq.min ?? 1)) continue;
      seen.add(h.id);
      out.push({ ...h, query: pq.q, score });
    }
    if (out.length >= limit) break;
  }
  return out.sort((a, b) => b.score - a.score || b.likes - a.likes).slice(0, limit);
}

/** Download one hit and store it as the cover for `key` (unique across all articles). */
export async function savePixabayCover(key: string, hit: PixabayHit, query: string): Promise<ImageEntry | null> {
  const k = safeImageKey(key);
  const reg = loadImageRegistry();
  if (usedBy(reg, k, { url: hit.largeImageURL }) || usedBy(reg, k, { url: hit.pageURL })) return null;
  const r = await fetch(hit.largeImageURL, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": "EbenezerDigital-ImageBot/1.0" } });
  if (!r.ok) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  const { sha256, dhash } = await hashImage(buf);
  if (usedBy(reg, k, { sha256, dhash })) return null;
  const sharp = (await import("sharp")).default;
  fs.mkdirSync(IMAGE_DIR, { recursive: true });
  const file = path.join(IMAGE_DIR, `${k}.webp`);
  await sharp(buf).rotate().resize({ width: 1600, height: 900, fit: "cover", position: "attention", withoutEnlargement: true }).webp({ quality: 74, effort: 4 }).toFile(file + ".tmp");
  fs.renameSync(file + ".tmp", file);
  const entry: ImageEntry = { key: k, file, publicPath: imagePublicPath(k), provider: "pixabay", sourceUrl: hit.largeImageURL, pageUrl: hit.pageURL, license: "Pixabay Content License", creator: hit.user, query, sha256, dhash, at: new Date().toISOString() };
  const fresh = loadImageRegistry();
  fresh.entries[k] = entry;
  const reg2 = path.join(IMAGE_DIR, "registry.json");
  fs.writeFileSync(reg2 + ".tmp", JSON.stringify(fresh, null, 1));
  fs.renameSync(reg2 + ".tmp", reg2);
  return entry;
}

/**
 * Blog-servable path for a stored photo: mirrored into data/ai-images/<24 hex>.webp (served by /api/ai-images, the only
 * cover prefix the blog renders). The registry entry in data/content-images stays the source of truth for uniqueness.
 */
export function blogCoverPath(e: ImageEntry): string {
  const hex = crypto.createHash("sha256").update(`pixabay:${e.key}`).digest("hex").slice(0, 24);
  const dir = path.join(process.cwd(), "data", "ai-images");
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(e.file, path.join(dir, `${hex}.webp`));
  return `/api/ai-images/${hex}.webp`;
}

/** Writer helper: best relevance-checked photo or null. Requires score ≥ 2 when the query lists ≥ 2 terms. */
export async function pixabayCoverFor(key: string, queries: PhotoQuery[], log: (...m: unknown[]) => void = () => undefined) {
  const cands = await pixabayCandidates(queries, 8);
  for (const c of cands) {
    try {
      const e = await savePixabayCover(`${key}-${crypto.createHash("md5").update(String(c.id)).digest("hex").slice(0, 6)}`, c, c.query);
      if (e) { log(`  cover: pixabay ${c.id} "${c.query}" tags=${c.tags}`); return e; }
    } catch (err) { log("  cover: pixabay save failed:", (err as Error).message.slice(0, 100)); }
  }
  log("  cover: no relevant pixabay photo");
  return null;
}
