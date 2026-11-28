/**
 * Affiliate link helper (server-side only — uses CUELINKS_API_KEY).
 * - Amazon: amazon.in → tag=ebenezerdigit-21, amazon.com (US) → tag=ebenezerdig04-20 (never sent to Cuelinks).
 * - Geo: isIndiaVisitor() + amazonForVisitor() send non-Indian visitors to amazon.com with the US tag.
 * - AliExpress: Portals deep-link when ALIEXPRESS_AFF_SHORT_KEY is set
 *   (https://portals.aliexpress.com). Never sent to Cuelinks.
 * - Other store links: Cuelinks account is approved (14 Oct 2026). Only merchants whose Cuelinks campaign is
 *   LIVE for our account (CUELINKS_LIVE_HOSTS: Tata CLiQ, Vijay Sales, boAt, Noise, Shopsy, realme,
 *   Bluehost, Domain.com, upGrad, OPPO India, Lenovo India, ASUS, BigRock, Coursera —
 *   confirmed by the Cuelinks API `affiliated: true`) are wrapped, using the Cuelinks
 *   deep-link format https://linksredirect.com/?cid=<channel>&subid=<page>&source=linkkit&url=<encoded>.
 *   Not-LIVE / rejected merchants (Croma, Flipkart, Hostinger, HostGator, Amazon India via Cuelinks,
 *   Samsung, Myntra, Reliance Digital, HP, Dell, GoDaddy, ...) open as plain links — Cuelinks
 *   pays nothing on them, so the extra redirect hop only slowed visitors down.
 *   Kill switch: CUELINKS_DISABLED=1. Extra live hosts: CUELINKS_EXTRA_LIVE_HOSTS=host1,host2.
 *   The Publisher API path (cuelinksConvert) is kept for merchants added via CUELINKS_USE_API=1.
 * - EarnKaro: EARNKARO_API_TOKEN is empty, so the converter API cannot be used. Referral-only links
 *   (EARNKARO_REFERRAL_ID) open EarnKaro's join page, not the merchant product, so product URLs are
 *   not wrapped with EarnKaro.
 */
import { promises as fs } from "fs";
import path from "path";

export const AMAZON_TAG = "ebenezerdigit-21";
export const AMAZON_TAG_US = "ebenezerdig04-20";
export const EARNKARO_REFERRAL_ID = process.env.EARNKARO_REFERRAL_ID ?? "";
const CUELINKS_API = "https://developers.cuelinks.com/pub_api/v3/links/convert";
const CACHE_FILE =
  process.env.AFFILIATE_LINK_CACHE_FILE ?? path.join(process.cwd(), ".cache", "cuelinks-links.json");
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_INTERVAL_MS = Number(process.env.CUELINKS_MIN_INTERVAL_MS ?? 1100);
const TIMEOUT_MS = 8000;

/** Hosts we never send to Cuelinks. */
const SKIP_HOSTS = ["amazon.in", "amazon.com", "amzn.in", "amzn.to", "aliexpress.com", "aliexpress.us", "aliexpress.ru", "s.click.aliexpress.com", "linksredirect.com", "clnk.in"];

function hostMatches(host: string, domains: string[]): boolean {
  const h = host.toLowerCase();
  return domains.some((d) => h === d || h.endsWith("." + d));
}

export function isAmazonUrl(u: URL): boolean {
  return hostMatches(u.hostname, ["amazon.in", "amazon.com", "amzn.in", "amzn.to"]);
}

export function amazonLink(raw: string): string {
  try {
    const u = new URL(raw);
    if (!isAmazonUrl(u) || hostMatches(u.hostname, ["amzn.in", "amzn.to"])) return raw;
    u.searchParams.set("tag", hostMatches(u.hostname, ["amazon.com"]) ? AMAZON_TAG_US : AMAZON_TAG);
    return u.toString();
  } catch {
    return raw;
  }
}

export function earnKaroReferralLink(): string | null {
  return EARNKARO_REFERRAL_ID ? `https://earnkaro.com?r=${encodeURIComponent(EARNKARO_REFERRAL_ID)}` : null;
}

/* ---------------- cache ---------------- */
type CacheEntry = { url: string; affiliated: boolean; campaign?: string; at: number };
let cache: Record<string, CacheEntry> | null = null;
let saveTimer: NodeJS.Timeout | null = null;

async function loadCache(): Promise<Record<string, CacheEntry>> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(CACHE_FILE, "utf8"));
  } catch {
    cache = {};
  }
  return cache!;
}

export async function flushCache(): Promise<void> {
  if (!cache) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
  const tmp = `${CACHE_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(cache));
  await fs.rename(tmp, CACHE_FILE);
}

function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => void flushCache().catch(() => {}), 2000);
  saveTimer.unref?.();
}

/* ---------------- rate limit (serialised queue) ---------------- */
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;
function rateLimited<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCall + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  queue = run.catch(() => {});
  return run;
}

/* ---------------- Cuelinks ---------------- */
/**
 * Merchants whose Cuelinks campaign is LIVE for our channel (re-checked 16 Nov 2026 against the Cuelinks
 * Publisher convert API `affiliated: true`). Add a host here only after Cuelinks shows it as LIVE.
 * NOT live: croma.com (affiliated: false as of 16 Nov 2026), flipkart.com, reliancedigital.in, samsung.com
 * (India), myntra.com, amazon.in, hostinger.in, hostgator.in, hp.com, godaddy.com, dell.com.
 */
export const CUELINKS_LIVE_HOSTS = [
  "tatacliq.com",
  "vijaysales.com",
  "boat-lifestyle.com",
  "gonoise.com",
  "shopsy.in",
  "realme.com",
  "bluehost.com",
  "domain.com",
  "upgrad.com",
  "oppo.com",
  "lenovo.com",
  "asus.com",
  "bigrock.in",
  "coursera.org",
];

function cuelinksLiveHosts(): string[] {
  const extra = (process.env.CUELINKS_EXTRA_LIVE_HOSTS || "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
  return [...CUELINKS_LIVE_HOSTS, ...extra];
}

export function isCuelinksLiveUrl(raw: string): boolean {
  try {
    return hostMatches(new URL(raw).hostname, cuelinksLiveHosts());
  } catch {
    return false;
  }
}

function cuelinksChannelId(): string {
  return (process.env.NEXT_PUBLIC_CUELINKS_CID || "").trim().replace(/^"|"$/g, "");
}

export function cuelinksEnabled(): boolean {
  // Cuelinks account approved 2026-10-14. CUELINKS_DISABLED=1 turns all wrapping off.
  return process.env.CUELINKS_DISABLED !== "1" && /^\d+$/.test(cuelinksChannelId());
}

/** Cuelinks deep link (same format the Publisher API returns) — no API call, no extra latency. */
export function cuelinksDeepLink(raw: string, subId?: string): string {
  const cid = cuelinksChannelId();
  const sub = subId ? `&subid=${encodeURIComponent(subId)}` : "";
  return `https://linksredirect.com/?cid=${cid}${sub}&source=linkkit&url=${encodeURIComponent(raw)}`;
}

/** Portals short key present? Deep-link wrap only when set (never print the key). */
export function aliexpressPortalsEnabled(): boolean {
  return Boolean((process.env.ALIEXPRESS_AFF_SHORT_KEY || "").trim());
}

/**
 * Wrap an AliExpress product/search URL with the Portals deep-link tool.
 * Without ALIEXPRESS_AFF_SHORT_KEY, returns the raw AliExpress URL (still usable).
 */
export function aliexpressPortalsLink(raw: string): string {
  try {
    const u = new URL(raw);
    if (!hostMatches(u.hostname, ["aliexpress.com", "aliexpress.us", "aliexpress.ru", "s.click.aliexpress.com"])) {
      return raw;
    }
    // Already a Portals / s.click tracking link — leave alone.
    if (hostMatches(u.hostname, ["s.click.aliexpress.com"])) return raw;
    const key = (process.env.ALIEXPRESS_AFF_SHORT_KEY || "").trim();
    if (!key) return raw;
    const deep = new URL("https://s.click.aliexpress.com/deep_link.htm");
    deep.searchParams.set("aff_short_key", key);
    deep.searchParams.set("dl_target_url", u.toString());
    const tid = (process.env.ALIEXPRESS_TRACKING_ID || "").trim();
    if (tid) deep.searchParams.set("af", tid);
    return deep.toString();
  } catch {
    return raw;
  }
}

async function cuelinksConvert(raw: string, subId?: string): Promise<CacheEntry | null> {
  const key = process.env.CUELINKS_API_KEY;
  if (!key) return null;
  return rateLimited(async () => {
    const res = await fetch(CUELINKS_API, {
      method: "POST",
      headers: { Authorization: `Token ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(subId ? { url: raw, subid: subId } : { url: raw }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: { affiliate_url?: string; tracking_url?: string; affiliated?: boolean; campaign?: { name?: string } };
    };
    const out = json.data?.affiliate_url || json.data?.tracking_url;
    if (!out || !/^https?:\/\//.test(out)) return null;
    return { url: out, affiliated: Boolean(json.data?.affiliated), campaign: json.data?.campaign?.name, at: Date.now() };
  });
}

/** Convert any shop link. Never throws; returns the original link on failure or for non-LIVE merchants. */
export async function toAffiliateLink(raw: string, opts: { subId?: string } = {}): Promise<string> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return raw;
  }
  if (isAmazonUrl(u)) return amazonLink(raw);
  if (hostMatches(u.hostname, ["aliexpress.com", "aliexpress.us", "aliexpress.ru", "s.click.aliexpress.com"])) {
    return aliexpressPortalsLink(raw);
  }
  if (hostMatches(u.hostname, SKIP_HOSTS) || !cuelinksEnabled()) return raw;
  // Only LIVE Cuelinks merchants earn; everything else stays a plain link.
  if (isCuelinksLiveUrl(raw)) return cuelinksDeepLink(raw, opts.subId);
  if (process.env.CUELINKS_USE_API !== "1" || !process.env.CUELINKS_API_KEY) return raw;

  const cacheKey = `${opts.subId ?? ""}|${raw}`;
  try {
    const c = await loadCache();
    const hit = c[cacheKey];
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.affiliated ? hit.url : raw;
    const entry = await cuelinksConvert(raw, opts.subId);
    if (!entry) return raw;
    c[cacheKey] = entry;
    scheduleSave();
    return entry.affiliated ? entry.url : raw;
  } catch {
    return raw;
  }
}

/** Synchronous variant: Amazon tagging only, other links untouched. */
export function toAffiliateLinkSync(raw: string): string {
  return amazonLink(raw);
}

/* ---------------- geo routing for Amazon ---------------- */
type HeaderLike = { get(name: string): string | null };

/** India visitor? Country header (Cloudflare / proxy) first, then Accept-Language (en-IN, hi, ta, …). Unknown → India (site default). */
export function isIndiaVisitor(h: HeaderLike): boolean {
  const c = (h.get("cf-ipcountry") || h.get("x-country") || h.get("x-vercel-ip-country") || "").trim().toUpperCase();
  if (c && c !== "XX" && c !== "T1") return c === "IN";
  const al = (h.get("accept-language") || "").toLowerCase();
  if (!al) return true;
  return /(^|[,\s])(en-in|hi|ta|te|ml|kn|mr|bn|gu|pa)\b/.test(al);
}

/** amazon.com product link (US tag) when a US ASIN is known, else an amazon.com search for the exact model. */
export function amazonUsLink(query: string, usAsin?: string): string {
  if (usAsin) return `https://www.amazon.com/dp/${encodeURIComponent(usAsin)}?tag=${AMAZON_TAG_US}`;
  return `https://www.amazon.com/s?k=${encodeURIComponent(query)}&tag=${AMAZON_TAG_US}`;
}

/** Pick the Amazon destination for this visitor: amazon.in (IN tag) for India, amazon.com (US tag) otherwise. */
export function amazonForVisitor(h: HeaderLike, inUrl: string, query: string, usAsin?: string): string {
  return isIndiaVisitor(h) ? amazonLink(inUrl) : amazonUsLink(query, usAsin);
}
