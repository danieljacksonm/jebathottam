/**
 * Link-only store offers (no price is read or guessed). Each one opens an exact-model search on the store,
 * Amazon/AliExpress Portals (or Cuelinks when approved) wrap the click in /prices/go/....
 */
import type { PcProduct, StoreId, StoreLink } from "./types";

const q = (p: PcProduct) => encodeURIComponent(`${p.name} ${p.variant || ""}`.replace(/\s*\/\s*/g, " ").replace(/\s+/g, " ").trim());
const qName = (p: PcProduct) => encodeURIComponent(p.name.trim());
const aliSlug = (p: PcProduct) =>
  `${p.name} ${p.variant || ""}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90).replace(/-+$/, "") || "electronics";

const SEARCH: Partial<Record<StoreId, (p: PcProduct) => string>> = {
  // Global marketplace — exact-model search; Portals wraps the click in /prices/go.
  // `/w/wholesale?SearchText=` now 302s to AliExpress's 404 page (checked 15 Nov 2026); the slug form works.
  aliexpress: (p) => `https://www.aliexpress.com/w/wholesale-${aliSlug(p)}.html`,
  flipkart: (p) => `https://www.flipkart.com/search?q=${q(p)}`,
  croma: (p) => `https://www.croma.com/searchB?q=${qName(p)}%3Arelevance`,
  tatacliq: (p) => `https://www.tatacliq.com/search/?searchCategory=all&text=${qName(p)}`,
  vijaysales: (p) => `https://www.vijaysales.com/search-listing?q=${q(p)}`,
  shopsy: (p) => `https://www.shopsy.in/search?q=${q(p)}`,
  oppo: (p) => `https://www.oppo.com/in/search/?params=${encodeURIComponent(p.name.replace(/^oppo\s+/i, ""))}`,
  realme: (p) => `https://www.realme.com/in/search?keyword=${encodeURIComponent((p.name.replace(/^realme\s+/i, "") + (p.variant ? " " + p.variant : "")).replace(/\s+/g, " ").trim())}`,
  boat: (p) => `https://www.boat-lifestyle.com/search?q=${encodeURIComponent((p.name.replace(/^(boat|boAt)\s+/i, "") + " " + (p.variant || "")).replace(/\s+/g, " ").trim())}`,
  noise: (p) => `https://www.gonoise.com/search?q=${encodeURIComponent((p.name.replace(/^noise\s+/i, "") + " " + (p.variant || "")).replace(/\s+/g, " ").trim())}`,
  asus: (p) => `https://www.asus.com/in/searchresult?searchType=products&searchKey=${encodeURIComponent(p.name.replace(/^asus\s+/i, ""))}`,
  lenovo: (p) => `https://www.lenovo.com/in/en/search?text=${encodeURIComponent(p.name.replace(/^lenovo\s+/i, ""))}`,
  hp: (p) => `https://www.hp.com/in-en/shop/search/products/${encodeURIComponent(p.name.replace(/^hp\s+/i, ""))}`,
  dell: (p) => `https://www.dell.com/en-in/search/${encodeURIComponent(p.name.replace(/^dell\s+/i, ""))}`,
};

/** Which brand store sells this brand (and in which categories). */
const BRAND_STORE: { re: RegExp; store: StoreId; cats: string[] }[] = [
  { re: /^oppo$/i, store: "oppo", cats: ["smartphones", "earbuds"] },
  { re: /^realme$/i, store: "realme", cats: ["smartphones", "earbuds"] },
  { re: /^(boat|boAt)$/i, store: "boat", cats: ["earbuds"] },
  { re: /^noise$/i, store: "noise", cats: ["earbuds"] },
  { re: /^asus$/i, store: "asus", cats: ["laptops", "monitors", "smartphones"] },
  { re: /^lenovo$/i, store: "lenovo", cats: ["laptops", "monitors"] },
  { re: /^hp$/i, store: "hp", cats: ["laptops", "monitors"] },
  { re: /^dell$/i, store: "dell", cats: ["laptops", "monitors"] },
];

/** Big multi-brand retailers only list mainstream brands; skip unbranded/marketplace-only items. */
const RETAIL_BRANDS = /^(samsung|apple|vivo|oppo|realme|oneplus|redmi|xiaomi|nothing|hp|lenovo|dell|acer|asus|lg|sandisk|crucial|seagate|boat|noise|sony|jbl|wd|western digital|kingston)$/i;

export function extraStores(p: PcProduct): Partial<Record<StoreId, StoreLink>> {
  const out: Partial<Record<StoreId, StoreLink>> = {};
  const add = (s: StoreId) => {
    if (p.stores[s] || !SEARCH[s]) return;
    out[s] = { url: SEARCH[s]!(p), kind: "search", priceKind: "exact" };
  };
  // AliExpress is the worldwide channel for every catalog product (Portals-approved).
  add("aliexpress");
  if (RETAIL_BRANDS.test(p.brand)) {
    add("flipkart");
    add("croma");
    add("tatacliq");
    add("vijaysales");
    add("shopsy");
  }
  for (const b of BRAND_STORE) if (b.re.test(p.brand) && b.cats.includes(p.category)) add(b.store);
  return out;
}

/** Every store link for a product: verified listings first, then link-only search offers. */
export function allStores(p: PcProduct): Partial<Record<StoreId, StoreLink>> {
  return { ...p.stores, ...extraStores(p) };
}
