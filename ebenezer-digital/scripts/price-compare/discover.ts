/**
 * Build/extend data/price-compare/products.json.
 * Seeds: Flipkart category/brand listing pages (robots-allowed, page 1 only = most popular).
 * Cross-store matching: Amazon.in search (robots-allowed) + strict rules (brand/model tokens, RAM, storage, variant guard);
 * the free AI chain only picks among candidates for ambiguous categories — it never produces prices.
 *   npx tsx scripts/price-compare/discover.ts [--only=smartphones] [--max=200]
 */
import fs from "fs";
import path from "path";
import { politeGet, hostStats } from "./http";
import { parseFlipkart, parseAmazonSearch, parseOnePlus, type AmazonHit } from "../../lib/price-compare/extract";
import { PC_DIR, PRODUCTS_FILE } from "../../lib/price-compare/paths";
import type { PcCategory, PcProduct } from "../../lib/price-compare/types";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const ONLY = arg("only");
const MAX = Number(arg("max") || 200);
const FK = "https://www.flipkart.com";

const PHONE_BRANDS = ["samsung", "apple", "oneplus", "oppo", "vivo", "realme", "redmi", "motorola", "google", "nothing", "iqoo", "poco"];
const SEEDS: { cat: PcCategory; urls: string[]; perUrl: number; cap: number }[] = [
  { cat: "smartphones", urls: PHONE_BRANDS.map((b) => `${FK}/mobiles/${b}~brand/pr?sid=tyy,4io`), perUrl: 7, cap: 75 },
  { cat: "laptops", urls: ["hp", "lenovo", "asus", "dell", "acer", "apple"].map((b) => `${FK}/laptops/${b}~brand/pr?sid=6bo,b5g`), perUrl: 5, cap: 28 },
  { cat: "ssd", urls: [`${FK}/computers/storage/ssd/pr?sid=6bo,jdy,dus`], perUrl: 18, cap: 18 },
  { cat: "monitors", urls: [`${FK}/computers/monitors/pr?sid=6bo,g0i,9no`], perUrl: 16, cap: 16 },
  {
    cat: "earbuds",
    urls: [
      `${FK}/audio-video/headset/earphones/wireless-earphones/true-wireless/pr?sid=0pm,fcn,821,a7x,2si`,
      ...["oneplus", "nothing", "apple", "samsung"].map((b) => `${FK}/audio-video/headset/earphones/wireless-earphones/true-wireless/${b}~brand/pr?sid=0pm,fcn,821,a7x,2si`),
    ],
    perUrl: 6,
    cap: 26,
  },
  { cat: "ram", urls: [], perUrl: 14, cap: 14 }, // resolved at runtime from the components hub
];

const STOP = new Set(["5g", "4g", "with", "and", "the", "for", "in", "box", "charger", "laptop", "thin", "light", "desktop", "internal", "solid", "state", "drive", "inch", "monitor", "true", "wireless", "earbuds", "bluetooth", "headset", "tws", "-", "|", "&", "w", "x", "gen", "full", "hd"]);
const GUARD = ["pro", "plus", "ultra", "max", "lite", "fe", "neo", "edge", "mini", "prime", "power", "air", "fusion", "turbo", "x", "s", "r", "t"];
const ACCESSORY = /\b(case|cover|screen protector|tempered|back skin|renewed|refurbished|charger only|cable only|stand|holder)\b/i;

const norm = (s: string) => s.toLowerCase().replace(/[™®()[\],|/:+]/g, " ").replace(/\s+/g, " ").trim();
const tokens = (s: string) => norm(s).split(" ").filter((t) => t && !STOP.has(t));
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
const gb = (n: number) => (n >= 1024 ? `${n / 1024}TB` : `${n}GB`);

function parseSize(s: string): number | undefined {
  const m = s.match(/(\d+(?:\.\d+)?)\s*(TB|GB)\b/i);
  return m ? Math.round(Number(m[1]) * (m[2].toUpperCase() === "TB" ? 1024 : 1)) : undefined;
}

type Seed = { cat: PcCategory; url: string; title: string; base: string; brand: string; ramGb?: number; storageGb?: number; image?: string; modelCode?: string };

export function analyse(cat: PcCategory, url: string, title: string, brand: string, desc = "", image?: string): Seed | null {
  let base = title.replace(/\s+Charger in the Box/i, "").trim();
  let ramGb: number | undefined, storageGb: number | undefined;
  if (cat === "smartphones") {
    const paren = (title.match(/\(([^)]*)\)\s*$/) || [])[1] || "";
    base = base.split(" (")[0].replace(/\s+\d{4,5}\s*mAh\b.*$/i, "").replace(/\s+\d+W\s+5G$/i, " 5G").trim();
    storageGb = parseSize(paren.split(",").pop() || "");
    const r = desc.match(/(\d+)\s*GB RAM/i);
    ramGb = r ? Number(r[1]) : undefined;
    if (!storageGb) return null;
  } else if (cat === "laptops") {
    const cfg = title.match(/\((\d+)\s*GB\/(\d+(?:\.\d+)?)\s*(GB|TB)\s*(?:SSD|EMMC|HDD)?/i);
    if (!cfg) return null;
    ramGb = Number(cfg[1]);
    storageGb = Math.round(Number(cfg[2]) * (cfg[3].toUpperCase() === "TB" ? 1024 : 1));
    base = title.split(" - (")[0].trim();
  } else {
    base = title.replace(/\s*\((?:[^()]*\b(?:black|white|blue|grey|gray|green|silver|purple|pink|beige|red|cream|yellow|orange|gold)\b[^()]*)\)/gi, "").trim();
    if (cat === "ssd" || cat === "ram") storageGb = parseSize(title);
  }
  const modelCode = (title.match(/\(([A-Z0-9][A-Z0-9-]{5,})\)/) || [])[1];
  return { cat, url, title, base, brand: brand || title.split(" ")[0], ramGb, storageGb, image, modelCode };
}

export function displayName(s: Seed) {
  let n = s.base.replace(/\s{2,}/g, " ");
  if (s.cat === "laptops") n = n.replace(/\s*(Thin and Light|Gaming|Business)?\s*Laptop.*$/i, "").trim();
  if (n.length > 80) n = n.slice(0, 80).replace(/\s\S*$/, "");
  const v = s.cat === "smartphones" || s.cat === "laptops" ? [s.ramGb ? `${s.ramGb}GB` : null, s.storageGb ? gb(s.storageGb) : null].filter(Boolean).join(" / ") : "";
  return { name: n, variant: v || undefined };
}

export function amazonMatches(s: Seed, hit: AmazonHit): boolean {
  const t = norm(hit.title);
  const head = norm(hit.title.split(/[(|,]/)[0]);
  if (ACCESSORY.test(hit.title)) return false;
  const words = new Set(t.split(" "));
  if (s.modelCode) {
    const mc = s.modelCode.toLowerCase().replace(/-/g, "");
    if (t.replace(/[\s-]/g, "").includes(mc)) return true;
  }
  const base = tokens(s.base);
  const need = s.cat === "smartphones" ? base : base.filter((x) => /\d/.test(x) || x === s.brand.toLowerCase() || x.length > 3);
  const have = need.filter((x) => words.has(x) || (s.cat !== "smartphones" && x.length > 4 && t.includes(x)));
  const ratio = need.length ? have.length / need.length : 0;
  if (ratio < (s.cat === "smartphones" ? 1 : 0.8)) return false;
  // Variant guard: a model word on Amazon (e.g. "Pro", "Ultra") that our product name doesn't have → different product.
  const baseSet = new Set(base);
  const headWords = head.split(" ");
  for (const g of GUARD) if (headWords.includes(g) && !baseSet.has(g)) return false;
  const compact = t.replace(/\s+/g, "");
  if (s.storageGb && (s.cat === "smartphones" || s.cat === "laptops" || s.cat === "ssd" || s.cat === "ram")) {
    const st = gb(s.storageGb).toLowerCase();
    if (!compact.includes(st) && !(s.storageGb >= 1024 && compact.includes(`${s.storageGb}gb`))) return false;
  }
  if (s.ramGb && (s.cat === "smartphones" || s.cat === "laptops")) {
    if (!new RegExp(`\\b${s.ramGb}\\s?gb\\b`).test(t)) return false;
    // reject when Amazon shows a different RAM next to "ram"
    const ram = t.match(/(\d+)\s?gb\s?(?:lpddr\w*|ddr\w*\s)?ram/);
    if (ram && Number(ram[1]) !== s.ramGb) return false;
  }
  return true;
}

let aiComplete: any = null;
async function aiPick(s: Seed, hits: AmazonHit[]): Promise<number> {
  try {
    aiComplete ||= (await import("../../lib/ai-chain")).aiComplete;
    const list = hits.map((h, i) => `${i}: ${h.title}`).join("\n");
    const { text } = await aiComplete(
      [
        { role: "system", content: "You match retail listings. Answer only JSON {\"index\": n} or {\"index\": -1}. Pick a listing only if it is the IDENTICAL product (same model, same RAM, same storage, same CPU/size). Colour may differ. If unsure answer -1." },
        { role: "user", content: `Product: ${s.title}\nCandidates:\n${list}` },
      ],
      { tier: "light", json: true, maxTokens: 30, temperature: 0 },
    );
    const n = Number((text.match(/-?\d+/) || ["-1"])[0]);
    return n >= 0 && n < hits.length ? n : -1;
  } catch {
    return -1;
  }
}

function amazonQuery(s: Seed) {
  if (s.modelCode && s.cat !== "smartphones") return `${s.brand} ${s.modelCode}`;
  const q = [s.base.replace(/\s*\([^)]*\)/g, "").slice(0, 90)];
  if (s.cat === "smartphones") q.push(`${s.ramGb ? s.ramGb + "GB RAM " : ""}${gb(s.storageGb!)}`);
  if (s.cat === "laptops") q.push(`${s.ramGb}GB ${gb(s.storageGb!)}`);
  return q.join(" ");
}

export async function matchAmazon(s: Seed): Promise<{ url: string; title: string; by: "rules" | "ai" } | null> {
  const r = await politeGet(`https://www.amazon.in/s?k=${encodeURIComponent(amazonQuery(s))}`);
  if (!r.html) return null;
  const hits = parseAmazonSearch(r.html).slice(0, 12);
  const ok = hits.filter((h) => amazonMatches(s, h));
  if (!ok.length) return null;
  const organic = ok.filter((h) => !h.sponsored);
  const pool = organic.length ? organic : ok;
  const strict = s.cat === "smartphones" || !!(s.modelCode && pool[0].title.replace(/[\s-]/g, "").toLowerCase().includes(s.modelCode.toLowerCase().replace(/-/g, "")));
  if (strict) return { url: `https://www.amazon.in/dp/${pool[0].asin}`, title: pool[0].title, by: "rules" };
  const i = await aiPick(s, pool.slice(0, 6));
  return i >= 0 ? { url: `https://www.amazon.in/dp/${pool[i].asin}`, title: pool[i].title, by: "ai" } : null;
}

function onePlusSlug(base: string): string[] {
  const m = base.replace(/^oneplus\s+/i, "").toLowerCase().replace(/\s+5g$/, "").trim();
  const dashed = m.replace(/\s+/g, "-");
  return Array.from(new Set([dashed, dashed.replace(/-(\d)/g, "$1"), m.replace(/\s+/g, "")]));
}

async function main() {
  fs.mkdirSync(PC_DIR, { recursive: true });
  const existing: PcProduct[] = fs.existsSync(PRODUCTS_FILE) ? JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8")) : [];
  const byId = new Map(existing.map((p) => [p.id, p]));
  const seenFk = new Set(existing.map((p) => p.stores.flipkart?.url).filter(Boolean));
  let added = 0;
  const fetchedKeys: [string, string][] = [];

  for (const seed of SEEDS) {
    if (ONLY && seed.cat !== ONLY) continue;
    if (seed.cat === "ram" && !seed.urls.length) {
      const hub = await politeGet(`${FK}/computers/computer-components/pr?sid=6bo,g0i`);
      const link = (hub.html.match(/href="(\/[^"]*\/(?:ram|memory)[^"]*\/pr\?sid=[^"&]+)/i) || [])[1];
      if (link) seed.urls.push(FK + link.replace(/&amp;/g, "&"));
      console.log("ram listing:", link || "not found");
    }
    let inCat = existing.filter((p) => p.category === seed.cat).length;
    for (const listUrl of seed.urls) {
      if (inCat >= seed.cap || byId.size >= MAX) break;
      const lr = await politeGet(listUrl);
      if (!lr.html) { console.log("listing failed", listUrl, lr.blocked || lr.error || "disallowed"); continue; }
      const links = Array.from(new Set((lr.html.match(/href="\/[^"?]*\/p\/itm[a-z0-9]+/g) || []).map((h) => FK + h.slice(6))));
      let taken = 0;
      for (const purl of links) {
        if (taken >= seed.perUrl || inCat >= seed.cap || byId.size >= MAX) break;
        if (seenFk.has(purl)) continue;
        seenFk.add(purl);
        const pslug = purl.split("/")[3] || "";
        if (fetchedKeys.some(([b, suf]) => pslug.startsWith(b) && pslug.endsWith(suf))) continue; // same model+storage, other colour
        const pr = await politeGet(purl);
        if (!pr.html) continue;
        const fx = parseFlipkart(pr.html);
        if (!fx.title || !fx.price) continue;
        const s = analyse(seed.cat, purl, fx.title, fx.brand || "", fx.description || "", fx.image);
        if (!s) continue;
        const sslug = purl.split("/")[3] || "";
        const bslug = slugify(s.base);
        if (seed.cat === "smartphones" && sslug.startsWith(bslug)) fetchedKeys.push([bslug, sslug.slice(sslug.lastIndexOf("-", sslug.length - 4))]);
        const dn = displayName(s);
        const id = slugify(`${dn.name} ${dn.variant || ""}`);
        if (byId.has(id)) continue;
        const amz = await matchAmazon(s);
        const p: PcProduct = {
          id, slug: id, name: dn.name, brand: s.brand.replace(/^\w/, (c) => c.toUpperCase()), category: seed.cat, variant: dn.variant,
          ramGb: s.ramGb, storageGb: s.storageGb, image: s.image,
          stores: { flipkart: { url: fx.sku ? `${purl}?pid=${fx.sku}` : purl, title: fx.title, priceKind: "exact", matchedBy: "listing" } },
          addedAt: new Date().toISOString(),
        };
        if (amz) p.stores.amazon = { url: amz.url, title: amz.title, priceKind: "exact", matchedBy: amz.by };
        byId.set(id, p);
        taken++; inCat++; added++;
        console.log(`[${seed.cat}] ${p.name} ${p.variant || ""} | amazon=${amz ? amz.by : "none"}`);
        fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(Array.from(byId.values()), null, 1));
      }
    }
  }

  // OnePlus brand store: the store page shows a "From ₹X" starting price → attach only to the lowest variant of each model.
  const groups = new Map<string, PcProduct[]>();
  for (const p of byId.values()) {
    if (!/^oneplus$/i.test(p.brand) || p.stores.oneplus) continue;
    if (p.category !== "smartphones" && p.category !== "earbuds") continue;
    (groups.get(p.name) || groups.set(p.name, []).get(p.name)!).push(p);
  }
  for (const [name, ps] of groups) {
    for (const slug of onePlusSlug(name)) {
      const r = await politeGet(`https://www.oneplus.in/${slug}`);
      const ex = r.html ? parseOnePlus(r.html) : null;
      if (ex?.price && /oneplus/i.test(ex.title || "") && !/404/.test(r.html.slice(0, 3000).match(/canonical[^>]*/)?.[0] || "")) {
        ps.sort((a, b) => (a.ramGb || 0) * 1e5 + (a.storageGb || 0) - ((b.ramGb || 0) * 1e5 + (b.storageGb || 0)));
        ps[0].stores.oneplus = { url: `https://www.oneplus.in/${slug}`, title: ex.title, priceKind: "from", matchedBy: "rules" };
        console.log(`[oneplus] ${name} → /${slug} (base variant ${ps[0].variant})`);
        break;
      }
    }
  }
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(Array.from(byId.values()), null, 1));
  console.log(`done: ${byId.size} products (+${added})`, JSON.stringify(hostStats));
}
if (!process.env.PC_NO_MAIN) main().catch((e) => { console.error(e); process.exit(1); });
