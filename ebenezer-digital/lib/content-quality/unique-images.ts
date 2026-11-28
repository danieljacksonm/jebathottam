/**
 * Unique, topic-relevant, licence-safe cover images for auto-written articles
 * (journal, .com insights, future tools/.net/store writers).
 *
 * - Providers (free licences that need no visible credit; attribution is still stored):
 *   Pexels (PEXELS_API_KEY), Unsplash (UNSPLASH_ACCESS_KEY), Pixabay (PIXABAY_API_KEY).
 *   Openverse/Wikimedia were tested and rejected: results for business/tech topics were off-topic.
 * - Uniqueness: a registry of every image used (source URL, page URL, sha256 of the file and a
 *   64-bit difference hash) — an image already used by another article is rejected even if it
 *   comes from a different URL or size.
 * - Stored locally as optimized WebP in data/content-images/<key>.webp and served by
 *   /api/content-image/<key>.webp (works for images added after a build).
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { createRequire } from "module";

export const IMAGE_DIR = path.join(process.cwd(), "data", "content-images");
const REGISTRY = path.join(IMAGE_DIR, "registry.json");

export type ImageEntry = {
  key: string;
  file: string;
  publicPath: string;
  provider: string;
  sourceUrl: string;
  pageUrl: string;
  license: string;
  creator?: string;
  query: string;
  sha256: string;
  dhash: string;
  at: string;
};
type Registry = { entries: Record<string, ImageEntry> };

export function loadImageRegistry(): Registry {
  try {
    return JSON.parse(fs.readFileSync(REGISTRY, "utf8")) as Registry;
  } catch {
    return { entries: {} };
  }
}
function saveRegistry(r: Registry) {
  fs.mkdirSync(IMAGE_DIR, { recursive: true });
  const tmp = `${REGISTRY}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(r, null, 1));
  fs.renameSync(tmp, REGISTRY);
}

export const imagePublicPath = (key: string) => `/api/content-image/${key}.webp`;
export const safeImageKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);

/* sharp is not a dependency of this app; reuse the copy installed for a sibling app on the VPS. */
function loadSharp(): any {
  const tries = [process.env.SHARP_PATH, "sharp", "/home/dani/agntix-template/node_modules/sharp", "/home/dani/Rajusticker/node_modules/sharp"].filter(Boolean) as string[];
  const req = createRequire(__filename);
  for (const t of tries) {
    try {
      return req(t);
    } catch {
      /* next */
    }
  }
  throw new Error("sharp not found (set SHARP_PATH)");
}

const STOP = new Set(
  "a an the and or of to in on for with by at from is are be can do does how what why which when should your you my i it its this that these those vs versus into about as up out more most simple simply easy guide tips ways best way step steps india indian small business businesses home people everyday need know really explained checklist common mistakes week use using get new free daily nothing doing today tomorrow".split(" ")
);
const CATEGORY_TERMS: [RegExp, string][] = [
  [/\b(ai|chatbot|chat assistant|gpt|artificial intelligence)\b/i, "artificial intelligence laptop"],
  [/\b(power|electricity|electric|solar|inverter|battery)\b/i, "electricity power"],
  [/\b(invoice|billing|gst)\b/i, "invoice paperwork desk"],
  [/\b(pos|checkout|cash register)\b/i, "retail checkout counter"],
  [/\b(padlock|https|ssl)\b/i, "padlock browser security"],
  [/\b(payment|payments|upi|bank|bill|billing|gst|invoice)\b/i, "digital payment"],
  [/\b(cyber|scam|fraud|phishing|password|security)\b/i, "cyber security"],
  [/\b(canonical|sitemap|robots\.txt|indexing|schema)\b/i, "website seo laptop"],
  [/\b(core web vitals|page speed|lighthouse|performance)\b/i, "website performance laptop"],
  [/\b(mobile.?first|responsive)\b/i, "smartphone website design"],
  [/\b(backup|backups|restore)\b/i, "server backup computer"],
  [/\b\bdns\b/i, "network server internet"],
  [/\b(ssl|https|certificate|tls)\b/i, "secure lock website"],
  [/\b(redirect|301|404|broken link)\b/i, "website browser"],
  [/\b(cdn|cache|caching)\b/i, "server datacenter"],
  [/\b(wordpress|cms)\b/i, "wordpress website"],
  [/\b(accessibility|a11y|wcag)\b/i, "accessibility laptop"],
  [/\b(privacy|gdpr|cookie)\b/i, "privacy security laptop"],
  [/\b(analytics|metrics|kpi)\b/i, "business analytics dashboard"],
  [/\b(email|newsletter)\b/i, "email laptop office"],
  [/\b(phone|mobile|internet|wifi|5g|sim)\b/i, "smartphone"],
  [/\b(domain|website|web|seo|html|hosting|java|software)\b/i, "website laptop"],
  [/\b(travel|tour|trip|booking)\b/i, "travel"],
  [/\b(church|ministry)\b/i, "church"],
  [/\b(shop|store|retail|pos)\b/i, "small shop"],
];

/** Search queries from the title (most specific first), then a category fallback. */
export function imageQueries(title: string, category = ""): string[] {
  const words = (title.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => !STOP.has(w) && w.length > 2);
  const cats: string[] = [];
  for (const [re, term] of CATEGORY_TERMS) if (re.test(`${title} ${category}`)) cats.push(term);
  // Prefer topic/category phrases first so SEO filler titles ("canonical urls this week") do not
  // match literal Pixabay hits for "urls" / "vitals" / "doing".
  const out = [...cats, words.slice(0, 3).join(" "), words.slice(0, 2).join(" "), category.toLowerCase()];
  return Array.from(new Set(out.map((q) => q.trim()).filter((q) => q.length > 2)));
}

type Candidate = { provider: string; url: string; pageUrl: string; license: string; creator?: string };

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20_000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": "EbenezerDigital-ImageBot/1.0", ...headers }, signal: ctl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

type Provider = { name: string; search: (q: string, page: number) => Promise<Candidate[]> };
export function imageProviders(): Provider[] {
  const out: Provider[] = [];
  const pexels = process.env.PEXELS_API_KEY?.trim();
  if (pexels)
    out.push({
      name: "pexels",
      search: async (q, page) => {
        const d = (await getJson(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&orientation=landscape&per_page=15&page=${page}`, { Authorization: pexels })) as {
          photos?: { src: { original: string; large2x: string }; url: string; photographer: string }[];
        };
        return (d.photos || []).map((p) => ({ provider: "pexels", url: p.src.large2x || p.src.original, pageUrl: p.url, license: "Pexels License", creator: p.photographer }));
      },
    });
  const unsplash = process.env.UNSPLASH_ACCESS_KEY?.trim();
  if (unsplash)
    out.push({
      name: "unsplash",
      search: async (q, page) => {
        const d = (await getJson(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&orientation=landscape&per_page=15&page=${page}&content_filter=high`, { Authorization: `Client-ID ${unsplash}` })) as {
          results?: { urls: { regular: string; raw: string }; links: { html: string }; user: { name: string } }[];
        };
        return (d.results || []).map((p) => ({ provider: "unsplash", url: `${p.urls.raw}&w=1600&fm=jpg&q=80`, pageUrl: p.links.html, license: "Unsplash License", creator: p.user?.name }));
      },
    });
  const pixabay = process.env.PIXABAY_API_KEY?.trim();
  if (pixabay)
    out.push({
      name: "pixabay",
      search: async (q, page) => {
        const d = (await getJson(`https://pixabay.com/api/?key=${pixabay}&q=${encodeURIComponent(q)}&image_type=photo&orientation=horizontal&safesearch=true&per_page=15&page=${page}&min_width=1200`)) as {
          hits?: { largeImageURL: string; pageURL: string; user: string }[];
        };
        return (d.hits || []).map((p) => ({ provider: "pixabay", url: p.largeImageURL, pageUrl: p.pageURL, license: "Pixabay Content License", creator: p.user }));
      },
    });
  return out;
}

const norm = (u: string) => u.replace(/[?#].*$/, "");
function hamming(a: string, b: string): number {
  let n = 0;
  for (let i = 0; i < a.length; i += 2) {
    let x = parseInt(a.slice(i, i + 2), 16) ^ parseInt(b.slice(i, i + 2), 16);
    while (x) {
      n += x & 1;
      x >>= 1;
    }
  }
  return n;
}
async function dhashOf(sharp: any, buf: Buffer): Promise<string> {
  const px: Buffer = await sharp(buf).grayscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let bits = "";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits += px[y * 9 + x] > px[y * 9 + x + 1] ? "1" : "0";
  return BigInt(`0b${bits}`).toString(16).padStart(16, "0");
}

/** Hash an existing image file (for audits of images already on disk). */
export async function hashImage(buf: Buffer): Promise<{ sha256: string; dhash: string }> {
  return { sha256: crypto.createHash("sha256").update(buf).digest("hex"), dhash: await dhashOf(loadSharp(), buf) };
}

/** Is this image (by URL, file hash or near-identical picture) already used by another key? */
export function usedBy(reg: Registry, key: string, c: { url?: string; sha256?: string; dhash?: string }): string | null {
  for (const e of Object.values(reg.entries)) {
    if (e.key === key) continue;
    if (c.url && (norm(e.sourceUrl) === norm(c.url) || norm(e.pageUrl) === norm(c.url))) return e.key;
    if (c.sha256 && e.sha256 === c.sha256) return e.key;
    if (c.dhash && hamming(e.dhash, c.dhash) <= 4) return e.key;
  }
  return null;
}

/**
 * Find, download and store a cover image no other article uses. Returns null if no provider key
 * is configured or nothing suitable was found (callers keep their existing cover).
 */
export async function assignUniqueImage(
  key: string,
  title: string,
  category: string,
  opts: { log?: (...m: unknown[]) => void; maxCandidates?: number } = {}
): Promise<ImageEntry | null> {
  const log = opts.log || (() => undefined);
  const providers = imageProviders();
  if (!providers.length) {
    log("  image: no image provider key (PEXELS_API_KEY / UNSPLASH_ACCESS_KEY / PIXABAY_API_KEY) — skipped");
    return null;
  }
  const sharp = loadSharp();
  const reg = loadImageRegistry();
  const existing = reg.entries[key];
  if (existing && fs.existsSync(existing.file)) return existing;
  let tried = 0;
  for (const q of imageQueries(title, category)) {
    for (const p of providers) {
      for (const page of [1, 2]) {
        let cands: Candidate[] = [];
        try {
          cands = await p.search(q, page);
        } catch (e) {
          log(`  image: ${p.name} "${q}" failed: ${(e as Error).message}`);
          break;
        }
        for (const c of cands) {
          if (usedBy(reg, key, { url: c.url }) || usedBy(reg, key, { url: c.pageUrl })) continue;
          if (++tried > (opts.maxCandidates || 30)) return null;
          let buf: Buffer;
          try {
            const ctl = new AbortController();
            const t = setTimeout(() => ctl.abort(), 30_000);
            const r = await fetch(c.url, { signal: ctl.signal, headers: { "User-Agent": "EbenezerDigital-ImageBot/1.0" } }).finally(() => clearTimeout(t));
            if (!r.ok) continue;
            buf = Buffer.from(await r.arrayBuffer());
            if (buf.length < 20_000 || buf.length > 25_000_000) continue;
          } catch {
            continue;
          }
          const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
          const dhash = await dhashOf(sharp, buf);
          const dup = usedBy(reg, key, { sha256, dhash });
          if (dup) {
            log(`  image: candidate already used by ${dup} — skipped`);
            continue;
          }
          fs.mkdirSync(IMAGE_DIR, { recursive: true });
          const file = path.join(IMAGE_DIR, `${key}.webp`);
          await sharp(buf).rotate().resize({ width: 1600, height: 900, fit: "cover", position: "attention", withoutEnlargement: true }).webp({ quality: 72, effort: 4 }).toFile(file);
          const entry: ImageEntry = {
            key,
            file,
            publicPath: imagePublicPath(key),
            provider: c.provider,
            sourceUrl: c.url,
            pageUrl: c.pageUrl,
            license: c.license,
            creator: c.creator,
            query: q,
            sha256,
            dhash,
            at: new Date().toISOString(),
          };
          const fresh = loadImageRegistry();
          fresh.entries[key] = entry;
          saveRegistry(fresh);
          log(`  image: ${key} ← ${c.provider} "${q}" (${c.pageUrl})`);
          return entry;
        }
      }
    }
  }
  return null;
}
