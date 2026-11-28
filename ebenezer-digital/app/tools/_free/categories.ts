import type { FreeToolCategory } from "./registry";

/** Public category pages on ebenezerdigital.net/{slug} (moved from tools.ebenezerdigital.com/{slug}, 301). */
export const CATEGORY_META: { category: FreeToolCategory; slug: string; title: string; label: string; blurb: string }[] = [
  { category: "Calculators", slug: "calculators", label: "Calculators", title: "Free Online Calculators — GST, EMI, Tax, SIP & More", blurb: "GST, EMI, income tax, salary, SIP, PPF and everyday maths, with Indian rules built in." },
  { category: "Image", slug: "image-tools", label: "Image tools", title: "Free Image Tools — Compress, Resize, Convert & Crop", blurb: "Compress, resize, crop and convert photos without uploading them anywhere." },
  { category: "PDF", slug: "pdf-tools", label: "PDF tools", title: "Free PDF Tools — Merge, Split, Compress & Convert", blurb: "Merge, split and compress PDFs, or turn photos into a PDF, right in your browser." },
  { category: "Generators", slug: "generators", label: "Generators", title: "Free Generators — Invoice, QR Code, Receipt & Password", blurb: "GST invoices, quotations, receipts, QR codes, UPI codes and strong passwords." },
  { category: "Developer", slug: "developer-tools", label: "Developer tools", title: "Free Developer Tools — JSON, Base64, Regex, JWT & More", blurb: "Format JSON, test regex, decode JWTs, convert CSV and validate GSTIN, PAN and IFSC." },
  { category: "Text", slug: "text-tools", label: "Text tools", title: "Free Text Tools — Word Counter, Case Converter & Diff", blurb: "Count words, change case, compare two drafts and clean up lists." },
  { category: "SEO & Web", slug: "seo-tools", label: "SEO & web", title: "Free SEO Tools — Meta Tags, Schema, Robots.txt & Sitemaps", blurb: "Meta tags, Open Graph previews, schema markup, robots.txt and XML sitemaps." },
  { category: "Language", slug: "language-tools", label: "Language", title: "Free Language Tools — Tamil Typing & Text to Speech", blurb: "Type in Tamil with an English keyboard and listen to text read aloud." },
];

export function categorySlug(c: FreeToolCategory) {
  return CATEGORY_META.find((m) => m.category === c)?.slug || "tools";
}

export const POPULAR_SLUGS = [
  "image-compressor", "pdf-merge", "gst-calculator", "income-tax-calculator", "emi-calculator", "invoice-generator",
  "qr-code-generator", "image-resizer", "salary-calculator", "upi-qr-code-generator", "json-formatter", "tamil-typing",
];

export const NEW_SLUGS = [
  "time-zone-converter", "open-graph-preview", "image-cropper", "rent-receipt-generator", "gstin-validator", "schema-markup-generator",
];
