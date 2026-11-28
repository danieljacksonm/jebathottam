/**
 * Social autopost — runs on this VPS, captions written by the free AI chain (lib/ai-chain.ts).
 *
 *   npx tsx scripts/social-autopost.ts                 # cron: post any due IST slots for active platforms
 *   npx tsx scripts/social-autopost.ts --dry-run --one-per-platform [--preview-dir=DIR]
 *   npx tsx scripts/social-autopost.ts --check-tokens   # expiry warnings (+ Meta long-lived page token extension)
 *
 * Kill switch SOCIAL_AUTOPOST_DISABLED=1, per platform SOCIAL_<P>_DISABLED=1. Active only when token env vars exist.
 * Brand cards: black #0A0A0B / cream #F3EFE6 / green #10B981 + eben-mark.svg. YouTube Shorts auto-built with ffmpeg.
 * OAuth: Admin Settings → Connect YouTube (redirect https://ebenezerdigital.com/api/admin/youtube/callback),
 * or local helper npx tsx scripts/social-oauth-helper.ts (http://127.0.0.1:8787/...). File store: data/social/youtube.json.
 * Logs to data/social/log.jsonl. Never logs token values. Images: article's own image (our domains only),
 * real site screenshots (public/portfolio), or the branded card generator — never stock images.
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { loadProjectEnv } from "./load-project-env";
import { hydrateYoutubeRefreshTokenFromStore } from "../lib/social/youtube-tokens";
import { hydrateMetaFromStore } from "../lib/social/meta-tokens";
import { nextDraftFor, markDraftPosted, draftQueueId, draftIdFromQueueId, draftImagePath } from "../lib/social/launch-drafts";
loadProjectEnv();
applyEnvAliases();
hydrateYoutubeRefreshTokenFromStore();
hydrateMetaFromStore(); // admin-connected Ebenezer Page/IG (data/social/meta.json); env values win
import { aiComplete } from "../lib/ai-chain";
import { buildLockHeld } from "../lib/build-lock";
import { FREE_TOOL_SLUGS } from "../lib/free-tools-routing";
import { SERVICE_LANDINGS } from "../lib/services-catalog";
import { PROMO_DIR } from "../lib/catalog/autopilot";
import {
  PLATFORMS, SCHEDULE_IST, SOCIAL_DIR, LOG_FILE, QUEUE_FILE, MEDIA_DIR, VIDEO_DIR, PUBLIC_BASE_ENV,
  platformState, killSwitch, readQueue, readLog, applyEnvAliases, MAX_POSTS_PER_DAY, postsToday,
  type Platform, type QueueItem, type LogLine,
} from "../lib/social/config";
import { makeSquareCard, makeVerticalCard, makeShortsVideo } from "../lib/social/card";

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const ONE_EACH = args.includes("--one-per-platform");
const CHECK = args.includes("--check-tokens");
const DRAFT_PREVIEW = args.includes("--include-unapproved-drafts"); // dry-run only: preview drafts that are not approved yet
const AS_OF = DRY ? ((args.find((a) => a.startsWith("--as-of=")) || "").split("=")[1] || "") : ""; // dry-run only: pretend the IST date is YYYY-MM-DD
/** Rotating auto content (tools, products, affiliate, news, journal, brand) is OFF unless SOCIAL_AUTO_CONTENT=1 and SOCIAL_DRAFTS_ONLY is not 1.
 *  Default = drafts-only: only admin-approved drafts from /admin/social are ever posted. */
const AUTO_CONTENT = process.env.SOCIAL_AUTO_CONTENT === "1" && process.env.SOCIAL_DRAFTS_ONLY !== "1";
const DRAFT_SLOTS_IST = (process.env.SOCIAL_DRAFT_SLOTS_IST || "10:30").split(",").map((x) => x.trim()).filter((x) => /^\d{1,2}:\d\d$/.test(x));
const PREVIEW_DIR = (args.find((a) => a.startsWith("--preview-dir=")) || "").split("=")[1] || path.join(SOCIAL_DIR, "preview");
const GV = process.env.META_GRAPH_VERSION || "v26.0";
const PUBLIC_BASE = (process.env[PUBLIC_BASE_ENV] || "https://ebenezerdigital.com").replace(/\/$/, "");
const OWN_HOST = /(^|\.)ebenezerdigital\.(com|net|info|in)$/i;
const UA = "EbenezerSocialBot/1.0 (+https://ebenezerdigital.com)";

fs.mkdirSync(MEDIA_DIR, { recursive: true });
fs.mkdirSync(VIDEO_DIR, { recursive: true });

/* ---------------- log / queue ---------------- */
function log(level: LogLine["level"], event: string, o: Omit<LogLine, "ts" | "level" | "event"> = {}) {
  const line: LogLine = { ts: new Date().toISOString(), level, event, ...o };
  if (o.msg) line.msg = redact(o.msg).slice(0, 500);
  fs.appendFileSync(LOG_FILE, JSON.stringify(line) + "\n");
  console.log(`[social] ${level} ${event}${o.platform ? " " + o.platform : ""}${line.msg ? " — " + line.msg : ""}`);
}
function redact(s: string) {
  let out = s;
  for (const [k, v] of Object.entries(process.env)) if (v && v.length >= 12 && /TOKEN|SECRET|KEY/.test(k)) out = out.split(v).join("***");
  return out.replace(/access_token=[^&\s"]+/g, "access_token=***");
}
function saveQueue(q: QueueItem[]) {
  const keep = q.slice(-500);
  fs.writeFileSync(QUEUE_FILE + ".tmp", JSON.stringify(keep, null, 2));
  fs.renameSync(QUEUE_FILE + ".tmp", QUEUE_FILE);
}
const dedupeKey = (p: string, url: string) => `${p}|${url.replace(/[?#].*$/, "").replace(/\/$/, "")}`;

/* ---------------- time (IST) ---------------- */
function ist(d = new Date()) {
  const t = new Date(d.getTime() + 5.5 * 3600e3);
  return { date: t.toISOString().slice(0, 10), mins: t.getUTCHours() * 60 + t.getUTCMinutes(), doy: Math.floor(t.getTime() / 864e5) };
}

/* ---------------- content sources ---------------- */
type Candidate = { kind: string; url: string; title: string; summary: string; affiliate: boolean; imageUrl?: string; imageFile?: string; cardLabel: string };

async function get(url: string, host?: string): Promise<string> {
  const r = await fetch(url, { headers: { "User-Agent": UA, ...(host ? { Host: host } : {}) }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}
const decode = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/<[^>]+>/g, "").trim();
function rssItems(xml: string, n = 15) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, n).map((m) => {
    const b = m[1];
    const tag = (t: string) => decode((b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1] || "");
    const img = (b.match(/<media:content[^>]*url="([^"]+)"/) || b.match(/<enclosure[^>]*url="([^"]+)"/) || [])[1];
    return { title: tag("title"), link: tag("link"), desc: tag("description"), img };
  });
}
async function pageMeta(url: string) {
  const html = await get(url);
  const meta = (p: string) => decode((html.match(new RegExp(`<meta[^>]+(?:property|name)="${p}"[^>]+content="([^"]*)"`, "i")) || html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="${p}"`, "i")) || [])[1] || "");
  return { title: meta("og:title") || decode((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || ""), desc: meta("og:description") || meta("description"), image: meta("og:image") };
}
const ownImage = (u?: string) => { try { return u && OWN_HOST.test(new URL(u).hostname) ? u : undefined; } catch { return undefined; } };

async function sources(): Promise<Record<string, Candidate[]>> {
  const out: Record<string, Candidate[]> = { product: [], journal: [], news: [], tool: [], software: [], brand: [] };
  const safe = async (k: string, fn: () => Promise<void>) => { try { await fn(); } catch (e) { log("warn", "source-failed", { msg: `${k}: ${(e as Error).message}` }); } };
  await safe("products", async () => {
    for (const f of fs.readdirSync(PROMO_DIR).filter((x) => x.endsWith(".json")).sort().reverse().slice(0, 20)) {
      const p = JSON.parse(fs.readFileSync(path.join(PROMO_DIR, f), "utf8"));
      const facts = (p.captions || []).find((c: any) => c.platform === "facebook")?.text || "";
      out.product.push({ kind: "product", url: p.url, title: p.title || p.id.replace(/^\d{4}-\d\d-\d\d-/, "").replace(/-/g, " ").replace(/^\w/, (c: string) => c.toUpperCase()).replace(/(\d+)k\b/, "₹$1k"), summary: facts.slice(0, 700), affiliate: true, imageFile: p.image ? path.join(PROMO_DIR, p.image) : undefined, cardLabel: p.kind === "new-product" ? "NEW ON EBENEZER PRODUCTS" : "BUYING GUIDE" });
    }
  });
  await safe("journal", async () => {
    for (const i of rssItems(await get("http://127.0.0.1:3000/api/blog/rss", "journal.ebenezerdigital.info"), 12))
      out.journal.push({ kind: "journal", url: i.link, title: i.title, summary: i.desc, affiliate: false, imageUrl: ownImage(i.img), cardLabel: "EBENEZER JOURNAL" });
  });
  await safe("news", async () => {
    // News photos are mostly third-party wire images: we use our branded card instead of re-posting them.
    for (const i of rssItems(await get("http://127.0.0.1:3000/api/news/rss", "news.ebenezerdigital.info"), 12))
      out.news.push({ kind: "news", url: i.link, title: i.title, summary: i.desc, affiliate: false, imageUrl: ownImage(i.img), cardLabel: "NEWS EXPLAINER" });
  });
  for (const slug of FREE_TOOL_SLUGS) {
    const name = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    out.tool.push({ kind: "tool", url: `https://ebenezerdigital.net/tools/${slug}`, title: `${name} — free online tool`, summary: `Free browser tool on ebenezerdigital.net: ${name}. No signup.`, affiliate: false, imageFile: "public/portfolio/ebenezer-net-desktop.webp", cardLabel: "FREE TOOL" });
  }
  await safe("software", async () => {
    const idx = await get("https://tools.ebenezerdigital.com/sitemaps/0");
    const urls = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => /\/(reviews?|compare|guides|deals|best|vs|software)\/[^/]+/.test(u)).slice(0, 25);
    for (const u of urls) out.software.push({ kind: "software", url: u, title: "", summary: "", affiliate: true, cardLabel: "SOFTWARE PICKS" });
  });
  for (const s of SERVICE_LANDINGS) {
    out.brand.push({ kind: "brand", url: `https://ebenezerdigital.com/services/${s.slug}`, title: `${s.title} — Ebenezer Digital, Madurai`, summary: `${s.forWho} ${s.value} Capabilities: ${s.capabilities.slice(0, 4).join("; ")}.`, affiliate: false, imageFile: "public/portfolio/ebenezer-saas-desktop.webp", cardLabel: "EBENEZER DIGITAL · MADURAI" });
  }
  return out;
}
const ROTATION = ["product", "journal", "brand", "news", "tool", "software"];

/* ---------------- images ---------------- */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
function wrap(s: string, n: number) {
  const out: string[] = []; let line = "";
  for (const w of s.split(/\s+/)) { if ((line + " " + w).trim().length > n) { out.push(line.trim()); line = w; } else line += " " + w; }
  if (line.trim()) out.push(line.trim());
  return out.slice(0, 5);
}
async function makeImage(c: Candidate, id: string): Promise<string> {
  return makeSquareCard(
    { title: c.title, url: c.url, cardLabel: c.cardLabel, affiliate: c.affiliate, kind: c.kind, imageUrl: c.imageUrl, imageFile: c.imageFile },
    id,
    (msg) => log("warn", "image-source-failed", { id, msg }),
  );
}
async function makeVideoFor(c: Candidate, id: string): Promise<string | undefined> {
  try {
    const vert = await makeVerticalCard(
      { title: c.title, url: c.url, cardLabel: c.cardLabel, affiliate: c.affiliate, kind: c.kind, imageUrl: c.imageUrl, imageFile: c.imageFile },
      id,
    );
    const mp4 = makeShortsVideo(vert, id, 9);
    if (!mp4) log("warn", "video-failed", { id, msg: "ffmpeg could not build Shorts mp4" });
    return mp4;
  } catch (e) {
    log("warn", "video-failed", { id, msg: (e as Error).message });
    return undefined;
  }
}

/* ---------------- captions (free AI chain) ---------------- */
const RULES: Record<Platform, string> = {
  x: "max 250 characters including the link; 0-2 hashtags",
  instagram: "2-5 short lines, then 4-6 relevant hashtags; links are not clickable, so say 'link in bio' and do not paste the URL",
  facebook: "2-4 short paragraphs, include the link at the end",
  linkedin: "professional, 3-5 short lines, include the link, 2-3 hashtags",
  telegram: "max 900 characters, plain text, include the link",
  youtube: "Shorts title (max 90 chars) on the first line, then a 2-line description with the link",
};
async function captions(c: Candidate, plats: Platform[]): Promise<Record<string, string>> {
  const sys = "You write honest social media captions for Ebenezer Digital (a web studio in Madurai, Tamil Nadu, India). Rules: no hype, no superlatives like 'best ever', no invented numbers, statistics, prices, ratings or testimonials — use only the facts given. Plain friendly English; you may add one short Tamil phrase in Tamil script where it reads naturally. " + (c.affiliate ? "This post contains an affiliate link: every caption MUST include the words \"affiliate link\" and #ad." : "This is not an affiliate post: do not use #ad.") + " Return JSON only.";
  const user = `Item type: ${c.kind}\nTitle: ${c.title}\nFacts: ${c.summary || "(none beyond the title)"}\nLink: ${c.url}\n\nWrite one caption per platform:\n${plats.map((p) => `- ${p}: ${RULES[p]}`).join("\n")}\nReturn {"captions":{${plats.map((p) => `"${p}":"..."`).join(",")}}}`;
  let res: Record<string, string> = {};
  for (const tier of ["light", "strong"] as const) {
    try {
      const { text } = await aiComplete([{ role: "system", content: sys }, { role: "user", content: user }], { tier, json: true, maxTokens: 1500, temperature: 0.5 });
      res = JSON.parse((text.match(/\{[\s\S]*\}/) || ["{}"])[0]).captions || {};
      if (plats.every((p) => typeof res[p] === "string" && res[p].trim())) break;
    } catch (e) { log("warn", "ai-caption-failed", { msg: `${tier}: ${(e as Error).message}` }); }
  }
  for (const p of plats) {
    let t = (res[p] || `${c.title}\n${p === "instagram" ? "Link in bio." : c.url}`).trim();
    if (c.affiliate && !/#ad\b/i.test(t)) t += " #ad";
    if (c.affiliate && !/affiliate link/i.test(t)) t += " (affiliate link)";
    if (!c.affiliate) t = t.replace(/\s*#ad\b/gi, "");
    if (p !== "instagram" && !t.includes(c.url)) t += `\n${c.url}`;
    if (p === "x" && t.replace(/https?:\/\/\S+/g, "x".repeat(23)).length > 280) {
      const tail = ` ${c.url}${c.affiliate ? " #ad" : ""}`;
      t = t.replace(c.url, "").replace(/\s*#ad\b/gi, "").trim().slice(0, 280 - 23 - (c.affiliate ? 5 : 0) - 2).replace(/\s+\S*$/, "…") + tail;
    }
    if (p === "telegram") t = t.slice(0, 1024);
    res[p] = t;
  }
  return res;
}

/* ---------------- platform publishers ---------------- */
async function withRetry<T>(p: Platform, id: string, fn: () => Promise<T>): Promise<T> {
  const waits = [0, 5000, 30000];
  let last: Error = new Error("unknown");
  for (let i = 0; i < waits.length; i++) {
    if (waits[i]) await new Promise((r) => setTimeout(r, waits[i]));
    try { return await fn(); } catch (e) {
      last = e as Error;
      log("warn", "post-attempt-failed", { platform: p, id, msg: `attempt ${i + 1}: ${last.message}` });
      if (/\b(400|401|403|190|10|200)\b.*(permission|token|auth)|invalid.*token/i.test(last.message)) break; // auth errors: don't hammer
    }
  }
  throw last;
}
async function jfetch(url: string, init: RequestInit) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(60000) });
  const text = await r.text();
  let j: any; try { j = JSON.parse(text); } catch { j = { raw: text.slice(0, 300) }; }
  if (!r.ok || j.error || j.ok === false) throw new Error(`${r.status} ${JSON.stringify(j.error || j.description || j.detail || j.raw || j).slice(0, 300)}`);
  return j;
}
const env = (k: string) => process.env[k] || "";
const blob = (file: string) => new Blob([fs.readFileSync(file)], { type: "image/jpeg" });

async function postTelegram(caption: string, img: string) {
  const fd = new FormData(); fd.append("chat_id", env("TELEGRAM_CHANNEL_ID")); fd.append("caption", caption); fd.append("photo", blob(img), path.basename(img));
  const j = await jfetch(`https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/sendPhoto`, { method: "POST", body: fd });
  return String(j.result?.message_id);
}
async function postFacebook(caption: string, img: string) {
  const fd = new FormData(); fd.append("message", caption); fd.append("access_token", env("META_PAGE_ACCESS_TOKEN")); fd.append("source", blob(img), path.basename(img));
  const j = await jfetch(`https://graph.facebook.com/${GV}/${env("META_PAGE_ID")}/photos`, { method: "POST", body: fd });
  return String(j.post_id || j.id);
}
async function postInstagram(caption: string, img: string, _video?: string) {
  const ig = env("META_IG_USER_ID"), tok = env("META_PAGE_ACCESS_TOKEN");
  const lim = await jfetch(`https://graph.facebook.com/${GV}/${ig}/content_publishing_limit?fields=config,quota_usage&access_token=${tok}`, {});
  const d = lim.data?.[0]; if (d && d.config?.quota_total && d.quota_usage >= d.config.quota_total) throw new Error("IG publishing quota reached for 24h");
  const imageUrl = `${PUBLIC_BASE}/api/social-media?f=${path.basename(img)}`;
  const c = await jfetch(`https://graph.facebook.com/${GV}/${ig}/media`, { method: "POST", body: new URLSearchParams({ image_url: imageUrl, caption, access_token: tok }) });
  for (let i = 0; i < 10; i++) {
    const s = await jfetch(`https://graph.facebook.com/${GV}/${c.id}?fields=status_code&access_token=${tok}`, {});
    if (s.status_code === "FINISHED") break;
    if (s.status_code === "ERROR") throw new Error("IG container processing error");
    await new Promise((r) => setTimeout(r, 5000));
  }
  const p = await jfetch(`https://graph.facebook.com/${GV}/${ig}/media_publish`, { method: "POST", body: new URLSearchParams({ creation_id: c.id, access_token: tok }) });
  return String(p.id);
}
function oauth1(method: string, url: string) {
  const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const o: Record<string, string> = { oauth_consumer_key: env("X_API_KEY"), oauth_nonce: crypto.randomBytes(16).toString("hex"), oauth_signature_method: "HMAC-SHA1", oauth_timestamp: String(Math.floor(Date.now() / 1000)), oauth_token: env("X_ACCESS_TOKEN"), oauth_version: "1.0" };
  const base = [method, enc(url), enc(Object.keys(o).sort().map((k) => `${enc(k)}=${enc(o[k])}`).join("&"))].join("&");
  o.oauth_signature = crypto.createHmac("sha1", `${enc(env("X_API_SECRET"))}&${enc(env("X_ACCESS_TOKEN_SECRET"))}`).update(base).digest("base64");
  return "OAuth " + Object.keys(o).sort().map((k) => `${enc(k)}="${enc(o[k])}"`).join(", ");
}
async function postX(caption: string, img: string) {
  let mediaId: string | undefined;
  try {
    const u = "https://api.x.com/2/media/upload";
    const fd = new FormData(); fd.append("media", blob(img), path.basename(img)); fd.append("media_category", "tweet_image");
    const m = await jfetch(u, { method: "POST", headers: { Authorization: oauth1("POST", u) }, body: fd });
    mediaId = m.data?.id || m.media_id_string;
  } catch (e) { log("warn", "x-media-upload-failed", { platform: "x", msg: (e as Error).message }); }
  const u = "https://api.x.com/2/tweets";
  const j = await jfetch(u, { method: "POST", headers: { Authorization: oauth1("POST", u), "Content-Type": "application/json" }, body: JSON.stringify({ text: caption, ...(mediaId ? { media: { media_ids: [mediaId] } } : {}) }) });
  return String(j.data?.id);
}
async function postLinkedIn(caption: string, img: string, alt: string) {
  const h = { Authorization: `Bearer ${env("LINKEDIN_ACCESS_TOKEN")}`, "LinkedIn-Version": env("LINKEDIN_API_VERSION") || "202609", "X-Restli-Protocol-Version": "2.0.0", "Content-Type": "application/json" };
  const owner = env("LINKEDIN_AUTHOR_URN");
  const init = await jfetch("https://api.linkedin.com/rest/images?action=initializeUpload", { method: "POST", headers: h, body: JSON.stringify({ initializeUploadRequest: { owner } }) });
  const up = await fetch(init.value.uploadUrl, { method: "PUT", headers: { Authorization: h.Authorization }, body: fs.readFileSync(img) });
  if (!up.ok) throw new Error(`linkedin image upload ${up.status}`);
  const commentary = caption.replace(/([\\|{}@\[\]()<>#*_~])/g, (m) => (m === "#" ? m : "\\" + m)); // little-text escaping, keep hashtags
  const r = await fetch("https://api.linkedin.com/rest/posts", { method: "POST", headers: h, signal: AbortSignal.timeout(60000), body: JSON.stringify({ author: owner, commentary, visibility: "PUBLIC", distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] }, content: { media: { id: init.value.image, altText: alt.slice(0, 300) } }, lifecycleState: "PUBLISHED", isReshareDisabledByAuthor: false }) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.headers.get("x-restli-id") || "ok";
}
function youtubeVideos(): string[] {
  const dir = path.join(SOCIAL_DIR, "videos");
  try { return fs.readdirSync(dir).filter((f) => /\.mp4$/i.test(f)).map((f) => path.join(dir, f)); } catch { return []; }
}
async function postYouTube(caption: string, video: string) {
  const tok = await jfetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: env("YOUTUBE_CLIENT_ID"), client_secret: env("YOUTUBE_CLIENT_SECRET"), refresh_token: env("YOUTUBE_REFRESH_TOKEN"), grant_type: "refresh_token" }) });
  const [title, ...rest] = caption.split("\n");
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", { method: "POST", headers: { Authorization: `Bearer ${tok.access_token}`, "Content-Type": "application/json", "X-Upload-Content-Type": "video/mp4" }, body: JSON.stringify({ snippet: { title: `${title.slice(0, 90)} #Shorts`, description: rest.join("\n"), categoryId: "28" }, status: { privacyStatus: "public", selfDeclaredMadeForKids: false } }) });
  if (!init.ok) throw new Error(`yt init ${init.status}`);
  const up = await jfetch(init.headers.get("location")!, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: fs.readFileSync(video) });
  return String(up.id);
}
async function publish(p: Platform, it: QueueItem): Promise<string> {
  switch (p) {
    case "telegram": return postTelegram(it.caption, it.image!);
    case "facebook": return postFacebook(it.caption, it.image!);
    case "instagram": return postInstagram(it.caption, it.image!, it.video);
    case "x": return postX(it.caption, it.image!);
    case "linkedin": return postLinkedIn(it.caption, it.image!, it.title);
    case "youtube": {
      if (!it.video) throw new Error("YouTube needs an mp4 Shorts file");
      return postYouTube(it.caption, it.video);
    }
  }
}

/* ---------------- token expiry checks ---------------- */
function setEnvVar(name: string, value: string) {
  const f = path.join(process.cwd(), ".env");
  const src = fs.readFileSync(f, "utf8");
  fs.copyFileSync(f, `${f}.bak-social-${Date.now()}`);
  const re = new RegExp(`^${name}=.*$`, "m");
  fs.writeFileSync(f, re.test(src) ? src.replace(re, `${name}=${value}`) : src.replace(/\n?$/, `\n${name}=${value}\n`), { mode: 0o600 });
  process.env[name] = value;
}
async function checkTokens() {
  const warnDays = 14, now = Date.now() / 1000;
  const app = env("META_APP_ID") && env("META_APP_SECRET") ? `${env("META_APP_ID")}|${env("META_APP_SECRET")}` : "";
  if (env("META_PAGE_ACCESS_TOKEN")) {
    if (!app) log("warn", "token-check", { platform: "facebook", msg: "META_APP_ID/META_APP_SECRET not set: cannot check Meta token expiry" });
    else {
      try {
        const d = (await jfetch(`https://graph.facebook.com/${GV}/debug_token?input_token=${env("META_PAGE_ACCESS_TOKEN")}&access_token=${app}`, {})).data;
        const exp = Number(d.expires_at || 0);
        if (!d.is_valid) log("error", "token-invalid", { platform: "facebook", msg: "META_PAGE_ACCESS_TOKEN is invalid" });
        else if (exp === 0) log("info", "token-ok", { platform: "facebook", msg: "Meta page token does not expire" });
        else {
          const days = (exp - now) / 86400;
          log(days < warnDays ? "warn" : "info", "token-expiry", { platform: "facebook", msg: `Meta page token expires in ${days.toFixed(1)} days` });
          if (env("META_USER_ACCESS_TOKEN")) await extendMeta();
        }
      } catch (e) { log("warn", "token-check-failed", { platform: "facebook", msg: (e as Error).message }); }
    }
  } else if (env("META_USER_ACCESS_TOKEN") && app && env("META_PAGE_ID")) await extendMeta();
  if (env("LINKEDIN_ACCESS_TOKEN")) {
    let exp = env("LINKEDIN_TOKEN_EXPIRES_AT") ? Date.parse(env("LINKEDIN_TOKEN_EXPIRES_AT")) / 1000 : 0;
    if (env("LINKEDIN_CLIENT_ID") && env("LINKEDIN_CLIENT_SECRET")) {
      try {
        const j = await jfetch("https://www.linkedin.com/oauth/v2/introspectToken", { method: "POST", body: new URLSearchParams({ client_id: env("LINKEDIN_CLIENT_ID"), client_secret: env("LINKEDIN_CLIENT_SECRET"), token: env("LINKEDIN_ACCESS_TOKEN") }) });
        if (j.active === false) log("error", "token-invalid", { platform: "linkedin", msg: "LinkedIn token inactive" });
        if (j.expires_at) exp = Number(j.expires_at);
      } catch (e) { log("warn", "token-check-failed", { platform: "linkedin", msg: (e as Error).message }); }
    }
    if (exp) { const days = (exp - now) / 86400; log(days < warnDays ? "warn" : "info", "token-expiry", { platform: "linkedin", msg: `LinkedIn token expires in ${days.toFixed(1)} days (60-day tokens; re-authorize before expiry)` }); }
    else log("warn", "token-expiry", { platform: "linkedin", msg: "Set LINKEDIN_TOKEN_EXPIRES_AT (YYYY-MM-DD) or LINKEDIN_CLIENT_ID/SECRET so expiry can be tracked" });
  }
  if (env("TELEGRAM_BOT_TOKEN")) {
    try { await jfetch(`https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/getMe`, {}); log("info", "token-ok", { platform: "telegram", msg: "bot token valid (does not expire)" }); }
    catch (e) { log("error", "token-invalid", { platform: "telegram", msg: (e as Error).message }); }
  }
  if (env("YOUTUBE_REFRESH_TOKEN")) {
    try { await jfetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: env("YOUTUBE_CLIENT_ID"), client_secret: env("YOUTUBE_CLIENT_SECRET"), refresh_token: env("YOUTUBE_REFRESH_TOKEN"), grant_type: "refresh_token" }) }); log("info", "token-ok", { platform: "youtube", msg: "refresh token works (apps in 'Testing' status get 7-day refresh tokens — publish the OAuth app)" }); }
    catch (e) { log("error", "token-invalid", { platform: "youtube", msg: (e as Error).message }); }
  }
  if (env("X_ACCESS_TOKEN")) log("info", "token-ok", { platform: "x", msg: "OAuth 1.0a user tokens do not expire unless revoked" });
}
/** Short-lived user token → long-lived user token (~60 days) → Page token that does not expire. Written to .env (backup kept). */
async function extendMeta() {
  try {
    const ll = await jfetch(`https://graph.facebook.com/${GV}/oauth/access_token?grant_type=fb_exchange_token&client_id=${env("META_APP_ID")}&client_secret=${env("META_APP_SECRET")}&fb_exchange_token=${env("META_USER_ACCESS_TOKEN")}`, {});
    const pg = await jfetch(`https://graph.facebook.com/${GV}/${env("META_PAGE_ID")}?fields=access_token,instagram_business_account&access_token=${ll.access_token}`, {});
    if (!pg.access_token) throw new Error("no page access_token returned (check pages_show_list / pages_manage_posts permissions)");
    setEnvVar("META_USER_ACCESS_TOKEN", ll.access_token);
    setEnvVar("META_PAGE_ACCESS_TOKEN", pg.access_token);
    if (!env("META_IG_USER_ID") && pg.instagram_business_account?.id) setEnvVar("META_IG_USER_ID", pg.instagram_business_account.id);
    log("info", "meta-token-extended", { platform: "facebook", msg: "stored long-lived page token in .env (value not logged)" });
  } catch (e) { log("warn", "meta-extend-failed", { platform: "facebook", msg: (e as Error).message }); }
}

/* ---------------- main ---------------- */
async function buildItem(p: Platform, c: Candidate, caps: Record<string, string>, image: string): Promise<QueueItem> {
  return { id: crypto.createHash("sha1").update(dedupeKey(p, c.url) + Date.now()).digest("hex").slice(0, 12), platform: p, sourceKind: c.kind, url: c.url, title: c.title, caption: caps[p], image, affiliate: c.affiliate, status: "queued", attempts: 0, createdAt: new Date().toISOString() };
}
async function fillSoftware(c: Candidate) {
  if (c.kind !== "software" || c.title) return;
  const m = await pageMeta(c.url);
  c.title = m.title.replace(/\s*[|–-]\s*Ebenezer.*$/i, "") || c.url; c.summary = m.desc; c.imageUrl = ownImage(m.image);
}
function pick(all: Record<string, Candidate[]>, p: Platform, slotIdx: number, used: Set<string>): Candidate | undefined {
  const start = (ist().doy * 3 + slotIdx + PLATFORMS.indexOf(p)) % ROTATION.length;
  for (let i = 0; i < ROTATION.length; i++) {
    const kind = ROTATION[(start + i) % ROTATION.length];
    if (p === "linkedin" && kind === "news") continue; // keep LinkedIn to own work/products
    const list = kind === "tool" || kind === "brand" ? [...all[kind]].sort(() => Math.random() - 0.5) : all[kind];
    const c = list.find((x) => !used.has(dedupeKey(p, x.url)));
    if (c) return c;
  }
}

async function main() {
  if (killSwitch() && !DRY) { log("info", "kill-switch", { msg: "SOCIAL_AUTOPOST_DISABLED=1 — nothing posted" }); return; }
  if (buildLockHeld() && !DRY) { console.log("[social] build lock held — skipping"); return; }
  if (CHECK) return checkTokens();

  const queue = readQueue();
  const used = new Set(queue.filter((q) => q.status === "posted" || q.status === "queued").map((q) => dedupeKey(q.platform, q.url)));
  const state = (() => { try { return JSON.parse(fs.readFileSync(path.join(SOCIAL_DIR, "state.json"), "utf8")); } catch { return { done: {} as Record<string, string> }; } })();
  const now = ist();
  if (AS_OF && /^\d{4}-\d\d-\d\d$/.test(AS_OF)) now.date = AS_OF;
  console.log(`[social] mode: ${AUTO_CONTENT ? "auto content + approved drafts" : "DRAFTS-ONLY (approved drafts only)"}${DRY ? " · dry-run" : ""} · IST date ${now.date}`);

  // Which (platform, slot) pairs are due now?
  const due: { p: Platform; slot: number }[] = [];
  for (const p of PLATFORMS) {
    const st = platformState(p);
    if (!AUTO_CONTENT && p === "youtube") continue; // YouTube only posts generated Shorts (auto content)
    if (ONE_EACH) { due.push({ p, slot: 0 }); continue; }
    if (!st.active) continue;
    // Drafts-only: every platform uses the draft slot(s) (default 10:30 IST); slot ids 100+ keep their "done" state apart from auto slots.
    const slots = AUTO_CONTENT ? SCHEDULE_IST[p] : DRAFT_SLOTS_IST;
    const base = AUTO_CONTENT ? 0 : 100;
    slots.forEach((hm, j) => {
      const i = base + j;
      const [h, m] = hm.split(":").map(Number); const at = h * 60 + m;
      const k = `${p}#${i}`;
      if (state.done[k] !== now.date && now.mins >= at && now.mins < at + 180) due.push({ p, slot: i });
    });
  }
  if (!due.length) { console.log("[social] nothing due"); return; }
  if (!DRY && now.mins < 30) await checkTokens().catch(() => {}); // cheap daily check right after midnight IST if a slot is due then

  let allCache: Record<string, Candidate[]> | null = null;
  const loadAll = async () => (allCache ||= await sources()); // only fetched when auto content is allowed
  for (const { p, slot } of due) {
    const st = platformState(p);
    try {
      // Rate limit: hard daily cap even if schedule expands
      if (!DRY && postsToday(p, queue, now.date) >= MAX_POSTS_PER_DAY[p]) {
        log("info", "rate-limited", { platform: p, msg: `already posted ${MAX_POSTS_PER_DAY[p]} today (IST)` });
        state.done[`${p}#${slot}`] = now.date;
        continue;
      }
      // Retry an earlier failed post for this platform first (max 3 runs), else build a new one.
      let it = queue.find((q) => q.platform === p && q.status === "failed" && q.attempts < 3 && !DRY && (AUTO_CONTENT || q.sourceKind === "draft"));
      // Admin-approved hand-written drafts (/admin/social) go before rotating auto content.
      if (!it && p !== "youtube") {
        // At most ONE draft per platform per IST day.
        const draftsToday = queue.filter((q) => q.platform === p && q.sourceKind === "draft" && q.status === "posted" && q.postedAt && ist(new Date(q.postedAt)).date === now.date).length;
        const d = draftsToday ? undefined : nextDraftFor(p, DRY && DRAFT_PREVIEW, now.date);
        if (d) {
          it = { id: draftQueueId(d, p), platform: p, sourceKind: "draft", url: d.url, title: d.title, caption: d.caption, image: draftImagePath(d), affiliate: false, status: "queued", attempts: 0, createdAt: new Date().toISOString() };
          if (!DRY) queue.push(it);
        }
      }
      if (!it && !AUTO_CONTENT) {
        console.log(`[social] ${p}: no approved draft due for ${now.date} — nothing to post (drafts-only)`);
        continue; // slot not marked done, so a draft approved later today can still go out in this slot window
      }
      if (!it) {
        const all = await loadAll();
        let c = pick(all, p, slot, used);
        while (c && c.kind === "software" && !c.title) { try { await fillSoftware(c); } catch { all.software = all.software.filter((x) => x !== c); c = pick(all, p, slot, used); } }
        if (!c) { log("warn", "no-content", { platform: p, msg: "nothing new to post" }); continue; }
        const caps = await captions(c, [p]);
        const id = crypto.createHash("sha1").update(c.url).digest("hex").slice(0, 16);
        const image = await makeImage(c, `${c.kind}-${id}`);
        it = await buildItem(p, c, caps, image);
        if (p === "youtube" || process.env.SOCIAL_IG_REELS === "1") {
          const vid = await makeVideoFor(c, `${c.kind}-${id}`);
          if (vid) it.video = vid;
        }
        if (p === "youtube" && !it.video) {
          log("warn", "no-content", { platform: p, msg: "could not generate Shorts mp4" });
          continue;
        }
        used.add(dedupeKey(p, c.url));
        if (!DRY) queue.push(it);
      }
      if (DRY) {
        fs.mkdirSync(PREVIEW_DIR, { recursive: true });
        const extra = it.video ? `\nVideo: ${it.video}` : "";
        fs.writeFileSync(path.join(PREVIEW_DIR, `preview-${p}.txt`), `Platform: ${p}${st.active ? "" : ` (inactive — missing env: ${st.missing.join(", ")})`}\nSource: ${it.sourceKind} — ${it.title}\nURL: ${it.url}\nImage: preview-${p}.png${extra}\nWould post at (IST): ${(AUTO_CONTENT ? SCHEDULE_IST[p] : DRAFT_SLOTS_IST).join(", ")}\n\n----- caption -----\n${it.caption}\n`);
        if (it.image) { const sharp = (await import("sharp")).default; await sharp(it.image).png().toFile(path.join(PREVIEW_DIR, `preview-${p}.png`)); }
        if (p === "youtube" && it.video) {
          // also emit a vertical still preview for humans
          const vertStill = it.video.replace(/\.mp4$/i, "").replace(/videos/, "media") + "-vert.jpg";
          const alt = path.join(MEDIA_DIR, path.basename(it.video, ".mp4") + "-vert.jpg");
          const still = fs.existsSync(alt) ? alt : (fs.existsSync(vertStill) ? vertStill : it.image);
          if (still) { const sharp = (await import("sharp")).default; await sharp(still).png().toFile(path.join(PREVIEW_DIR, `preview-${p}-vert.png`)); }
        }
        log("info", "dry-run", { platform: p, id: it.id, msg: `${it.sourceKind}: ${it.title}` });
        continue;
      }
      it.attempts++;
      try {
        it.remoteId = await withRetry(p, it.id, () => publish(p, it!));
        it.status = "posted"; it.postedAt = new Date().toISOString(); it.error = undefined;
        { const did = draftIdFromQueueId(it.id); if (did) markDraftPosted(did, p, it.remoteId); }
        log("info", "posted", { platform: p, id: it.id, msg: `${it.sourceKind}: ${it.url}` });
      } catch (e) {
        it.status = "failed"; it.error = redact((e as Error).message).slice(0, 300);
        log("error", "post-failed", { platform: p, id: it.id, msg: it.error });
      }
      state.done[`${p}#${slot}`] = now.date;
    } catch (e) {
      log("error", "slot-error", { platform: p, msg: (e as Error).message });
    }
    if (!DRY) { saveQueue(queue); fs.writeFileSync(path.join(SOCIAL_DIR, "state.json"), JSON.stringify(state)); }
  }
}
main().catch((e) => { log("error", "fatal", { msg: (e as Error).message }); process.exitCode = 1; });
void readLog;
