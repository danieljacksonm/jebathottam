import fs from "fs";
import path from "path";
import type { CatalogProduct } from "@/app/catalog/types";
import { listActiveProducts } from "@/lib/catalog/query";
import { getPcProducts } from "@/lib/price-compare/data";
import type { PcProduct } from "@/lib/price-compare/types";

const WORD: Record<string, string> = {
  poco: "Poco",
  oppo: "OPPO",
  iqoo: "iQOO",
  oneplus: "OnePlus",
  realme: "realme",
  redmi: "Redmi",
  xiaomi: "Xiaomi",
  samsung: "Samsung",
  apple: "Apple",
  vivo: "vivo",
  nothing: "Nothing",
  motorola: "Motorola",
  nokia: "Nokia",
  google: "Google",
  pixel: "Pixel",
  hp: "HP",
  dell: "Dell",
  asus: "ASUS",
  acer: "Acer",
  lenovo: "Lenovo",
  lg: "LG",
  sony: "Sony",
  jbl: "JBL",
  boat: "boAt",
  noise: "Noise",
  fire: "Fire",
  tv: "TV",
  ssd: "SSD",
  ram: "RAM",
  gb: "GB",
  tb: "TB",
};

const LOG = path.join(process.cwd(), "data", "world-searches.jsonl");

export function searchSlug(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function searchLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => {
      if (WORD[w]) return WORD[w];
      if (w.length <= 4 && /\d/.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

function compact(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function findPriceModels(slug: string, limit = 12): PcProduct[] {
  const needle = compact(slug);
  if (needle.length < 3) return [];
  return getPcProducts()
    .map((p) => {
      const hay = compact(`${p.brand} ${p.name} ${p.variant || ""}`);
      const name = compact(p.name);
      let score = 0;
      if (hay === needle || name === needle) score = 100;
      else if (hay.includes(needle)) score = 80;
      else if (needle.includes(name) && name.length >= 6) score = 40;
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

export function findShopProducts(slug: string, limit = 8): CatalogProduct[] {
  const needle = compact(slug);
  if (needle.length < 3) return [];
  return listActiveProducts()
    .filter((p) => compact(`${p.brand} ${p.name} ${p.model}`).includes(needle))
    .slice(0, limit);
}

export function rememberSearch(slug: string) {
  try {
    fs.mkdirSync(path.dirname(LOG), { recursive: true });
    fs.appendFileSync(LOG, JSON.stringify({ ts: new Date().toISOString(), slug }) + "\n");
    if (fs.statSync(LOG).size > 400_000) {
      const tail = fs.readFileSync(LOG, "utf8").split("\n").slice(-1500).join("\n");
      fs.writeFileSync(LOG, tail.endsWith("\n") ? tail : tail + "\n");
    }
  } catch {
    /* a missed log line must not break the page */
  }
}

export function recentSearches(limit = 16): string[] {
  try {
    const lines = fs.readFileSync(LOG, "utf8").trim().split("\n").slice(-400);
    const out: string[] = [];
    for (let i = lines.length - 1; i >= 0 && out.length < limit; i--) {
      try {
        const slug = String(JSON.parse(lines[i]).slug || "");
        if (slug && !out.includes(slug)) out.push(slug);
      } catch {
        /* skip a bad line */
      }
    }
    return out;
  } catch {
    return [];
  }
}
