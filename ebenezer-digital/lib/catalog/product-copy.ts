import type { CatalogProduct } from "@/app/catalog/types";
import { bandLabel } from "./bands";
import { getCategory } from "./query";

const BOILER = /Prices on Amazon\.in change often[\s\S]*$/i;

/** A product with no name and no usable copy should stay out of the index. */
export function productIsEmpty(product: CatalogProduct): boolean {
  const name = (product.name || "").trim();
  const short = (product.shortDescription || "").trim();
  const desc = (product.description || "").replace(BOILER, "").trim();
  const specs = Object.entries(product.specs || {}).filter(
    ([k, v]) => !k.endsWith("_score") && v !== null && v !== undefined && v !== ""
  );
  return !name && !short && desc.length < 40 && specs.length === 0 && !(product.pros || []).length;
}

/** One plain sentence that names this product. Never the shared Amazon boilerplate. */
export function plainSummary(product: CatalogProduct): string {
  const short = (product.shortDescription || "").trim();
  if (short.length >= 40) return short;
  const desc = (product.description || "").replace(BOILER, "").trim();
  const sentence = desc.split(/(?<=\.)\s+/)[0]?.trim() || "";
  if (sentence.length >= 40 && sentence.toLowerCase().includes(product.name.toLowerCase().slice(0, 12))) {
    return sentence;
  }
  if (sentence.length >= 40) return sentence;
  const cat = getCategory(product.categoryId)?.name?.toLowerCase() || "product";
  const band = bandLabel(product.budgetBand);
  const lead = `${product.name} is a ${product.brand} ${cat} we shortlisted for shoppers in India.`;
  const where = band ? ` It usually sits ${band.toLowerCase()}.` : "";
  const why = product.pros?.[0] ? ` ${product.pros[0].replace(/\.$/, "")}.` : "";
  return `${lead}${where}${why}`.replace(/\s+/g, " ").trim();
}

export function productSeoTitle(product: CatalogProduct): string {
  if (product.seoTitle && product.seoTitle.trim().length > 12) return product.seoTitle.trim();
  return `${product.name} — specs, who it suits, and where to buy`;
}

export function productSeoDescription(product: CatalogProduct): string {
  if (product.seoDescription && product.seoDescription.trim().length > 40) {
    return product.seoDescription.trim().slice(0, 300);
  }
  const summary = plainSummary(product);
  const band = bandLabel(product.budgetBand);
  const tail = band
    ? ` Usual budget: ${band}. Check today's price on Amazon.in before you buy.`
    : ` Check today's price on Amazon.in before you buy.`;
  return `${summary}${tail}`.replace(/\s+/g, " ").trim().slice(0, 300);
}

export type SpecRow = { key: string; label: string; value: string };

/** Real spec fields, plus anything we can read from the product name when the spec table is empty. */
export function specRows(
  product: CatalogProduct,
  labelFor: (key: string) => string,
  yes: string,
  no: string
): SpecRow[] {
  const units: Record<string, string> = {
    ram_gb: " GB",
    storage_gb: " GB",
    refresh_hz: " Hz",
    battery_mah: " mAh",
    charging_w: " W",
    main_camera_mp: " MP",
    capacity_mah: " mAh",
    output_w: " W",
    playback_hours: " hours",
    latency_ms: " ms",
    capacity_gb: " GB",
    vram_gb: " GB",
    display_inches: '"',
    weight_kg: " kg",
    battery_wh: " Wh",
  };
  const rows: SpecRow[] = [];
  const seen = new Set<string>();
  const push = (key: string, value: string) => {
    if (!value || value === "—" || seen.has(key)) return;
    seen.add(key);
    rows.push({ key, label: labelFor(key), value });
  };

  for (const [k, v] of Object.entries(product.specs || {})) {
    if (k.endsWith("_score") || v === null || v === undefined || v === "") continue;
    const text = typeof v === "boolean" ? (v ? yes : no) : `${v}${units[k] || ""}`;
    push(k, text);
  }

  const name = product.name || "";
  const pair = name.match(/(\d+)\s*GB\s*\/\s*(\d+)\s*GB/i);
  if (pair) {
    push("ram_gb", `${pair[1]} GB`);
    push("storage_gb", `${pair[2]} GB`);
  }
  const mah = name.match(/(\d{4,5})\s*mAh/i);
  if (mah) push("battery_mah", `${mah[1]} mAh`);
  const tb = name.match(/(\d+)\s*TB/i);
  if (tb && !seen.has("storage_gb") && !seen.has("capacity_gb")) push("capacity_gb", `${tb[1]} TB`);

  const cat = getCategory(product.categoryId)?.name;
  if (cat) push("category", cat);
  const band = bandLabel(product.budgetBand);
  if (band) push("budget", band);
  if (product.brand) push("brand", product.brand);
  if (product.model) push("model", product.model);
  return rows;
}
