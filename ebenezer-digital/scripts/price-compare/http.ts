/** Polite fetcher: one request at a time per host, randomized delays, robots.txt, block circuit-breaker. No captcha/login bypass. */
import { detectBlock } from "../../lib/price-compare/extract";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36 (compatible; EbenezerPriceCheck/1.0; +https://products.ebenezerdigital.com/prices)";
const MIN_DELAY: Record<string, number> = { "www.amazon.in": 15000, "www.flipkart.com": 6000 };
const DEFAULT_DELAY = 6000;
const lastAt: Record<string, number> = {};
const blocks: Record<string, number> = {};
const robots: Record<string, { disallow: RegExp[]; allow: RegExp[] } | null> = {};
export const hostStats: Record<string, { req: number; ok: number; blocked: number; error: number; reasons: Record<string, number> }> = {};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pat = (p: string) => new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));

async function loadRobots(host: string) {
  if (host in robots) return robots[host];
  try {
    const r = await fetch(`https://${host}/robots.txt`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
    const txt = r.ok ? await r.text() : "";
    const dis: RegExp[] = [], al: RegExp[] = [];
    let star = false;
    for (const raw of txt.split(/\r?\n/)) {
      const line = raw.replace(/#.*/, "").trim();
      const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
      if (!m) continue;
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (k === "user-agent") star = v === "*";
      else if (star && k === "disallow" && v) dis.push(pat(v));
      else if (star && k === "allow" && v) al.push(pat(v));
    }
    robots[host] = { disallow: dis, allow: al };
  } catch {
    robots[host] = null; // unreachable robots → be conservative only via blocks
  }
  return robots[host];
}

export async function robotsAllowed(url: string): Promise<boolean> {
  const u = new URL(url);
  const r = await loadRobots(u.host);
  if (!r) return true;
  const p = u.pathname + u.search;
  const longest = (arr: RegExp[]) => arr.filter((re) => re.test(p)).reduce((m, re) => Math.max(m, re.source.length), -1);
  const d = longest(r.disallow), a = longest(r.allow);
  return d < 0 || a >= d;
}

export function hostBlocked(host: string) {
  return (blocks[host] || 0) >= 3; // circuit-breaker: stop hitting a host for this run
}

export type FetchResult = { status: number; html: string; blocked?: string; disallowed?: boolean; error?: string };

export async function politeGet(url: string): Promise<FetchResult> {
  const u = new URL(url);
  const host = u.host;
  const st = (hostStats[host] ||= { req: 0, ok: 0, blocked: 0, error: 0, reasons: {} });
  if (!(await robotsAllowed(url))) return { status: 0, html: "", disallowed: true };
  if (hostBlocked(host)) return { status: 0, html: "", blocked: "circuit_open" };
  const base = MIN_DELAY[host] ?? DEFAULT_DELAY;
  const wait = (lastAt[host] || 0) + base + Math.random() * base - Date.now();
  if (wait > 0) await sleep(wait);
  lastAt[host] = Date.now();
  st.req++;
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", "Accept-Language": "en-IN,en;q=0.9" },
      redirect: "follow",
      signal: AbortSignal.timeout(25000),
    });
    const html = await r.text();
    const b = detectBlock(html, r.status);
    if (b) {
      blocks[host] = (blocks[host] || 0) + 1;
      st.blocked++;
      st.reasons[b] = (st.reasons[b] || 0) + 1;
      await sleep(30000 + Math.random() * 30000); // back off hard after any block
      return { status: r.status, html: "", blocked: b };
    }
    blocks[host] = 0;
    if (!r.ok) {
      st.error++;
      st.reasons[`http_${r.status}`] = (st.reasons[`http_${r.status}`] || 0) + 1;
      return { status: r.status, html: "", error: `http_${r.status}` };
    }
    st.ok++;
    return { status: r.status, html };
  } catch (e) {
    st.error++;
    st.reasons.fetch_error = (st.reasons.fetch_error || 0) + 1;
    return { status: 0, html: "", error: (e as Error).message.slice(0, 60) };
  }
}
