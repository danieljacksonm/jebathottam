/** Pure HTML → price parsers. Structured data first; never guesses. */
export type Extracted = { sku?: string; price?: number; inStock?: boolean; title?: string; image?: string; brand?: string; description?: string; blocked?: boolean; reason?: string };

const num = (s: string | number | undefined | null): number | undefined => {
  if (s == null) return undefined;
  const n = typeof s === "number" ? s : Number(String(s).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : undefined;
};
const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

export function detectBlock(html: string, status: number): string | null {
  if (status === 403 || status === 429 || status === 503 || status === 529) return `http_${status}`;
  const h = html.slice(0, 200000).toLowerCase();
  if (h.includes("/errors/validatecaptcha") || h.includes("enter the characters you see below") || h.includes("api-services-support@amazon.com")) return "captcha";
  if (h.includes("bm-verify") || h.includes("triggerinterstitialchallenge") || h.includes("/_sec/verify")) return "bot_challenge";
  if (h.includes("g-recaptcha") || h.includes("hcaptcha") || h.includes("are you a human")) return "captcha";
  if (h.includes("<title>access denied</title>")) return "access_denied";
  return null;
}

function jsonLdBlocks(html: string): any[] {
  const out: any[] = [];
  const re = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      const v = JSON.parse(m[1].trim());
      const arr = Array.isArray(v) ? v : v["@graph"] ? v["@graph"] : [v];
      out.push(...arr);
    } catch {}
  }
  return out;
}

export function parseFlipkart(html: string): Extracted {
  const p = jsonLdBlocks(html).find((x) => x && x["@type"] === "Product");
  if (!p) return { reason: "no_jsonld" };
  const off = Array.isArray(p.offers) ? p.offers[0] : p.offers;
  const avail = String(off?.availability || "");
  return {
    price: num(off?.price ?? off?.lowPrice),
    inStock: avail ? /InStock|LimitedAvailability|PreOrder/i.test(avail) : undefined,
    title: p.name ? decode(String(p.name)) : undefined,
    sku: typeof p.sku === "string" && /^[A-Z0-9]{10,20}$/.test(p.sku) ? p.sku : undefined,
    image: Array.isArray(p.image) ? p.image[0] : p.image,
    brand: typeof p.brand === "string" ? p.brand : p.brand?.name,
    description: p.description,
  };
}

export function parseAmazonProduct(html: string): Extracted {
  const title = decode((html.match(/id="productTitle"[^>]*>([^<]+)/) || [])[1] || "") || undefined;
  // Buy-box price in order of reliability.
  const cands = [
    /customerVisiblePrice\]\[amount\]" value="([0-9.]+)"/,
    /"priceAmount":([0-9.]+)/,
    /id="apex-pricetopay-accessibility-label"[^>]*>\s*₹?\s*([0-9,]+)/,
    /id="corePrice_feature_div"[\s\S]{0,3000}?a-offscreen">₹([0-9,.]+)/,
  ];
  let price: number | undefined;
  for (const re of cands) {
    const m = html.match(re);
    if (m && (price = num(m[1]))) break;
  }
  const availIdx = html.indexOf('id="availability"');
  const availTxt = availIdx > 0 ? html.slice(availIdx, availIdx + 1500).replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").toLowerCase() : "";
  const unavailable = /currently unavailable|out of stock|we don't know when or if this item will be back/.test(availTxt);
  const image = (html.match(/"hiRes":"(https:[^"]+)"/) || html.match(/id="landingImage"[^>]*src="([^"]+)"/) || [])[1];
  return { price: unavailable ? undefined : price, inStock: unavailable ? false : price ? true : undefined, title, image };
}

export type AmazonHit = { asin: string; title: string; price?: number; sponsored: boolean };
export function parseAmazonSearch(html: string): AmazonHit[] {
  const out: AmazonHit[] = [];
  const parts = html.split(/data-component-type="s-search-result"/).slice(1);
  for (const part of parts) {
    const asin = (part.match(/data-asin="([A-Z0-9]{10})"/) || [])[1];
    if (!asin) continue;
    const aria = (part.match(/<h2[^>]*aria-label="([^"]+)"/) || [])[1];
    const first = (part.match(/<h2[^>]*>\s*<span[^>]*>([^<]+)<\/span>/) || [])[1];
    let title = aria || first;
    if (!title) continue;
    if (aria && first && first !== aria && !decode(aria).toLowerCase().startsWith(decode(first).toLowerCase())) title = `${first} ${aria}`;
    const t = [title, title];
    const pw = part.match(/a-price-whole">([0-9,]+)/);
    out.push({ asin, title: decode(t[1]), price: pw ? num(pw[1]) : undefined, sponsored: /Sponsored|puis-sponsored/i.test(part.slice(0, 4000)) });
  }
  return out;
}

export function parseOnePlus(html: string): Extracted {
  const m = html.match(/price-text">\s*From\s*₹\s*([0-9,]+)/i);
  const title = decode((html.match(/<title>([^<]+)/) || [])[1] || "");
  return { price: m ? num(m[1]) : undefined, inStock: m ? true : undefined, title };
}
