/**
 * Disk-backed cache for every sitemap route (GSC "Couldn't fetch" fix).
 *
 * Googlebot gives up on sitemaps that take more than a few seconds. Building news/info/journal
 * sitemaps can take 20-90 s right after a restart, so every sitemap response is:
 *   1. served from memory, else from data/sitemap-cache/<host><path>.json (survives restarts/deploys),
 *   2. refreshed in the background when older than its TTL (stale-while-revalidate),
 *   3. built inline only when no copy exists at all (first ever request).
 * Query strings are ignored, so /sitemap.xml and /sitemap.xml?v=3 share one entry.
 * Only valid 200 XML bodies are cached; 404/503 always pass straight through.
 * scripts/warm-sitemaps.sh (cron) requests every sitemap so refreshes happen off Googlebot's clock.
 */
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { promises as fsp } from "fs";
import path from "path";
import { requestHostFromHeaders } from "@/lib/site-url";

const DIR = process.env.SITEMAP_CACHE_DIR || path.join(process.cwd(), "data", "sitemap-cache");

type Entry = { at: number; body: string; contentType: string; cacheControl: string };

const mem = new Map<string, Entry>();
const inflight = new Map<string, Promise<Entry | null>>();
const queued = new Set<string>();
let bgQueue: Promise<unknown> = Promise.resolve();

function cacheKey(request: NextRequest): string {
  const host = (requestHostFromHeaders(request.headers) || "unknown")
    .toLowerCase()
    .split(":")[0]
    .replace(/^www\./, "");
  const pathname = new URL(request.url).pathname || "/";
  return `${host}${pathname}`.replace(/[^a-z0-9._-]+/gi, "_").slice(0, 200);
}

const fileFor = (key: string) => path.join(DIR, `${key}.json`);

async function readDisk(key: string): Promise<Entry | null> {
  try {
    const e = JSON.parse(await fsp.readFile(fileFor(key), "utf8")) as Entry;
    return e && typeof e.body === "string" && e.body.length > 0 && typeof e.at === "number" ? e : null;
  } catch {
    return null;
  }
}

async function writeDisk(key: string, e: Entry): Promise<void> {
  try {
    await fsp.mkdir(DIR, { recursive: true });
    const file = fileFor(key);
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify(e));
    await fsp.rename(tmp, file);
  } catch (error) {
    console.error("[sitemap-cache] write failed", key, (error as Error).message);
  }
}

function looksLikeSitemap(body: string): boolean {
  return body.includes("<urlset") || body.includes("<sitemapindex");
}

async function remember(key: string, res: Response): Promise<Entry | null> {
  if (res.status !== 200) return null;
  const body = await res.text();
  if (!looksLikeSitemap(body)) return null;
  const e: Entry = {
    at: Date.now(),
    body,
    contentType: res.headers.get("content-type") || "application/xml; charset=utf-8",
    cacheControl: res.headers.get("cache-control") || "public, max-age=300",
  };
  mem.set(key, e);
  await writeDisk(key, e);
  return e;
}

function refresh(key: string, build: () => Promise<Response>): Promise<Entry | null> {
  const running = inflight.get(key);
  if (running) return running;
  const p = (async () => remember(key, await build()))()
    .catch((error) => {
      console.error("[sitemap-cache] refresh failed", key, (error as Error).message);
      return null;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

function respond(e: Entry, state: "hit" | "stale"): NextResponse {
  return new NextResponse(e.body, {
    status: 200,
    headers: {
      "Content-Type": e.contentType,
      "Cache-Control": e.cacheControl,
      "X-Sitemap-Cache": state,
      "Last-Modified": new Date(e.at).toUTCString(),
    },
  });
}

/**
 * Content writers (journal/com-blog/news explainers) touch data/sitemap-cache/<host>.invalidate when they
 * publish; any cached sitemap for that host built before that moment is treated as stale.
 */
const invCache = new Map<string, { checked: number; at: number }>();
async function invalidatedAt(key: string): Promise<number> {
  const host = key.split("_")[0];
  const hit = invCache.get(host);
  if (hit && Date.now() - hit.checked < 30_000) return hit.at;
  let at = 0;
  try {
    at = (await fsp.stat(path.join(DIR, `${host}.invalidate`))).mtimeMs;
  } catch {
    /* no marker */
  }
  invCache.set(host, { checked: Date.now(), at });
  return at;
}

/** Serve a sitemap from memory/disk instantly; rebuild in the background when older than ttlMs. */
export async function serveCachedSitemap(
  request: NextRequest,
  ttlMs: number,
  build: () => Promise<Response>
): Promise<Response> {
  const key = cacheKey(request);
  let e = mem.get(key) || null;
  if (!e) {
    e = await readDisk(key);
    if (e) mem.set(key, e);
  }
  if (e) {
    const stale = Date.now() - e.at > ttlMs || e.at < (await invalidatedAt(key));
    if (stale && !inflight.has(key) && !queued.has(key)) {
      // Background rebuilds run one at a time, after this response is flushed, so a crawler
      // (or the warm cron) hitting many stale sitemaps never stacks up parallel heavy builds.
      queued.add(key);
      bgQueue = bgQueue
        .then(() => new Promise((r) => setTimeout(r, 250)))
        .then(() => refresh(key, build))
        .catch(() => null)
        .finally(() => queued.delete(key));
      return respond(e, "stale");
    }
    return respond(e, "hit");
  }
  // First ever request for this URL: build inline (and keep a copy for next time).
  const res = await build();
  if (res.status === 200) {
    const copy = res.clone();
    void remember(key, copy).catch(() => null);
  }
  return res;
}
