export type StoreId = "amazon" | "aliexpress" | "flipkart" | "oneplus" | "croma" | "tatacliq" | "vijaysales" | "shopsy" | "oppo" | "asus" | "lenovo" | "realme" | "boat" | "noise" | "hp" | "dell";
export type PcCategory = "smartphones" | "laptops" | "ssd" | "ram" | "monitors" | "earbuds";

export const STORES: Record<StoreId, { name: string; short: string; color: string }> = {
  amazon: { name: "Amazon.in", short: "Amazon", color: "#ff9900" },
  aliexpress: { name: "AliExpress", short: "AliExpress", color: "#ff4747" },
  flipkart: { name: "Flipkart", short: "Flipkart", color: "#2874f0" },
  oneplus: { name: "OnePlus Store", short: "OnePlus", color: "#eb0028" },
  croma: { name: "Croma", short: "Croma", color: "#12a89d" },
  tatacliq: { name: "Tata CLiQ", short: "Tata CLiQ", color: "#da1c5c" },
  vijaysales: { name: "Vijay Sales", short: "Vijay Sales", color: "#e41e26" },
  shopsy: { name: "Shopsy", short: "Shopsy", color: "#f8cb2e" },
  oppo: { name: "OPPO Store", short: "OPPO", color: "#046a38" },
  asus: { name: "ASUS eShop", short: "ASUS", color: "#00539b" },
  lenovo: { name: "Lenovo.com", short: "Lenovo", color: "#e2231a" },
  realme: { name: "realme", short: "realme", color: "#ffc915" },
  boat: { name: "boAt", short: "boAt", color: "#e31e24" },
  noise: { name: "Noise", short: "Noise", color: "#111111" },
  hp: { name: "HP Online Store", short: "HP", color: "#0096d6" },
  dell: { name: "Dell.com", short: "Dell", color: "#007db8" },
};
export const STORE_ORDER: StoreId[] = ["amazon", "aliexpress", "flipkart", "oneplus", "vijaysales", "tatacliq", "shopsy", "croma", "oppo", "realme", "asus", "lenovo", "boat", "noise", "hp", "dell"];
/** Stores we read prices from on the server (the rest are link-only: "Check price"). */
export const PRICED_STORES: StoreId[] = ["amazon", "flipkart", "oneplus"];
/** Stores we tried but cannot read politely from the server (shown in the methodology note). */
export const BLOCKED_STORES = ["Croma", "Reliance Digital"];
/** Link-only stores: their pages can't be read politely from our server (blocked, robots.txt or script-rendered), so we link the exact model search. */
export const LINK_ONLY_NOTE = "AliExpress, Croma, Tata CLiQ, Vijay Sales, Shopsy and the brand stores (OPPO, realme, ASUS, Lenovo, boAt, Noise, HP, Dell) don't allow automated price reads from our server, so we link straight to the model on their site — tap through for today's price.";

export const PC_CATEGORIES: { id: PcCategory; name: string; blurb: string }[] = [
  { id: "smartphones", name: "Mobiles", blurb: "Popular 5G phones — same RAM/storage variant, side by side." },
  { id: "laptops", name: "Laptops", blurb: "Same CPU, RAM and SSD configuration across stores." },
  { id: "ssd", name: "SSDs", blurb: "NVMe and SATA SSDs — exact capacity matched." },
  { id: "ram", name: "RAM", blurb: "Desktop and laptop memory kits." },
  { id: "monitors", name: "Monitors", blurb: "Gaming and office monitors." },
  { id: "earbuds", name: "Earbuds", blurb: "True wireless earbuds." },
];

export type StoreLink = {
  url: string;
  /** Title as seen on the store when matched (for audit). */
  title?: string;
  /** "from" = brand store shows a starting price for the base variant only. */
  priceKind?: "exact" | "from";
  matchedBy?: "listing" | "rules" | "ai";
  /** "search" = link-only store offer (exact-model search on the store); price is never read. */
  kind?: "search";
  /** Amazon.com (US) ASIN for geo-routed buy links, when a verified US listing exists. */
  usAsin?: string;
};

export type PcProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: PcCategory;
  variant?: string;
  ramGb?: number;
  storageGb?: number;
  image?: string;
  stores: Partial<Record<StoreId, StoreLink>>;
  addedAt: string;
};

export type PriceStatus = "ok" | "out_of_stock" | "blocked" | "error" | "no_price" | "disallowed";
export type StorePrice = {
  status: PriceStatus;
  price?: number;
  inStock?: boolean;
  checkedAt: string;
  /** Last time we got a real price (price stays shown only while fresh). */
  lastOkAt?: string;
  lastOkPrice?: number;
  note?: string;
};
export type LatestFile = {
  updatedAt: string;
  /** amazon_us: amazon.com USD price, only for products with a verified usAsin. */
  prices: Record<string, Partial<Record<StoreId | "amazon_us", StorePrice>>>;
  runs: { startedAt: string; finishedAt: string; ok: number; blocked: number; error: number; perStore: Record<string, { ok: number; blocked: number; error: number; noPrice: number }> }[];
};
export type HistoryPoint = { t: string; s: StoreId; p: number };
