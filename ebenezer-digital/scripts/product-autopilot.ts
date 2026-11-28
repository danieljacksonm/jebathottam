/**
 * Product autopilot for products.ebenezerdigital.com — one paced run (cron every 6h, see crontab).
 *
 *   npx tsx scripts/product-autopilot.ts [--dry-run] [--max-add=3] [--check=8]
 *   npx tsx scripts/product-autopilot.ts --approve=<suggestionId> --asin=B0XXXXXXX --image=https://m.media-amazon.com/images/I/....jpg [--band=under-15k]
 *   npx tsx scripts/product-autopilot.ts --reject=<suggestionId>
 *
 * Sources (legitimate only):
 *  - Amazon Creators API (official successor of PA-API 5) when AMAZON_CREATORS_* keys are in .env:
 *    real title / image / link / features / price; products are added automatically.
 *  - Without keys: the free AI chain proposes well-known models per category and they are QUEUED in
 *    data/product-suggestions.json for review (admin → Product autopilot). Nothing is published until a
 *    human approves with the real ASIN + SiteStripe image. No Amazon pages are scraped for data.
 * Never invents prices or specs; Amazon images are hot-linked unchanged (never re-hosted or edited).
 * Also: writes "best X under ₹Y" intros, checks links (dead links archived after 2 strikes), and
 * puts social captions + branded cards in data/promo-queue for review. It NEVER posts anywhere.
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
loadProjectEnv();
import { aiComplete } from "../lib/ai-chain";
import { buildLockHeld } from "../lib/build-lock";
import { invalidateSitemaps } from "../lib/sitemap-invalidate";
import { BUDGET_BANDS } from "../lib/catalog/bands";
import { bestSlug, bandsAtOrBelow, type BestPage, type Suggestion, type PromoItem } from "../lib/catalog/autopilot";
import { creatorsApiConfigured, searchItems, getItems, type ApiItem } from "../lib/amazon/creators-api";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "data");
const CATALOG = path.join(DATA, "catalog.json");
const SUGG = path.join(DATA, "product-suggestions.json");
const BEST = path.join(DATA, "catalog-best-pages.json");
const HEALTH = path.join(DATA, "link-health.json");
const PRICES = path.join(DATA, "price-history.json");
const PROMO = path.join(DATA, "promo-queue");
const SITE = "https://products.ebenezerdigital.com";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=");
const flag = (k: string) => process.argv.includes(`--${k}`);
const DRY = flag("dry-run");
const MAX_ADD = Number(arg("max-add") ?? 3);
const CHECK = Number(arg("check") ?? 8);
const log = (...a: unknown[]) => console.log(new Date().toISOString(), "[autopilot]", ...a);

const CATS: Record<string, { label: string; query: string }> = {
  smartphones: { label: "5G smartphones", query: "5G smartphone" },
  laptops: { label: "laptops", query: "laptop" },
  headphones: { label: "wireless earbuds and headphones", query: "wireless earbuds" },
  smartwatches: { label: "smartwatches", query: "smartwatch bluetooth calling" },
  "power-banks": { label: "power banks", query: "power bank 20000mAh" },
  tablets: { label: "tablets", query: "android tablet" },
  chargers: { label: "fast chargers", query: "USB-C fast charger" },
  monitors: { label: "monitors", query: "IPS monitor" },
  ssd: { label: "SSDs", query: "NVMe SSD" },
  streaming: { label: "streaming devices", query: "streaming stick" },
};

const readJson = <T,>(f: string, d: T): T => {
  try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; }
};
function writeJson(f: string, v: unknown) {
  if (DRY) return log("dry-run: would write", path.basename(f));
  const tmp = `${f}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(v, null, 2));
  fs.renameSync(tmp, f);
}
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, "");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function tag(): string {
  const t = readJson<{ tag?: string }>(path.join(DATA, "amazon-shopper-links.json"), {}).tag;
  if (!t || !/^[a-z0-9-]+-21$/.test(t)) throw new Error("affiliate tag missing in data/amazon-shopper-links.json");
  return t;
}

async function aiJson<T>(system: string, user: string, tier: "light" | "strong" = "light"): Promise<T> {
  let last: Error | null = null;
  for (const t of [tier, tier === "strong" ? "light" : "strong", "light"] as const) {
    try {
      const { text, provider } = await aiComplete(
        [{ role: "system", content: system + " Reply with one JSON object only." }, { role: "user", content: user }],
        { tier: t, json: true, maxTokens: 3000, temperature: 0.4 }
      );
      const m = text.match(/[\[{][\s\S]*[\]}]/);
      if (!m) throw new Error(`no JSON from ${provider}`);
      const v = JSON.parse(m[0]) as T;
      log("ai via", provider);
      return v;
    } catch (e) {
      last = e as Error;
      log("ai retry:", last.message.slice(0, 100));
    }
  }
  throw last!;
}

const HONEST = `You write for an Indian shopping site. Be honest and plain. Use ONLY facts given to you; never invent specs, prices, ratings, review counts or awards. If a fact is not given, do not state it. No hype words ("best ever", "unbeatable").`;

type Store = { products: any[]; offers: any[]; [k: string]: any };
const isDup = (store: Store, name: string, asin?: string) =>
  store.products.some((p) => (asin && p.asin === asin) || norm(p.name) === norm(name));

/* ---------- 1a. official API: add real products ---------- */
async function addFromApi(store: Store, catId: string, added: any[]) {
  const t = tag();
  const items = await searchItems(`${CATS[catId].query}`, t, 10);
  for (const it of items) {
    if (added.length >= MAX_ADD) break;
    if (!it.asin || !it.title || !it.image || !it.url || !it.available) continue;
    if (!/m\.media-amazon\.com|images-amazon\.com/.test(it.image)) continue;
    if (isDup(store, it.title, it.asin)) continue;
    const w = await aiJson<any>(
      HONEST,
      `Product title (from Amazon): ${it.title}\nBrand: ${it.brand ?? "unknown"}\nListed features (from Amazon):\n- ${it.features.slice(0, 8).join("\n- ")}\n\nReturn JSON {"name": short clean product name (brand + model, from the title), "shortDescription": 1 sentence, "description": 2-3 sentences, "pros": 2-4 items, "cons": 1-3 items (honest limits implied by the facts, e.g. "no charger in box" only if stated; otherwise generic checks like "verify warranty seller on the listing"), "bestFor": 1-3, "notIdealFor": 1-2, "verdict": 1 sentence}`
    );
    const name = String(w.name || it.title).slice(0, 90);
    if (isDup(store, name, it.asin)) continue;
    const slug = slugify(name);
    const id = `az-${slug}`;
    const now = new Date().toISOString();
    const band = it.price ? Object.entries(BUDGET_BANDS).sort((a, b) => a[1].max - b[1].max).find(([, b]) => it.price! <= b.max)?.[0] : undefined;
    const product = {
      id, slug, name, brand: it.brand || name.split(" ")[0], model: name, categoryId: catId,
      shortDescription: String(w.shortDescription || "").slice(0, 200),
      description: `${w.description} Prices on Amazon.in change often, so check the live price and offers on Amazon before buying.`,
      image: it.image, imageSourceType: "affiliate_api", imageSourceLabel: "Product image from Amazon.in (Creators API)",
      specs: {}, features: it.features.slice(0, 8),
      pros: (w.pros || []).slice(0, 4), cons: (w.cons || []).slice(0, 3),
      bestFor: (w.bestFor || []).slice(0, 3), notIdealFor: (w.notIdealFor || []).slice(0, 2),
      status: "active", updatedAt: now, createdAt: now, asin: it.asin, budgetBand: band, verdict: w.verdict,
      sku: id, source: "creators-api",
    };
    store.products.push(product);
    store.offers.push({
      id: `off-${slug}-amz`, productId: id, merchantId: "amazon-in", currency: "INR", availability: "in_stock",
      asin: it.asin, url: it.url, affiliateUrl: `https://www.amazon.in/dp/${it.asin}?tag=${t}`,
      shippingNote: "Delivery and offers shown on Amazon.in", lastCheckedAt: now, source: "api", confidence: "high",
    });
    if (it.price) recordPrice(id, it.price);
    added.push(product);
    log("added", it.asin, name);
  }
}

function recordPrice(productId: string, amount: number) {
  const h = readJson<Record<string, { at: string; amount: number }[]>>(PRICES, {});
  (h[productId] ||= []).push({ at: new Date().toISOString(), amount });
  h[productId] = h[productId].slice(-60);
  writeJson(PRICES, h);
}

/* ---------- 1b. no keys: queue suggestions for review ---------- */
async function queueSuggestions(store: Store, catId: string) {
  const t = tag();
  const sugg = readJson<Suggestion[]>(SUGG, []);
  const have = store.products.filter((p) => p.categoryId === catId).map((p) => p.name).slice(0, 60);
  const r = await aiJson<{ items: { name: string; brand: string; band?: string; why: string }[] }>(
    HONEST,
    `Category: ${CATS[catId].label} for buyers in India. We already list: ${have.join("; ") || "none"}.\nSuggest 4 OTHER real, well-known models launched in India in 2025 or 2026 and currently sold on Amazon.in (skip older or discontinued models) that Indian buyers commonly look for. Only models you are confident exist. Optional budget band, one of: ${Object.keys(BUDGET_BANDS).join(", ")}.\nReturn JSON {"items":[{"name": brand + model,"brand":"","band":"","why": one honest sentence on who it suits}]}`
  );
  let n = 0;
  for (const s of r.items || []) {
    if (!s.name || isDup(store, s.name) || sugg.some((x) => norm(x.name) === norm(s.name))) continue;
    sugg.push({
      id: `sg-${slugify(s.name)}`, name: s.name.slice(0, 90), brand: s.brand || s.name.split(" ")[0], categoryId: catId,
      band: s.band && BUDGET_BANDS[s.band] ? s.band : undefined, why: String(s.why || "").slice(0, 220),
      searchUrl: `https://www.amazon.in/s?k=${encodeURIComponent(s.name)}&tag=${t}`,
      status: "pending", createdAt: new Date().toISOString(),
    });
    n++;
  }
  writeJson(SUGG, sugg.slice(-400));
  log(`queued ${n} suggestion(s) for review in ${catId}`);
}

/* ---------- approve a reviewed suggestion (human supplies real ASIN + SiteStripe image) ---------- */
async function approve(id: string) {
  const asin = arg("asin"), image = arg("image");
  if (!asin || !/^[A-Z0-9]{10}$/.test(asin)) throw new Error("--asin=B0XXXXXXXX required");
  if (!image || !/^https:\/\/m\.media-amazon\.com\/images\/I\//.test(image)) throw new Error("--image must be the m.media-amazon.com URL from SiteStripe");
  const sugg = readJson<Suggestion[]>(SUGG, []);
  const s = sugg.find((x) => x.id === id);
  if (!s) throw new Error(`no suggestion ${id}`);
  const store = readJson<Store>(CATALOG, { products: [], offers: [] });
  if (isDup(store, s.name, asin)) throw new Error("already in catalog");
  const t = tag();
  const w = await aiJson<any>(HONEST, `Product: ${s.name} (${CATS[s.categoryId]?.label ?? s.categoryId}). Editor note: ${s.why}\nYou have NO spec sheet, so do not state any numbers or specs. Write buyer guidance only.\nReturn JSON {"shortDescription":"","description":"2 sentences","pros":["2-3 items about who/why, no specs"],"cons":["1-2 honest checks, e.g. confirm variant and seller on the listing"],"bestFor":[],"notIdealFor":[],"verdict":""}`);
  const slug = slugify(s.name), pid = `az-${slug}`, now = new Date().toISOString();
  store.products.push({
    id: pid, slug, name: s.name, brand: s.brand, model: s.name, categoryId: s.categoryId,
    shortDescription: w.shortDescription, description: `${w.description} Prices on Amazon.in change often, so check the live price and offers on Amazon before buying.`,
    image, imageSourceType: "affiliate_feed", imageSourceLabel: "Product image from Amazon.in listing",
    specs: {}, pros: w.pros || [], cons: w.cons || [], bestFor: w.bestFor || [], notIdealFor: w.notIdealFor || [],
    status: "active", updatedAt: now, createdAt: now, asin, budgetBand: arg("band") || s.band, verdict: w.verdict, sku: pid, source: "reviewed-suggestion",
  });
  store.offers.push({
    id: `off-${slug}-amz`, productId: pid, merchantId: "amazon-in", currency: "INR", availability: "in_stock", asin,
    url: s.searchUrl, affiliateUrl: `https://www.amazon.in/dp/${asin}?tag=${t}`, shippingNote: "Delivery and offers shown on Amazon.in",
    lastCheckedAt: now, source: "manual", confidence: "high",
  });
  backup();
  writeJson(CATALOG, store);
  s.status = "approved";
  writeJson(SUGG, sugg);
  await promoFor({ kind: "new-product", id: pid, title: s.name, sub: CATS[s.categoryId]?.label ?? "", url: `${SITE}/p/${slug}`, facts: `${s.name}. ${w.shortDescription}` });
  invalidateSitemaps("products.ebenezerdigital.com");
  log("approved", id, "→", `${SITE}/p/${slug}`);
}

/* ---------- 2. best X under ₹Y pages ---------- */
async function bestPages(store: Store, created: BestPage[]) {
  const pages = readJson<BestPage[]>(BEST, []);
  const active = store.products.filter((p) => p.status === "active" && p.asin && p.budgetBand);
  const candidates: { cat: string; band: string; items: any[] }[] = [];
  for (const cat of Object.keys(CATS)) {
    const bands = [...new Set(active.filter((p) => p.categoryId === cat).map((p) => p.budgetBand as string))];
    for (const band of bands) {
      const items = active.filter((p) => p.categoryId === cat && bandsAtOrBelow(band).includes(p.budgetBand));
      if (items.length >= 3) candidates.push({ cat, band, items });
    }
  }
  const stale = (p?: BestPage) => !p || Date.now() - Date.parse(p.updatedAt) > 30 * 864e5;
  const todo = candidates.filter((c) => stale(pages.find((p) => p.slug === bestSlug(c.cat, c.band)))).slice(0, 2);
  for (const c of todo) {
    const label = BUDGET_BANDS[c.band].label;
    const title = `Best ${CATS[c.cat].label} ${label.replace("Under", "under")} in India`;
    const facts = c.items.slice(0, 10).map((p) => `- ${p.name}: ${p.verdict || p.shortDescription} Pros: ${(p.pros || []).join(", ")}. Cons: ${(p.cons || []).join(", ")}`).join("\n");
    const w = await aiJson<{ intro: string; checklist: string[] }>(
      HONEST,
      `Write a short buying guide intro for "${title}". Our picks and their notes:\n${facts}\nReturn JSON {"intro": 2 short paragraphs separated by a blank line (who should buy in this budget, what to compare, mention 2-3 picks by name using only the notes above; tell readers to check the live price on Amazon), "checklist": 4-6 short things to verify on the Amazon listing}`,
      "strong"
    );
    const page: BestPage = { slug: bestSlug(c.cat, c.band), categoryId: c.cat, band: c.band, title, intro: String(w.intro).slice(0, 2500), checklist: (w.checklist || []).slice(0, 6), updatedAt: new Date().toISOString() };
    const i = pages.findIndex((p) => p.slug === page.slug);
    if (i >= 0) pages[i] = page; else { pages.push(page); created.push(page); }
    log("best page", page.slug);
  }
  writeJson(BEST, pages);
}

/* ---------- link validity ---------- */
async function status(url: string, method = "HEAD"): Promise<number> {
  try {
    const r = await fetch(url, { method, redirect: "follow", headers: { "User-Agent": "EbenezerLinkCheck/1.0 (+https://products.ebenezerdigital.com)" }, signal: AbortSignal.timeout(15000) });
    return r.status;
  } catch { return 0; }
}
async function checkLinks(store: Store): Promise<string[]> {
  const health = readJson<Record<string, { checkedAt: string; dp: number; img: number; strikes: number }>>(HEALTH, {});
  const pool = store.products.filter((p) => p.status === "active" && p.asin)
    .sort((a, b) => (health[a.id]?.checkedAt ?? "").localeCompare(health[b.id]?.checkedAt ?? "")).slice(0, CHECK);
  const archived: string[] = [];
  let apiAsins: Set<string> | null = null;
  if (creatorsApiConfigured() && pool.length) {
    try { apiAsins = new Set((await getItems(pool.map((p) => p.asin), tag())).filter((i) => i.available).map((i) => i.asin)); } catch (e) { log("getItems failed", (e as Error).message); }
  }
  for (const p of pool) {
    const img = p.image?.startsWith("http") ? await status(p.image) : 200;
    // Without the API: one polite HEAD of the public product page (status only, nothing extracted).
    const dp = apiAsins ? (apiAsins.has(p.asin) ? 200 : 404) : await status(`https://www.amazon.in/dp/${p.asin}`);
    const dead = dp === 404 || dp === 410 || img === 404;
    const h = { checkedAt: new Date().toISOString(), dp, img, strikes: dead ? (health[p.id]?.strikes ?? 0) + 1 : 0 };
    health[p.id] = h;
    if (h.strikes >= 2) { p.status = "archived"; p.archivedReason = `dead link (dp ${dp}, image ${img})`; archived.push(p.id); log("archived dead", p.id); }
    await sleep(4000);
  }
  writeJson(HEALTH, health);
  return archived;
}

/* ---------- 3. promo queue (review only, never posted) ---------- */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
function wrap(s: string, n: number) {
  const out: string[] = []; let line = "";
  for (const w of s.split(/\s+/)) { if ((line + " " + w).trim().length > n) { out.push(line.trim()); line = w; } else line += " " + w; }
  if (line.trim()) out.push(line.trim());
  return out.slice(0, 4);
}
async function promoFor(o: { kind: PromoItem["kind"]; id: string; title: string; sub: string; url: string; facts: string }) {
  fs.mkdirSync(PROMO, { recursive: true });
  const w = await aiJson<{ captions: { platform: string; text: string }[] }>(
    HONEST + " Affiliate posts must disclose: include #ad or 'affiliate link' in every caption.",
    `Write social captions for: ${o.title}\nFacts: ${o.facts}\nLink: ${o.url}\nReturn JSON {"captions":[{"platform":"x","text":"<=260 chars"},{"platform":"instagram","text":"2-4 lines + 4-6 hashtags"},{"platform":"facebook","text":""},{"platform":"whatsapp","text":"short"}]} Include the link in x, facebook and whatsapp. No prices, no ratings.`
  );
  const file = `${new Date().toISOString().slice(0, 10)}-${o.id}`.replace(/[^a-z0-9-]/gi, "-");
  // Branded text card only — the Amazon product image is NOT composited or edited.
  const lines = wrap(o.title, 19);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs><rect width="1080" height="1080" fill="url(#g)"/><text x="80" y="150" fill="#fbbf24" font-family="DejaVu Sans" font-size="40" font-weight="bold">${o.kind === "new-product" ? "NEW ON EBENEZER PRODUCTS" : "BUYING GUIDE"}</text>${lines.map((l, i) => `<text x="80" y="${330 + i * 92}" fill="#fff" font-family="DejaVu Sans" font-size="72" font-weight="bold">${esc(l)}</text>`).join("")}<text x="80" y="${330 + lines.length * 92 + 40}" fill="#cbd5e1" font-family="DejaVu Sans" font-size="40">${esc(o.sub)}</text><text x="80" y="960" fill="#e2e8f0" font-family="DejaVu Sans" font-size="36">products.ebenezerdigital.com</text><text x="80" y="1010" fill="#94a3b8" font-family="DejaVu Sans" font-size="26">Check live price on Amazon.in · affiliate link #ad</text></svg>`;
  if (!DRY) {
    const sharp = (await import("sharp")).default;
    await sharp(Buffer.from(svg)).png().toFile(path.join(PROMO, `${file}.png`));
  }
  const item: PromoItem = { id: file, productId: o.kind === "new-product" ? o.id : undefined, kind: o.kind, url: o.url, image: `${file}.png`, captions: w.captions || [], createdAt: new Date().toISOString(), status: "review" };
  writeJson(path.join(PROMO, `${file}.json`), item);
  log("promo queued", file);
}

function backup() {
  const b = `${CATALOG}.bak-autopilot-${new Date().toISOString().slice(0, 10)}`;
  if (!DRY && !fs.existsSync(b)) fs.copyFileSync(CATALOG, b);
}

async function main() {
  if (arg("approve")) return approve(arg("approve")!);
  if (arg("reject")) {
    const s = readJson<Suggestion[]>(SUGG, []); const x = s.find((i) => i.id === arg("reject"));
    if (x) { x.status = "rejected"; writeJson(SUGG, s); } return log("rejected", arg("reject"));
  }
  if (arg("promo-best")) {
    const b = readJson<BestPage[]>(BEST, []).find((x) => x.slug === arg("promo-best"));
    if (!b) throw new Error("no such best page");
    return promoFor({ kind: "best-page", id: b.slug, title: b.title, sub: "Honest picks · check live price on Amazon", url: `${SITE}/best/${b.slug}`, facts: b.intro.slice(0, 600) });
  }
  if (buildLockHeld()) return log("build lock held — skipping run");
  const api = creatorsApiConfigured();
  log(`mode=${api ? "creators-api (auto add)" : "review-queue (no Amazon API keys)"}`);
  const store = readJson<Store>(CATALOG, { products: [], offers: [] });
  const before = JSON.stringify(store.products.map((p) => [p.id, p.status]));
  const cats = Object.keys(CATS);
  const cat = arg("category") || cats[Math.floor(Date.now() / (6 * 3600e3)) % cats.length];
  const added: any[] = [];
  try {
    if (api) await addFromApi(store, cat, added); else await queueSuggestions(store, cat);
  } catch (e) { log("source step failed:", (e as Error).message); }
  const archived = await checkLinks(store);
  if (added.length || archived.length) {
    // merge onto a fresh read so concurrent editors are not clobbered
    const fresh = readJson<Store>(CATALOG, { products: [], offers: [] });
    for (const p of added) if (!isDup(fresh, p.name, p.asin)) { fresh.products.push(p); fresh.offers.push(...store.offers.filter((o) => o.productId === p.id)); }
    for (const id of archived) { const p = fresh.products.find((x) => x.id === id); if (p) { p.status = "archived"; p.archivedReason = store.products.find((x) => x.id === id)?.archivedReason; } }
    fresh.updatedAt = new Date().toISOString();
    backup(); writeJson(CATALOG, fresh);
  }
  const created: BestPage[] = [];
  try { await bestPages(readJson<Store>(CATALOG, store), created); } catch (e) { log("best pages failed:", (e as Error).message); }
  for (const p of added) await promoFor({ kind: "new-product", id: p.id, title: p.name, sub: CATS[cat].label, url: `${SITE}/p/${p.slug}`, facts: `${p.shortDescription} Pros: ${p.pros.join(", ")}` }).catch((e) => log("promo failed", e.message));
  for (const b of created) await promoFor({ kind: "best-page", id: b.slug, title: b.title, sub: "Honest picks · check live price on Amazon", url: `${SITE}/best/${b.slug}`, facts: b.intro.slice(0, 600) }).catch((e) => log("promo failed", e.message));
  if (added.length || archived.length || created.length) invalidateSitemaps("products.ebenezerdigital.com");
  log(`done: added=${added.length} archived=${archived.length} bestPagesNew=${created.length} changed=${before !== JSON.stringify(store.products.map((p) => [p.id, p.status]))}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
