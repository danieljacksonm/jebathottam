import fs from "fs";
import path from "path";
import type { CatalogProduct } from "@/app/catalog/types";
import { listActiveProducts } from "@/lib/catalog/query";
import { loadCatalogStore } from "@/lib/catalog/repository";

const DAY = 24 * 60 * 60 * 1000;
const CLICK_LOG = path.join(process.cwd(), "data", "interest-clicks.jsonl");

function recency(createdAt: string): number {
  const age = Date.now() - new Date(createdAt).getTime();
  if (!Number.isFinite(age) || age < 0 || age > 45 * DAY) return 0;
  return age < 14 * DAY ? 1 : 0.45;
}

function eventWeight(type: string): number {
  if (type === "affiliate_click") return 5;
  if (type === "compare") return 2;
  if (type === "product_view") return 1;
  return 0;
}

export type RisingProduct = { product: CatalogProduct; score: number };
export type RisingCompare = { slug: string; name: string; score: number };

/** Products people are opening and buying, newest interest first. */
export function risingCatalogProducts(limit = 8): RisingProduct[] {
  const scores = new Map<string, number>();
  for (const event of loadCatalogStore().events) {
    const id = event.productId;
    if (!id || id.startsWith("pc:")) continue;
    const weight = eventWeight(event.type) * recency(event.createdAt);
    if (!weight) continue;
    scores.set(id, (scores.get(id) || 0) + weight);
  }
  for (const click of readClicks()) {
    const slug = slugFromHref(click.href, "/p/");
    if (!slug) continue;
    scores.set(`slug:${slug}`, (scores.get(`slug:${slug}`) || 0) + recency(click.ts));
  }
  const active = listActiveProducts();
  const byId = new Map(active.map((product) => [product.id, product]));
  const bySlug = new Map(active.map((product) => [product.slug, product]));
  const merged = new Map<string, { product: CatalogProduct; score: number }>();
  for (const [key, score] of scores) {
    const product = key.startsWith("slug:") ? bySlug.get(key.slice(5)) : byId.get(key);
    if (!product) continue;
    const prev = merged.get(product.id);
    merged.set(product.id, { product, score: (prev?.score || 0) + score });
  }
  return [...merged.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Price-compare rows people click through to a store. */
export function risingComparedProducts(limit = 6): RisingCompare[] {
  const file = path.join(process.cwd(), "data", "price-compare", "products.json");
  let rows: { id: string; slug: string; name: string }[] = [];
  try {
    rows = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return [];
  }
  const byId = new Map(rows.map((row) => [row.id, row]));
  const scores = new Map<string, number>();
  for (const event of loadCatalogStore().events) {
    if (!event.productId?.startsWith("pc:")) continue;
    const weight = eventWeight(event.type) * recency(event.createdAt);
    if (!weight) continue;
    const id = event.productId.slice(3);
    scores.set(id, (scores.get(id) || 0) + weight);
  }
  for (const click of readClicks()) {
    const slug = slugFromHref(click.href, "/prices/p/");
    if (!slug) continue;
    const row = rows.find((item) => item.slug === slug);
    if (!row) continue;
    scores.set(row.id, (scores.get(row.id) || 0) + recency(click.ts));
  }
  return [...scores.entries()]
    .map(([id, score]) => {
      const row = byId.get(id);
      return row ? { slug: row.slug, name: row.name, score } : null;
    })
    .filter((row): row is RisingCompare => !!row)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

function slugFromHref(href: string, marker: string): string | null {
  const pathOnly = href.split("?")[0] || "";
  const at = pathOnly.indexOf(marker);
  if (at < 0) return null;
  const slug = pathOnly.slice(at + marker.length).split("/")[0];
  if (!slug || slug.length > 160) return null;
  return decodeURIComponent(slug);
}

function readClicks(): { ts: string; href: string }[] {
  try {
    const text = fs.readFileSync(CLICK_LOG, "utf8");
    const lines = text.trim().split("\n").slice(-4000);
    const out: { ts: string; href: string }[] = [];
    for (const line of lines) {
      try {
        const row = JSON.parse(line) as { ts?: string; href?: string };
        if (row.ts && row.href) out.push({ ts: row.ts, href: row.href });
      } catch {
        /* skip a bad line */
      }
    }
    return out;
  } catch {
    return [];
  }
}
