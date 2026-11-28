/**
 * Refresh prices for every product × store (cron, every 6h). Polite: one request at a time per host with
 * randomized 5–12s gaps, robots.txt respected, captcha/blocks → mark stale and back off (never bypassed).
 *   npx tsx scripts/price-compare/refresh.ts [--limit=N]
 */
import fs from "fs";
import path from "path";
import { politeGet, hostStats } from "./http";
import { parseAmazonProduct, parseFlipkart, parseOnePlus, type Extracted } from "../../lib/price-compare/extract";
import { HISTORY_DIR, LATEST_FILE, PRODUCTS_FILE } from "../../lib/price-compare/paths";
import type { LatestFile, PcProduct, StoreId, StorePrice } from "../../lib/price-compare/types";

const LIMIT = Number(process.argv.find((a) => a.startsWith("--limit="))?.split("=")[1] || 1e9);
const PARSERS: Partial<Record<StoreId, (h: string) => Extracted>> = { amazon: parseAmazonProduct, flipkart: parseFlipkart, oneplus: parseOnePlus };

const products: PcProduct[] = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8")).slice(0, LIMIT);
const latest: LatestFile = fs.existsSync(LATEST_FILE) ? JSON.parse(fs.readFileSync(LATEST_FILE, "utf8")) : { updatedAt: "", prices: {}, runs: [] };
fs.mkdirSync(HISTORY_DIR, { recursive: true });
const startedAt = new Date().toISOString();
let pidFixed = false;
const perStore: Record<string, { ok: number; blocked: number; error: number; noPrice: number }> = {};

function save() {
  latest.updatedAt = new Date().toISOString();
  const tmp = `${LATEST_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(latest));
  fs.renameSync(tmp, LATEST_FILE);
}

async function check(p: PcProduct, store: StoreId) {
  const link = p.stores[store];
  if (!link) return;
  const prev = latest.prices[p.id]?.[store];
  const now = new Date().toISOString();
  const r = await politeGet(link.url);
  const ps = (perStore[store] ||= { ok: 0, blocked: 0, error: 0, noPrice: 0 });
  let next: StorePrice;
  if (r.disallowed) next = { status: "disallowed", checkedAt: now };
  else if (r.blocked) { ps.blocked++; next = { status: "blocked", checkedAt: now, note: r.blocked }; }
  else if (!r.html) { ps.error++; next = { status: "error", checkedAt: now, note: r.error }; }
  else {
    const parse = PARSERS[store];
    if (!parse) return;
    const ex = parse(r.html);
    // Variant guard: the page must still show our storage size (Flipkart itm URLs can fall back to another variant).
    if (ex.price && p.storageGb && (store === "flipkart" || store === "amazon") && ex.title && (p.category === "smartphones" || p.category === "laptops")) {
      const st = p.storageGb >= 1024 ? `${p.storageGb / 1024}\\s?TB` : `${p.storageGb}\\s?GB`;
      if (!new RegExp(`\\b${st}\\b`, "i").test(ex.title)) { ex.price = undefined; ex.reason = "variant_mismatch"; }
    }
    if (store === "flipkart" && ex.price && ex.sku && !/[?&]pid=/.test(link.url)) { link.url += `?pid=${ex.sku}`; pidFixed = true; }
    if (ex.price) { ps.ok++; next = { status: "ok", price: ex.price, inStock: ex.inStock !== false, checkedAt: now }; }
    else if (ex.inStock === false) { ps.ok++; next = { status: "out_of_stock", inStock: false, checkedAt: now }; }
    else { ps.noPrice++; next = { status: "no_price", checkedAt: now, note: ex.reason }; }
  }
  if (next.status === "ok") { next.lastOkAt = now; next.lastOkPrice = next.price; }
  else { next.lastOkAt = prev?.lastOkAt; next.lastOkPrice = prev?.lastOkPrice; }
  (latest.prices[p.id] ||= {})[store] = next;
  if (next.status === "ok") fs.appendFileSync(path.join(HISTORY_DIR, `${p.id}.jsonl`), JSON.stringify({ t: now, s: store, p: next.price }) + "\n");
}

async function main() {
  // One sequential worker per store host → hosts are interleaved, each host sees ≤1 request per 5–12s.
  const stores: StoreId[] = ["amazon", "flipkart", "oneplus"];
  let n = 0;
  await Promise.all(
    stores.map(async (s) => {
      for (const p of products) {
        await check(p, s);
        if (++n % 10 === 0) save();
      }
    }),
  );
  // Drop prices for products no longer listed.
  const ids = new Set(products.map((p) => p.id));
  if (LIMIT >= 1e9) for (const k of Object.keys(latest.prices)) if (!ids.has(k)) delete latest.prices[k];
  const tot = Object.values(perStore).reduce((a, b) => ({ ok: a.ok + b.ok, blocked: a.blocked + b.blocked, error: a.error + b.error }), { ok: 0, blocked: 0, error: 0 });
  latest.runs = [...(latest.runs || []), { startedAt, finishedAt: new Date().toISOString(), ...tot, perStore }].slice(-40);
  save();
  if (pidFixed && LIMIT >= 1e9) {
    const all: PcProduct[] = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
    const byId = new Map(products.map((p) => [p.id, p]));
    for (const p of all) if (byId.get(p.id)?.stores.flipkart && p.stores.flipkart) p.stores.flipkart.url = byId.get(p.id)!.stores.flipkart!.url;
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(all, null, 1));
  }
  console.log(new Date().toISOString(), "refresh done", JSON.stringify(perStore), JSON.stringify(hostStats));
}
main().catch((e) => { console.error(e); process.exit(1); });
