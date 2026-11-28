import fs from "fs";
import path from "path";
import { HISTORY_DIR, LATEST_FILE, PRODUCTS_FILE } from "./paths";
import { allStores } from "./offers";
import { STORE_ORDER, type HistoryPoint, type LatestFile, type PcCategory, type PcProduct, type StoreId, type StorePrice } from "./types";

/** Prices older than this are not shown as live (refresh runs every 6h). */
export const STALE_MS = 26 * 60 * 60 * 1000;

const memo = new Map<string, { mtime: number; v: unknown }>();
function readJson<T>(file: string, fallback: T): T {
  try {
    const m = fs.statSync(file).mtimeMs;
    const hit = memo.get(file);
    if (hit && hit.mtime === m) return hit.v as T;
    const v = JSON.parse(fs.readFileSync(file, "utf8")) as T;
    memo.set(file, { mtime: m, v });
    return v;
  } catch {
    return fallback;
  }
}

export const getPcProducts = () => readJson<PcProduct[]>(PRODUCTS_FILE, []);
export const getLatest = () => readJson<LatestFile>(LATEST_FILE, { updatedAt: "", prices: {}, runs: [] });
export const getPcProduct = (slug: string) => getPcProducts().find((p) => p.slug === slug);
export const getPcByCategory = (c: PcCategory) => getPcProducts().filter((p) => p.category === c);

export type Row = {
  store: StoreId;
  url: string;
  priceKind: "exact" | "from";
  /** Shown price: only a real, fresh, in-stock price from the store page. */
  price?: number;
  /** Link-only store (exact-model search, no price read). */
  linkOnly?: boolean;
  /** amazon.com USD price (verified US listing only) for visitors outside India. */
  usd?: number;
  state: "live" | "out_of_stock" | "stale" | "unknown";
  checkedAt?: string;
  lastOkAt?: string;
};
export type Comparison = { rows: Row[]; lowest?: Row; low?: number; high?: number; liveCount: number; checkedAt?: string };

/** Order for rows WITHOUT a price only: stores where our affiliate link is live come first (Amazon, Cuelinks-live). */
const UNPRICED_ORDER: StoreId[] = ["amazon", "tatacliq", "vijaysales", "shopsy", "oppo", "realme", "lenovo", "asus", "boat", "noise", "oneplus", "flipkart", "croma", "aliexpress", "hp", "dell"];
const unpricedRank = (s: StoreId) => {
  const i = UNPRICED_ORDER.indexOf(s);
  return i < 0 ? 99 : i;
};

export function compare(p: PcProduct, now = Date.now()): Comparison {
  const prices = getLatest().prices[p.id] || {};
  const rows: Row[] = [];
  const links = allStores(p);
  for (const s of STORE_ORDER) {
    const link = links[s];
    if (!link) continue;
    const sp: StorePrice | undefined = prices[s];
    const row: Row = { store: s, url: link.url, priceKind: link.priceKind || "exact", checkedAt: sp?.checkedAt, lastOkAt: sp?.lastOkAt, state: "unknown" };
    if (sp?.status === "ok" && sp.price && now - Date.parse(sp.checkedAt) < STALE_MS) {
      row.price = sp.price;
      row.state = "live";
    } else if (sp?.status === "out_of_stock" && now - Date.parse(sp.checkedAt) < STALE_MS) row.state = "out_of_stock";
    else if (sp?.lastOkPrice) {
      // Keep the last Amazon (and other store) price on the page when a refresh is late.
      row.price = sp.lastOkPrice;
      row.state = "stale";
    } else if (sp?.lastOkAt) row.state = "stale";
    if (link.kind === "search") row.linkOnly = true;
    if (s === "amazon") {
      const us = prices.amazon_us;
      if (link.usAsin && us?.status === "ok" && us.price && now - Date.parse(us.checkedAt) < STALE_MS) row.usd = us.price;
    }
    rows.push(row);
  }
  // Lowest / range use exact-variant live prices only (brand-store "from" prices are excluded).
  const exact = rows.filter((r) => r.state === "live" && r.priceKind === "exact" && r.price);
  const sorted = [...exact].sort((a, b) => a.price! - b.price!);
  const checked = rows.map((r) => r.checkedAt).filter(Boolean).sort().pop();
  return {
    // Priced rows by price; rows without a price (nothing to rank on) list partner stores first.
    rows: rows.sort((a, b) => (a.price ?? 1e12 + unpricedRank(a.store)) - (b.price ?? 1e12 + unpricedRank(b.store))),
    lowest: sorted[0],
    low: sorted[0]?.price,
    high: sorted[sorted.length - 1]?.price,
    liveCount: exact.length,
    checkedAt: checked,
  };
}

export function history(id: string, days = 60): HistoryPoint[] {
  try {
    const f = path.join(HISTORY_DIR, `${id.replace(/[^a-z0-9-]/g, "")}.jsonl`);
    const cutoff = Date.now() - days * 864e5;
    return fs
      .readFileSync(f, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as HistoryPoint)
      .filter((h) => Date.parse(h.t) >= cutoff);
  } catch {
    return [];
  }
}

export function ago(iso?: string, now = Date.now()): string {
  if (!iso) return "not checked yet";
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} hour${h === 1 ? "" : "s"} ago`;
  return `${Math.round(h / 24)} days ago`;
}

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
export const usd = (n: number) => "$" + n.toLocaleString("en-US");

export const checkedLabel = (iso?: string) => (iso ? `Checked ${ago(iso)}` : "Price check pending");
