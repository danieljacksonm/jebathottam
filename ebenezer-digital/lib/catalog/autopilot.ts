/**
 * Product autopilot data (products.ebenezerdigital.com).
 * Read at request time so the cron job can add pages without a rebuild.
 *  - data/catalog-best-pages.json   AI-written intros for "best X under ₹Y" pages
 *  - data/product-suggestions.json  suggestions waiting for human review (no API keys yet)
 *  - data/price-history.json        prices seen via the official Amazon Creators API only
 *  - data/promo-queue/*.json|png    social captions + cards for review (never auto-posted)
 */
import fs from "fs";
import path from "path";
import { BUDGET_BANDS } from "./bands";

const DATA = path.join(process.cwd(), "data");
export const PROMO_DIR = path.join(DATA, "promo-queue");

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8")) as T;
  } catch {
    return fallback;
  }
}

export type BestPage = {
  slug: string; // e.g. smartphones-under-15k
  categoryId: string;
  band: string; // BUDGET_BANDS key
  title: string;
  intro: string; // AI-written, markdown-lite (paragraphs)
  checklist: string[];
  updatedAt: string;
};

export function bestSlug(categoryId: string, band: string) {
  return `${categoryId}-${band}`;
}

/** Bands are cumulative: "under ₹15,000" includes phones in the under-10k band. */
export function bandsAtOrBelow(band: string): string[] {
  const max = BUDGET_BANDS[band]?.max ?? 0;
  return Object.entries(BUDGET_BANDS).filter(([, b]) => b.max <= max).map(([k]) => k);
}

export function listBestPages(): BestPage[] {
  return readJson<BestPage[]>("catalog-best-pages.json", []);
}
export function getBestPage(slug: string): BestPage | undefined {
  return listBestPages().find((p) => p.slug === slug);
}

export type Suggestion = {
  id: string;
  name: string;
  brand: string;
  categoryId: string;
  band?: string;
  why: string;
  searchUrl: string; // tagged Amazon.in search link (no invented ASIN)
  status: "pending" | "approved" | "rejected";
  createdAt: string;
};
export function listSuggestions(): Suggestion[] {
  return readJson<Suggestion[]>("product-suggestions.json", []);
}

export type PricePoint = { at: string; amount: number };
export function priceHistory(): Record<string, PricePoint[]> {
  return readJson<Record<string, PricePoint[]>>("price-history.json", {});
}
/** Real drops only: latest API price at least 5% under the previous highest seen in 30 days. */
export function listPriceDrops(): { productId: string; now: number; was: number; at: string }[] {
  const out: { productId: string; now: number; was: number; at: string }[] = [];
  const cutoff = Date.now() - 30 * 864e5;
  for (const [productId, pts] of Object.entries(priceHistory())) {
    const recent = pts.filter((p) => Date.parse(p.at) >= cutoff);
    if (recent.length < 2) continue;
    const last = recent[recent.length - 1];
    const was = Math.max(...recent.slice(0, -1).map((p) => p.amount));
    if (last.amount <= was * 0.95) out.push({ productId, now: last.amount, was, at: last.at });
  }
  return out;
}

export type PromoItem = {
  id: string;
  productId?: string;
  kind: "new-product" | "best-page";
  url: string;
  image?: string; // file name inside data/promo-queue
  captions: { platform: string; text: string }[];
  createdAt: string;
  status: "review";
};
export function listPromoQueue(): PromoItem[] {
  try {
    return fs
      .readdirSync(PROMO_DIR)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(fs.readFileSync(path.join(PROMO_DIR, f), "utf8")) as PromoItem)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}
