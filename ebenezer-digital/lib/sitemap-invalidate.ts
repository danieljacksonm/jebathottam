import { mkdirSync, utimesSync, writeFileSync, existsSync } from "fs";
import path from "path";

/** Mark every cached sitemap of `host` stale (see lib/sitemap-disk-cache.ts). Safe to call from CLI scripts. */
export function invalidateSitemaps(host: string): void {
  try {
    const dir = process.env.SITEMAP_CACHE_DIR || path.join(process.cwd(), "data", "sitemap-cache");
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${host.toLowerCase().replace(/^www\./, "")}.invalidate`);
    if (!existsSync(file)) writeFileSync(file, "");
    const now = new Date();
    utimesSync(file, now, now);
  } catch {
    /* best effort */
  }
}
