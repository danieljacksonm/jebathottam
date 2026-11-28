/**
 * Free-tools host swap (Oct 2026): every free browser tool lives on ebenezerdigital.net.
 * tools.ebenezerdigital.com is the software picks / affiliate showcase.
 * Edge-safe (plain data only) so middleware can import it.
 */

/** The 82 free tools that moved from tools.ebenezerdigital.com/{slug} to ebenezerdigital.net/tools/{slug}. */
export const FREE_TOOL_SLUGS: readonly string[] = ["image-compressor", "image-resizer", "image-converter", "pdf-merge", "pdf-split", "pdf-compress", "qr-code-generator", "password-generator", "word-counter", "case-converter", "json-formatter", "base64-encoder-decoder", "url-encoder-decoder", "color-picker", "unit-converter", "emi-calculator", "gst-calculator", "age-calculator", "percentage-calculator", "sip-calculator", "bmi-calculator", "tamil-typing", "text-to-speech", "meta-tag-generator", "youtube-thumbnail-viewer", "lorem-ipsum-generator", "uuid-generator", "hash-generator", "text-diff-checker", "remove-duplicate-lines", "slug-generator", "roman-numeral-converter", "regex-tester", "jwt-decoder", "unix-timestamp-converter", "csv-to-json", "markdown-to-html", "color-contrast-checker", "number-to-words", "discount-calculator", "interest-calculator", "fd-rd-calculator", "income-tax-calculator", "profit-margin-calculator", "date-calculator", "bill-split-calculator", "whatsapp-link-generator", "upi-qr-code-generator", "random-number-picker", "stopwatch-timer", "image-to-base64", "image-to-pdf", "social-media-character-counter", "invoice-generator", "quotation-generator", "receipt-generator", "purchase-order-generator", "ppf-calculator", "home-loan-prepayment-calculator", "salary-calculator", "hra-calculator", "gratuity-calculator", "epf-calculator", "nps-calculator", "lumpsum-calculator", "swp-calculator", "cagr-calculator", "sukanya-samriddhi-calculator", "gold-price-calculator", "rent-receipt-generator", "invoice-number-generator", "ifsc-code-finder", "pincode-finder", "gstin-validator", "pan-validator", "vcard-qr-generator", "image-cropper", "robots-txt-generator", "xml-sitemap-generator", "schema-markup-generator", "open-graph-preview", "time-zone-converter"];

/** .net's own tools that have no equivalent among the 82 (kept, shown in the same design). */
export const NET_ONLY_TOOL_SLUGS: readonly string[] = [
  "json-validator", "html-formatter", "css-formatter", "javascript-formatter", "canonical-url-generator",
  "keyword-density", "text-cleaner", "time-calculator", "invoice-calculator", "ai-prompt-generator",
  "prompt-formatter", "ai-text-helper", "ai-content-outline", "ai-seo-brief",
];

/** Old .net tool slugs that duplicated one of the 82 → the surviving slug (301). */
export const NET_TOOL_ALIASES: Readonly<Record<string, string>> = {
  "base64-encoder": "base64-encoder-decoder",
  "url-encoder": "url-encoder-decoder",
  "timestamp-converter": "unix-timestamp-converter",
  "lorem-ipsum": "lorem-ipsum-generator",
  "duplicate-line-remover": "remove-duplicate-lines",
  "sitemap-generator": "xml-sitemap-generator",
  "open-graph-generator": "open-graph-preview",
  "markdown-preview": "markdown-to-html",
  "color-converter": "color-picker",
  "loan-calculator": "emi-calculator",
};

/** Category pages (same slugs on both hosts' old/new URLs). */
export const FREE_CATEGORY_SLUGS: readonly string[] = [
  "calculators", "image-tools", "pdf-tools", "generators", "developer-tools", "text-tools", "seo-tools", "language-tools",
];

/** Old .net category slugs (/tools/{cat} and /tools/c/{cat}) → new category page. */
export const NET_OLD_CATEGORY: Readonly<Record<string, string>> = {
  developer: "developer-tools", seo: "seo-tools", image: "image-tools", images: "image-tools", pdf: "pdf-tools",
  text: "text-tools", calculator: "calculators", calculators: "calculators", converter: "calculators",
  business: "calculators", ai: "text-tools",
};

const FREE = new Set(FREE_TOOL_SLUGS);
const NET_ONLY = new Set(NET_ONLY_TOOL_SLUGS);
const CATS = new Set(FREE_CATEGORY_SLUGS);

export function isNetFreeToolSlug(slug: string): boolean {
  return FREE.has(slug) || NET_ONLY.has(slug);
}

/** Public .net URL path for a free tool slug. */
export const netToolPath = (slug: string) => `/tools/${slug}`;

/**
 * tools.ebenezerdigital.com path → the .net path it moved to, or null when the path stays.
 * Covers /{slug}, /tools/{slug}, /blog/{slug}, /learn/{slug}, /tools/blog/{slug}, /{locale}/… and categories.
 */
export function toolsHostMovedPath(pathname: string): string | null {
  let p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const loc = /^\/([a-z]{2})(\/.*)?$/.exec(p);
  if (loc && loc[2]) p = loc[2];
  p = p.replace(/^\/tools(?=\/)/, "").replace(/^\/(?:blog|learn)(?=\/)/, "");
  if (p === "/free-tools") return "/tools";
  if (p === "/free-tools-sitemap.xml") return "/sitemap.xml";
  const m = /^\/([a-z0-9-]+)$/.exec(p);
  if (!m) return null;
  if (CATS.has(m[1])) return `/${m[1]}`;
  if (FREE.has(m[1])) return netToolPath(m[1]);
  return null;
}

export type NetFreeRoute = { redirect: string } | { rewrite: string } | null;

/** ebenezerdigital.net public path → internal /free/* rewrite, or a 301 to the canonical public path. */
export function netFreeRoute(pathname: string): NetFreeRoute {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (p === "" || p === "/") return { rewrite: "/free" };
  if (p === "/tools") return { rewrite: "/free/all" };
  if (p === "/free-tools") return { redirect: "/tools" };
  if (p === "/free-tools-sitemap.xml") return { redirect: "/sitemap.xml" };
  if (p === "/network" || p === "/network/tools") return { redirect: p === "/network" ? "/" : "/tools" };
  const internal = /^\/(?:network\/tools|free)(?:\/(.*))?$/.exec(p);
  if (internal) {
    const rest = internal[1] || "";
    if (!rest || rest === "all") return { redirect: rest ? "/tools" : p.startsWith("/free") ? "/" : "/tools" };
    const cm = /^c\/([a-z0-9-]+)$/.exec(rest);
    if (cm) return { redirect: NET_OLD_CATEGORY[cm[1]] ? `/${NET_OLD_CATEGORY[cm[1]]}` : "/tools" };
    if (CATS.has(rest)) return { redirect: `/${rest}` };
    if (/^[a-z0-9-]+$/.test(rest)) return { redirect: netToolPath(NET_TOOL_ALIASES[rest] || rest) };
    return null;
  }
  const cat = /^\/tools\/c\/([a-z0-9-]+)$/.exec(p);
  if (cat) return { redirect: NET_OLD_CATEGORY[cat[1]] ? `/${NET_OLD_CATEGORY[cat[1]]}` : "/tools" };
  const t = /^\/tools\/([a-z0-9-]+)$/.exec(p);
  if (t) {
    const s = t[1];
    if (NET_OLD_CATEGORY[s]) return { redirect: `/${NET_OLD_CATEGORY[s]}` };
    if (CATS.has(s)) return { redirect: `/${s}` };
    if (NET_TOOL_ALIASES[s]) return { redirect: netToolPath(NET_TOOL_ALIASES[s]) };
    if (isNetFreeToolSlug(s)) return { rewrite: `/free/${s}` };
    return null;
  }
  const one = /^\/([a-z0-9-]+)$/.exec(p);
  if (one) {
    if (CATS.has(one[1])) return { rewrite: `/free/${one[1]}` };
    if (isNetFreeToolSlug(one[1])) return { redirect: netToolPath(one[1]) };
  }
  return null;
}
