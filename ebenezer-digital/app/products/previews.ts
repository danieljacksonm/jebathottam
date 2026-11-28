import type { StoreProduct } from "./data";
import { STORE_PRODUCTS } from "./data";

/**
 * Real screenshots of live tools and software (taken from the running product pages).
 * Templates carry their own `screenshots` in data.ts; this map covers products that are web apps.
 */
const TOOL_PREVIEWS: Record<string, { src: string; alt: string }> = {
  "ebenezer-saas": { src: "/store-previews/tools/ebenezer-saas.webp", alt: "Ebenezer billing website home page" },
  "invoice-generator": { src: "/store-previews/tools/invoice-generator.webp", alt: "Invoice Generator with the form on the left and a live invoice preview on the right" },
  "quotation-generator": { src: "/store-previews/tools/quotation-generator.webp", alt: "Quotation Generator with a live quotation preview" },
  "receipt-generator": { src: "/store-previews/tools/receipt-generator.webp", alt: "Receipt Generator with a live receipt preview" },
  "purchase-order-generator": { src: "/store-previews/tools/purchase-order-generator.webp", alt: "Purchase Order Generator with a live order preview" },
  "proposal-generator": { src: "/store-previews/tools/proposal-generator.webp", alt: "Freelance Proposal Generator with a live proposal preview" },
  "qr-menu-generator": { src: "/store-previews/tools/qr-menu-generator.webp", alt: "QR Menu Generator with menu items and a generated QR code" },
  "expense-tracker": { src: "/store-previews/tools/expense-tracker.webp", alt: "Expense Tracker with an entry form and category totals" },
  "task-tracker": { src: "/store-previews/tools/task-tracker.webp", alt: "Task Tracker with an add-task form" },
};

export type PreviewShot = { src: string; alt: string };

/** All real preview images for a product (empty when none exist). */
export function productShots(p: Pick<StoreProduct, "slug" | "screenshots" | "isBundle" | "bundleItems">): PreviewShot[] {
  if (p.screenshots && p.screenshots.length) return p.screenshots;
  const tool = TOOL_PREVIEWS[p.slug];
  if (tool) return [tool];
  if (p.isBundle && p.bundleItems) {
    const shots: PreviewShot[] = [];
    for (const key of p.bundleItems) {
      const item = STORE_PRODUCTS.find((x) => (x.slug === key || x.id === key) && x.status === "published");
      if (!item) continue;
      const s = item.screenshots?.[0] || TOOL_PREVIEWS[item.slug];
      if (s) shots.push({ src: s.src, alt: `${item.name}: ${s.alt}` });
    }
    return shots;
  }
  return [];
}

/** Main card image, or null when the product has no real screenshot. */
export function productCardImage(p: Parameters<typeof productShots>[0]): PreviewShot | null {
  return productShots(p)[0] || null;
}

/** "12 pages" style count parsed from the first feature line (templates only). */
export function productPageCount(p: Pick<StoreProduct, "features" | "productType">): number | null {
  if (p.productType !== "website_template") return null;
  const m = /^(\d+)\s+pages?/i.exec(p.features?.[0] || "");
  return m ? Number(m[1]) : null;
}

/** Short format label for cards: "HTML · CSS · JS", "Web app", "Bundle". */
export function productFormatLabel(p: Pick<StoreProduct, "productType" | "isBundle" | "techStack" | "fileFormats">): string {
  if (p.isBundle) return "Bundle";
  if (p.productType === "software") return "Web app";
  if (p.productType === "digital_tool") return "Browser tool";
  if (p.productType === "website_template") return "HTML · CSS · JS";
  return (p.fileFormats || []).slice(0, 2).join(" · ") || "Download";
}
