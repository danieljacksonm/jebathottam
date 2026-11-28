/**
 * Add verified, popular Amazon.in listings to data/catalog.json (tag ebenezerdigit-21).
 * Each item = a live Amazon.in search result (organic, not sponsored) whose title matches the expected model,
 * with ≥ MIN_RATINGS ratings and ≥ 3.8★. Price is used ONLY to set the budget band (site shows bands, not prices).
 * Pros/cons are written by the free AI chain strictly from the listing title (no invented specs).
 *   npx tsx scripts/first-sales/add-amazon.ts [--dry] [--only=headphones]
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "../load-project-env";
loadProjectEnv();
import { politeGet } from "../price-compare/http";
import { aiComplete } from "../../lib/ai-chain";
import { BUDGET_BANDS } from "../../lib/catalog/bands";

const DRY = process.argv.includes("--dry");
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1];
const CATALOG = path.join(process.cwd(), "data", "catalog.json");
const TAG = "ebenezerdigit-21";
const MIN_RATINGS = 300;

type Q = { cat: string; q: string; must: RegExp; maxPrice?: number };
const Qs: Q[] = process.argv.includes("--batch2") ? [
  ...[["Samsung Galaxy M07", /galaxy m07/i], ["Redmi A4 5G", /redmi a4/i], ["POCO C75 5G", /poco c75/i], ["realme C75", /realme c75/i], ["Infinix Hot 60 5G", /hot 60/i], ["Tecno Pova 7 5G", /pova 7/i], ["Moto G06", /g06/i], ["Lava Bold N1", /bold n1/i]].map(([q, r]) => ({ cat: "smartphones", q: q as string, must: r as RegExp, maxPrice: 15000 })),
  ...[["Noise Buds N1", /buds n1/i], ["boAt Airdopes 91", /airdopes 91/i], ["Boult Y1", /\by1\b/i], ["realme Buds T200 Lite", /t200 lite/i], ["pTron Bassbuds", /bassbuds/i], ["Noise Buds VS104", /vs104/i]].map(([q, r]) => ({ cat: "headphones", q: q as string, must: r as RegExp, maxPrice: 2000 })),
  ...[["Xiaomi 33W charger with cable", /(xiaomi|mi|redmi).*33\s?w/i], ["Samsung 45W charger", /samsung.*45\s?w/i]].map(([q, r]) => ({ cat: "chargers", q: q as string, must: r as RegExp, maxPrice: 3500 })),
  ...[["Noise Twist smartwatch", /noise.*twist/i], ["boAt Lunar Discovery", /lunar discovery/i], ["Fastrack Limitless FS2", /limitless/i], ["Fire-Boltt Phoenix Ultra", /phoenix/i]].map(([q, r]) => ({ cat: "smartwatches", q: q as string, must: r as RegExp, maxPrice: 3000 })),
  ...[["SanDisk Cruzer Blade 64GB", /cruzer blade/i], ["HP x765w 64GB", /x765w/i]].map(([q, r]) => ({ cat: "ssd", q: q as string, must: r as RegExp })),
  ...[["Logitech M331 silent mouse", /m331/i], ["Zebronics K20 keyboard", /zeb.*k20|k20.*keyboard/i]].map(([q, r]) => ({ cat: (q as string).includes("mouse") ? "mice" : "keyboards", q: q as string, must: r as RegExp })),
] : [
  // budget phones
  ...[["Redmi A5", /redmi a5\b/i], ["Samsung Galaxy M06 5G", /galaxy m06/i], ["iQOO Z10 Lite 5G", /z10 lite/i], ["POCO M7 5G", /poco m7 5g/i], ["Redmi 15C 5G", /redmi 15c/i],
     ["Samsung Galaxy M16 5G", /galaxy m16/i], ["Moto G35 5G", /g35/i], ["Lava Storm 5G", /lava storm/i], ["realme NARZO 80 Lite 5G", /narzo 80 lite/i], ["iQOO Z10x 5G", /z10x/i],
     ["vivo T4x 5G", /t4x/i], ["Samsung Galaxy A17 5G", /galaxy a17/i], ["realme NARZO 80x 5G", /narzo 80x/i], ["POCO M7 Plus 5G", /m7 plus/i], ["Moto G96 5G", /g96/i]].map(([q, r]) => ({ cat: "smartphones", q: q as string, must: r as RegExp, maxPrice: 20000 })),
  // TWS earbuds
  ...[["boAt Airdopes 141", /airdopes 141/i], ["Noise Buds VS102", /vs102/i], ["realme Buds T110", /buds t110/i], ["OnePlus Nord Buds 3", /nord buds 3\b/i], ["Boult Z40", /\bz40\b/i],
     ["CMF Buds 2", /cmf.*buds 2/i], ["Redmi Buds 6", /redmi buds 6/i], ["JBL Wave Beam", /wave beam/i], ["realme Buds Air 7", /buds air 7/i], ["soundcore R50i", /r50i/i], ["boAt Airdopes 311 Pro", /airdopes 311/i]].map(([q, r]) => ({ cat: "headphones", q: q as string, must: r as RegExp, maxPrice: 5000 })),
  // power banks
  ...[["Ambrane 10000mAh 22.5W power bank", /ambrane.*10000/i], ["Xiaomi Power Bank 3i 10000mAh", /power bank.*10000|10000.*power bank/i], ["URBN 10000 mAh nano power bank", /urbn.*10000/i],
     ["Anker 10000mAh power bank", /anker.*10000|10000.*anker/i], ["Portronics Luxcell 10K", /luxcell/i], ["Ambrane 20000mAh power bank", /ambrane.*20000/i]].map(([q, r]) => ({ cat: "power-banks", q: q as string, must: r as RegExp, maxPrice: 4000 })),
  // chargers & cables
  ...[["Samsung 25W USB-C charger", /samsung.*25\s?w/i], ["Apple 20W USB-C Power Adapter", /apple 20w/i], ["Ambrane 65W GaN charger", /ambrane.*65\s?w/i], ["Portronics Adapto 45", /adapto/i]].map(([q, r]) => ({ cat: "chargers", q: q as string, must: r as RegExp, maxPrice: 3000 })),
  ...[["Ambrane USB C to USB C cable 60W", /ambrane.*(type.?c|usb.?c)/i], ["boAt Type C A750 cable", /boat.*(type.?c|cable)/i], ["Portronics Konnect cable type c", /konnect/i]].map(([q, r]) => ({ cat: "cables", q: q as string, must: r as RegExp, maxPrice: 1000 })),
  // smartwatches
  ...[["Noise Pulse 4 Max smartwatch", /pulse 4/i], ["boAt Wave Sigma 3", /wave sigma/i], ["Fire-Boltt Ninja Call Pro Max", /ninja call pro/i], ["Amazfit Bip 6", /bip 6/i], ["CMF Watch Pro 2", /watch pro 2/i],
     ["Redmi Watch 5 Active", /watch 5 active/i], ["Noise ColorFit Pro 6", /colorfit pro 6/i]].map(([q, r]) => ({ cat: "smartwatches", q: q as string, must: r as RegExp, maxPrice: 10000 })),
  // storage
  ...[["SanDisk Ultra Dual Drive Go 64GB", /sandisk.*dual drive/i], ["SanDisk Ultra Flair 128GB pendrive", /ultra flair/i], ["HP v236w 64GB pen drive", /v236w/i], ["Crucial P3 Plus 1TB", /p3 plus/i],
     ["WD Blue SN5000 1TB", /sn5000/i], ["Kingston NV3 1TB", /nv3/i], ["Samsung T7 portable SSD 1TB", /\bt7\b/i]].map(([q, r]) => ({ cat: "ssd", q: q as string, must: r as RegExp })),
  // keyboards & mice
  ...[["Logitech MK240 Nano combo", /mk240/i], ["Logitech MK215 combo", /mk215/i], ["Logitech K380", /k380/i], ["Zebronics Companion 107 combo", /companion/i]].map(([q, r]) => ({ cat: "keyboards", q: q as string, must: r as RegExp })),
  ...[["Logitech M221 silent mouse", /m221/i], ["Logitech B100 mouse", /b100/i], ["Portronics Toad 23 mouse", /toad 23/i], ["HP M120 wireless mouse", /\bm120\b/i]].map(([q, r]) => ({ cat: "mice", q: q as string, must: r as RegExp })),
];

const dec = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
type Hit = { asin: string; title: string; price?: number; rating?: number; ratings?: number; image?: string; sponsored: boolean; bought?: string };

function parse(html: string): Hit[] {
  const out: Hit[] = [];
  for (const part of html.split(/data-component-type="s-search-result"/).slice(1)) {
    const asin = (part.match(/data-asin="([A-Z0-9]{10})"/) || [])[1];
    const aria = (part.match(/<h2[^>]*aria-label="([^"]+)"/) || [])[1];
    const first = (part.match(/<h2[^>]*>\s*<span[^>]*>([^<]+)<\/span>/) || [])[1];
    let title = aria || first;
    if (!asin || !title) continue;
    if (aria && first && !dec(aria).toLowerCase().startsWith(dec(first).toLowerCase())) title = `${first} ${aria}`;
    const txt = part.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const price = Number(((part.match(/a-price-whole">([0-9,]+)/) || [])[1] || "").replace(/,/g, "")) || undefined;
    const rating = Number((part.match(/a-icon-alt">([0-9.]+) out of 5/) || [])[1]) || undefined;
    const rs = (part.match(/aria-label="([0-9,.]+)(K?) ratings?"/) || txt.match(/\(([0-9,.]+)(K?)\)/));
    const ratings = rs ? Math.round(Number(rs[1].replace(/,/g, "")) * (rs[2] ? 1000 : 1)) : undefined;
    const img = (part.match(/class="s-image"[^>]*src="([^"]+)"/) || part.match(/s-image"[^>]*src="([^"]+)"/) || [])[1];
    out.push({ asin, title: dec(title), price, rating, ratings, image: img?.replace(/\._[A-Z0-9_,]+_\.(jpg|png)$/i, "._SL500_.$1"), sponsored: /Sponsored/.test(txt.slice(0, 600)), bought: (txt.match(/([0-9.]+K?\+ bought in past month)/) || [])[1] });
  }
  return out;
}

const bandFor = (price: number) => Object.entries(BUDGET_BANDS).sort((a, b) => a[1].max - b[1].max).find(([, b]) => price <= b.max)?.[0];

async function write(title: string, cat: string) {
  try {
    const { text } = await aiComplete(
      [
        { role: "system", content: "You write honest, factual product notes for Indian shoppers. Use ONLY facts present in the listing title. Never invent specs, prices, ratings or claims. JSON only." },
        { role: "user", content: `Category: ${cat}\nAmazon.in listing title: ${title}\nReturn JSON {"name": short product name (brand + model + key variant, max 60 chars), "short": one sentence, "pros": [3 short pros from the title facts], "cons": [2 honest, generic-but-true caveats a buyer should check, e.g. "Check charger-in-box on the listing"], "bestFor": [2], "notIdealFor": [1], "verdict": one sentence}` },
      ],
      { tier: "light", json: true, maxTokens: 500, temperature: 0.2 },
    );
    return JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());
  } catch {
    return null;
  }
}

async function main() {
  const store = JSON.parse(fs.readFileSync(CATALOG, "utf8"));
  const haveAsin = new Set<string>([...store.products.map((p: any) => p.asin), ...store.offers.map((o: any) => o.asin)].filter(Boolean));
  const added: any[] = [];
  const report: any[] = [];
  for (const q of Qs) {
    if (ONLY && q.cat !== ONLY) continue;
    const r = await politeGet(`https://www.amazon.in/s?k=${encodeURIComponent(q.q)}`);
    if (!r.html) { report.push({ q: q.q, result: r.blocked || r.error || "disallowed" }); continue; }
    const hits = parse(r.html).filter((h) => !h.sponsored && q.must.test(h.title) && h.price && (!q.maxPrice || h.price <= q.maxPrice) && (h.rating ?? 0) >= 3.8 && (h.ratings ?? 0) >= MIN_RATINGS && h.image && !/renewed|refurbished|\bcase\b|cover|tempered|glass|protector|strap|skin|guard/i.test(h.title));
    hits.sort((a, b) => (b.ratings ?? 0) - (a.ratings ?? 0));
    const h = hits.find((x) => !haveAsin.has(x.asin));
    if (!h) { report.push({ q: q.q, result: hits.length ? "already listed" : "no verified match" }); continue; }
    const w = await write(h.title, q.cat);
    if (!w?.name || !Array.isArray(w.pros)) { report.push({ q: q.q, result: "ai failed" }); continue; }
    const slug = slugify(w.name);
    if (store.products.some((p: any) => p.slug === slug) || added.some((a) => a.product.slug === slug)) { report.push({ q: q.q, result: "slug exists" }); continue; }
    const id = `az-${slug}`;
    const now = new Date().toISOString();
    const brand = h.title.split(/\s+/)[0].replace(/[^A-Za-z0-9-]/g, "");
    added.push({
      product: {
        id, slug, name: String(w.name).slice(0, 70), brand, model: String(w.name).replace(new RegExp(`^${brand}\\s*`, "i"), "").slice(0, 60), categoryId: q.cat,
        shortDescription: String(w.short || "").slice(0, 200), description: `${w.short} Prices on Amazon.in change often — check the live price and offers on Amazon before buying.`,
        image: h.image, imageSourceType: "affiliate_feed", imageSourceLabel: "Product image from Amazon.in listing",
        specs: {}, pros: w.pros.slice(0, 4), cons: (w.cons || []).slice(0, 3), bestFor: (w.bestFor || []).slice(0, 3), notIdealFor: (w.notIdealFor || []).slice(0, 2),
        status: "active", updatedAt: now, createdAt: now, asin: h.asin, budgetBand: bandFor(h.price!), verdict: w.verdict, sku: id, mpn: h.asin,
        source: "verified-listing", listingTitle: h.title, popularity: { rating: h.rating, ratings: h.ratings, bought: h.bought },
      },
      offer: {
        id: `off-${slug}-amz`, productId: id, merchantId: "amazon-in", currency: "INR", availability: "in_stock", asin: h.asin,
        url: `https://www.amazon.in/dp/${h.asin}?tag=${TAG}`, affiliateUrl: `https://www.amazon.in/dp/${h.asin}?tag=${TAG}`,
        shippingNote: "Delivery and offers shown on Amazon.in", warranty: "Manufacturer warranty", lastCheckedAt: now, source: "verified-listing", confidence: "high",
      },
    });
    haveAsin.add(h.asin);
    report.push({ q: q.q, result: "added", asin: h.asin, title: h.title.slice(0, 90), price: h.price, rating: h.rating, ratings: h.ratings, band: bandFor(h.price!) });
    console.log(`+ [${q.cat}] ${w.name} ${h.asin} ₹${h.price} ${h.rating}★ (${h.ratings})`);
  }
  fs.writeFileSync(path.join(process.cwd(), "data", "first-sales-report.json"), JSON.stringify(report, null, 1));
  if (!DRY && added.length) {
    const fresh = JSON.parse(fs.readFileSync(CATALOG, "utf8"));
    fs.copyFileSync(CATALOG, `${CATALOG}.bak-first-sales-${Date.now()}`);
    for (const a of added) if (!fresh.products.some((p: any) => p.asin === a.product.asin)) { fresh.products.push(a.product); fresh.offers.push(a.offer); }
    fresh.updatedAt = new Date().toISOString();
    fs.writeFileSync(CATALOG + ".tmp", JSON.stringify(fresh, null, 1));
    fs.renameSync(CATALOG + ".tmp", CATALOG);
  }
  console.log(`done: added ${added.length} of ${Qs.length} queries`);
}
main().catch((e) => { console.error(e); process.exit(1); });
