/**
 * Real facts for AI writers: today's date, matching catalog products (specs + budget band) and
 * the site's own buyer pages to link. Read from data/catalog.json at run time; never invents.
 */
import fs from "fs";
import path from "path";
import { COMPARE_PAGES } from "./catalog/editorial";

type P = { id: string; slug: string; name: string; brand: string; categoryId: string; status?: string; asin?: string; budgetBand?: string; specs?: Record<string, unknown>; pros?: string[]; cons?: string[] };
const BAND: Record<string, string> = {
  "under-1500": "under ₹1,500", "under-2000": "under ₹2,000", "under-2500": "under ₹2,500", "under-3000": "under ₹3,000", "under-5000": "under ₹5,000",
  "under-6000": "under ₹6,000", "under-10k": "under ₹10,000", "under-15k": "under ₹15,000", "under-20k": "under ₹20,000", "under-30k": "under ₹30,000",
  "under-35k": "under ₹35,000", "under-50k": "under ₹50,000", "under-80k": "under ₹80,000", "under-1l": "under ₹1,00,000",
};
const CAT_WORDS: Record<string, RegExp> = {
  smartphones: /\b(phone|mobile|smartphone|5g|android|iphone)\b/i,
  laptops: /\b(laptop|notebook|macbook|chromebook)\b/i,
  headphones: /\b(earbuds?|headphones?|tws|earphones?)\b/i,
  smartwatches: /\b(smart ?watch|fitness band|wearable)\b/i,
  "power-banks": /\b(power ?bank)\b/i,
  chargers: /\b(charger|fast charging)\b/i,
  tablets: /\b(tablet|ipad)\b/i,
  ssd: /\b(ssd|storage drive)\b/i,
};
const PRODUCTS = "https://products.ebenezerdigital.com";

function catalog(): P[] {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "catalog.json"), "utf8"));
    return (d.products || []).filter((p: P) => p.status !== "inactive" && p.asin && p.budgetBand);
  } catch {
    return [];
  }
}
function bestPages(): { slug: string; title: string; categoryId: string }[] {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "catalog-best-pages.json"), "utf8"));
  } catch {
    return [];
  }
}

/** Facts block to append to a writer prompt. `topic` is any text describing the article. */
export function writerFacts(topic: string, opts: { maxProducts?: number; linkProducts?: boolean } = {}): string {
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const lines = [`FACTS YOU MAY USE (today is ${today}; do not use any other "current" date or year):`];
  const cats = Object.entries(CAT_WORDS).filter(([, re]) => re.test(topic)).map(([c]) => c);
  if (cats.length) {
    const words = new Set(topic.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2));
    const rows = catalog()
      .filter((p) => cats.includes(p.categoryId))
      .map((p) => ({ p, s: p.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => words.has(w)).length }))
      .sort((a, b) => b.s - a.s)
      .slice(0, opts.maxProducts ?? 6)
      .map(({ p }) => {
        const specs = Object.entries(p.specs || {}).slice(0, 9).map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`).join("; ");
        return `- ${p.name} (${BAND[p.budgetBand || ""] || "price band unknown"}; prices change, tell readers to check the store). ${specs}${p.cons?.length ? `. Downsides: ${p.cons.slice(0, 2).join("; ")}` : ""}${opts.linkProducts === false ? "" : `. Page: ${PRODUCTS}/p/${p.slug}`}`;
      });
    if (rows.length) lines.push("Catalog products (real listing specs; quote these numbers exactly, never other prices or specs):", ...rows);
    if (opts.linkProducts !== false) {
      const guides = bestPages().filter((g) => cats.includes(g.categoryId)).slice(0, 4).map((g) => `- ${g.title}: ${PRODUCTS}/best/${g.slug}`);
      const cmp = COMPARE_PAGES.filter((c) => cats.includes(c.categoryId)).slice(0, 4).map((c) => `- ${c.title.split(":")[0]}: ${PRODUCTS}/compare/${c.slug}`);
      if (guides.length || cmp.length) lines.push("Our own buyer pages you may link (only if relevant):", ...guides, ...cmp);
    }
  }
  lines.push("If a number isn't in these facts or the brief, don't state it. Prices: give the band only and say the price may change, check the store.");
  return lines.join("\n");
}
