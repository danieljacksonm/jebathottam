/**
 * Service-blog writer for ebenezerdigital.com /insights (studio-insights).
 *
 *   npx tsx scripts/com-blog-writer.ts --mode=write [--dry-run]
 *   npx tsx scripts/com-blog-writer.ts --mode=translate [--budget-min=15] [--locales=..] [--slug=..]
 *
 * Writes quality-gated service articles as data/content/studio-insights-*.article.json
 * (same surface the /insights pages already load). Translations use LocalizedContent
 * contentKey studio-insights:{slug} + the shared free translate chain.
 *
 * Pace: ~2-3 posts/day. Hold news/catalog/amazon/journal AI locks (see cron).
 * NEVER link to news. NEVER invent Amazon ASINs. Link real /services and /work pages.
 */
import { invalidateSitemaps } from "../lib/sitemap-invalidate";
import { buildLockHeld } from "../lib/build-lock";
import fs from "fs";
import path from "path";
import os from "os";
import http from "http";
import { PrismaClient } from "@prisma/client";
import { loadProjectEnv } from "./load-project-env";
import { cloudFallbackSpecs } from "../lib/ai-writer-fallbacks";
import { cool, cooldownFor, coolKey, cooling } from "../lib/ai-cooldown";
import { EDITORIAL_VOICE } from "../lib/ai-editorial";
import { writerFacts } from "../lib/writer-facts";
import { judgeOutput, QUALITY_THRESHOLD } from "../lib/ai-quality";
import { translateTexts } from "../lib/translate";
import { hasRepetitionLoop } from "../lib/translate/checks";
import { assignUniqueImage } from "../lib/content-quality/unique-images";
import { ARTICLE_WORDS, STRUCTURE_BRIEF, STRUCTURE_REPAIR_HINT, STRUCTURE_RULES, checkArticleStructure, normalizeArticleMarkdown } from "../lib/content-quality/article-structure";
import { blogSourceHash, saveBlogLocaleOverlay } from "../lib/blog-localize";
import type { GeneratedArticle } from "../lib/content-engine/types";
import { saveArticle, loadArticles } from "../lib/content-engine";

/* ------------------------------------------------------------------ config */
const WRITER_AUTHOR = "Ebenezer Digital Services";
const STUDIO = "https://ebenezerdigital.com";
const JOURNAL = "https://journal.ebenezerdigital.info"; // never linked
const PRIORITY_LOCALES = ["ta", "hi"];
const ALL_LOCALES = "hi,ta,te,ml,kn,bn,mr,gu,pa,ur,es,fr,ar,de,pt,ru,ja,ko,zh,tr,id".split(",");
const STATE_DIR = path.join(process.cwd(), "data", "com-blog-writer");
const HISTORY_FILE = path.join(STATE_DIR, "topic-history.json");
/** Hand-curated / verified topics written first (status pending → published|draft). */
const QUEUE_FILE = path.join(STATE_DIR, "topic-queue.json");
const NEWS_CACHE = path.join(process.cwd(), "data", "live-news-cache.json");
const MIN_WORDS = ARTICLE_WORDS.min;
const MAX_WORDS = ARTICLE_WORDS.max;
const REWRITES_FILE = path.join(process.cwd(), "data", "com-blog-writer", "rewrites.json");
const PUBLISH_COVERAGE = 0.9;

const CATEGORIES: { name: string; brief: string; seeds: string[] }[] = [
  {
    name: "Web Development",
    brief: "building and choosing websites and web apps for small businesses, ministries and local shops — HTML, CSS, JavaScript, Next.js, WordPress, hosting, briefs and handoff",
    seeds: ["briefing a web developer", "HTML vs a website builder", "what a business website must include", "static site vs web app", "handing over a finished website", "ministry or church website basics", "local shop website that gets enquiries", "maintenance after launch"],
  },
  {
    name: "Software & Languages",
    brief: "practical software choices for business systems: when Java, C, Python or JavaScript fit, and how non-engineers should talk about them with a developer",
    seeds: ["when Java is used in business software", "what C is still used for", "HTML structure every site needs", "choosing a stack without buzzwords", "POS and billing software basics", "SaaS billing vs a simple website", "API means for a shop owner", "secure login for small apps"],
  },
  {
    name: "Business Systems",
    brief: "POS, GST billing, SaaS tools, WhatsApp automation and ops systems Ebenezer actually builds for shops and offices",
    seeds: ["paper bills to GST-ready POS", "multi-user billing for a small shop", "when to buy SaaS vs custom", "WhatsApp enquiry automation", "inventory basics for retail", "quotation to invoice workflow", "roles and permissions for staff", "backing up business data"],
  },
  {
    name: "Travel & Ministry Sites",
    brief: "websites and booking/enquiry flows for travel desks and churches or ministries — clear pages, forms, and trustworthy content",
    seeds: ["travel enquiry website vs only WhatsApp", "destination pages that convert", "church website essentials", "ministry donation and contact pages", "multilingual pages for Tamil and Hindi", "photo and event pages that stay fast", "protecting visitor data on forms", "updating a ministry site safely"],
  },
  {
    name: "SEO & Launch",
    brief: "technical SEO, sitemaps, Search Console, performance and honest launch checklists for sites Ebenezer delivers",
    seeds: ["what Search Console shows after launch", "sitemap and robots for a small site", "Core Web Vitals in plain words", "canonical URLs for language pages", "why thin pages hurt ranking", "local SEO for a service business", "HTTPS and www redirects", "measuring enquiries not vanity traffic"],
  },
];

/** Real Ebenezer pages (checked in sitemaps) the writer may link to. Never news. */
const EBEN_LINKS: { url: string; label: string; kw: string[] }[] = [
  { url: "https://ebenezerdigital.com/services/web-development", label: "web development services", kw: ["website", "web", "html", "javascript", "next", "developer", "build", "site"] },
  { url: "https://ebenezerdigital.com/services/website-design", label: "website design services", kw: ["design", "layout", "brand", "ui", "mobile"] },
  { url: "https://ebenezerdigital.com/services/ecommerce-development", label: "ecommerce development", kw: ["shop", "store", "product", "checkout", "cart", "ecommerce"] },
  { url: "https://ebenezerdigital.com/services/saas-development", label: "SaaS development", kw: ["saas", "billing", "multi-tenant", "subscription", "software"] },
  { url: "https://ebenezerdigital.com/services/laravel-development", label: "Laravel development", kw: ["laravel", "php", "backend", "api", "admin"] },
  { url: "https://ebenezerdigital.com/services/nextjs-development", label: "Next.js development", kw: ["next", "react", "javascript", "seo", "app"] },
  { url: "https://ebenezerdigital.com/services/ai-solutions", label: "AI solutions for businesses", kw: ["ai", "chatbot", "assistant", "automation"] },
  { url: "https://ebenezerdigital.com/services/seo-services", label: "SEO services", kw: ["seo", "sitemap", "search", "google", "ranking", "crawl"] },
  { url: "https://ebenezerdigital.com/services/business-automation", label: "business automation", kw: ["automation", "whatsapp", "workflow", "enquiry", "ops"] },
  { url: "https://ebenezerdigital.com/services/travel-booking", label: "travel booking support", kw: ["travel", "booking", "destination", "tour", "agency"] },
  { url: "https://ebenezerdigital.com/services/data-entry", label: "data entry and admin support", kw: ["data", "admin", "spreadsheet", "digitization"] },
  { url: "https://ebenezerdigital.com/services/website-maintenance", label: "website maintenance", kw: ["maintenance", "update", "security", "backup", "uptime"] },
  { url: "https://ebenezerdigital.com/work", label: "our work and client projects", kw: ["work", "portfolio", "project", "client", "case"] },
  { url: "https://ebenezerdigital.com/work/canaan-travel-hub-canaan-travel-hub", label: "Canaan Travel Hub project", kw: ["travel", "destination", "booking", "canaan"] },
  { url: "https://ebenezerdigital.com/work/sri-krishna-mobiles-sri-krishna-mobiles-shop-pos", label: "Sri Krishna Mobiles POS project", kw: ["pos", "shop", "billing", "retail", "gst"] },
  { url: "https://ebenezerdigital.com/work/yegova-traders-yegova-traders-gst-billing-system", label: "Yegova Traders GST billing project", kw: ["gst", "billing", "invoice", "saas", "traders"] },
  { url: "https://ebenezerdigital.com/work/jesus-is-the-way-jebathottam-jebathottam-ministry-platform", label: "Jebathottam ministry platform", kw: ["ministry", "church", "jebathottam", "platform"] },
  { url: "https://ebenezerdigital.com/work/manavarkal-manavarkal-education-counselling-website", label: "Manavarkal education website", kw: ["education", "counselling", "manavarkal", "website"] },
  { url: "https://ebenezerdigital.com/contact", label: "contact Ebenezer Digital", kw: ["contact", "enquiry", "hire", "quote", "help"] },
  { url: "https://ebenezerdigital.com/insights", label: "Ebenezer Digital insights", kw: ["guide", "article", "insight", "learn"] },
  { url: "https://saas.ebenezerdigital.com", label: "Yegova SaaS billing", kw: ["saas", "billing", "gst", "invoice", "subscription"] },
];

const STOP = new Set(
  "a an the and or of to in on for with by at from is are be can do does how what why which when should your you my i it its this that these those vs versus into about as up out more most simple simply easy guide tips ways best way step steps india indian 2025 2026 small business businesses home people everyday need know really".split(
    " "
  )
);

/* ------------------------------------------------------------------ utils */
type Args = { mode: "write" | "translate"; dryRun: boolean; budgetMin: number; locales: string[] | null; slug: string | null; noTranslate: boolean; force: boolean; rewriteSlug: string | null };
function parseArgs(argv: string[]): Args {
  const a: Args = { mode: "write", dryRun: false, budgetMin: 15, locales: null, slug: null, noTranslate: false, force: false, rewriteSlug: null };
  for (const x of argv) {
    if (x === "--dry-run") a.dryRun = true;
    else if (x === "--no-translate") a.noTranslate = true;
    else if (x === "--force") a.force = true; // re-translate even if a locale is already done (use with --slug)
    else if (x.startsWith("--mode=")) a.mode = x.slice(7) === "translate" ? "translate" : "write";
    else if (x.startsWith("--budget-min=")) a.budgetMin = Math.max(1, Number(x.slice(13)) || 15);
    else if (x.startsWith("--locales=")) a.locales = x.slice(10).split(",").map((s) => s.trim()).filter((s) => s && s !== "en");
    else if (x.startsWith("--slug=")) a.slug = x.slice(7);
    else if (x.startsWith("--rewrite-slug=")) a.rewriteSlug = x.slice(15); // re-draft a published writer post in place (same slug)
  }
  return a;
}

const log = (...m: unknown[]) => console.log(`[com-blog-writer ${new Date().toISOString().slice(0, 19)}Z]`, ...m);

function tokens(text: string): string[] {
  return text.toLowerCase().replace(/https?:\/\/\S+/g, " ").match(/[a-z0-9]+/g) || [];
}
function keySet(text: string): Set<string> {
  return new Set(tokens(text).filter((t) => !STOP.has(t) && t.length > 2).map((t) => t.replace(/(ies|es|s)$/, "")));
}
function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let i = 0;
  a.forEach((x) => {
    if (b.has(x)) i++;
  });
  return i / (a.size + b.size - i);
}
function overlapCoef(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let i = 0;
  a.forEach((x) => {
    if (b.has(x)) i++;
  });
  return i / Math.min(a.size, b.size);
}
function shingles(text: string, n = 5): Set<string> {
  const t = tokens(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= t.length; i++) out.add(t.slice(i, i + n).join(" "));
  return out;
}
function slugify(title: string): string {
  let s = title.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (s.length > 72) s = s.slice(0, 72).replace(/-[^-]*$/, "");
  return s;
}
function plainText(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*>`_]/g, " ")
    .replace(/^\s*(\d+\.|-)\s+/gm, "");
}
function wordCount(md: string): number {
  return (plainText(md).match(/[A-Za-z0-9₹'’-]+/g) || []).length;
}
function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}
function writeJson(file: string, data: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}
function availableMb(): number {
  try {
    const m = /MemAvailable:\s+(\d+)/.exec(fs.readFileSync("/proc/meminfo", "utf8"));
    return m ? Math.round(Number(m[1]) / 1024) : Math.round(os.freemem() / 1048576);
  } catch {
    return Math.round(os.freemem() / 1048576);
  }
}

/** GET against the local Next server with an explicit Host header (fetch() drops Host). */
function localGet(host: string, pathname: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port: 3000, path: pathname, method: "GET", headers: { Host: host, "User-Agent": "com-blog-writer" }, timeout: 60_000 },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode || 0, body }));
      }
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}

type QueueItem = {
  id: string;
  status: string;
  category: string;
  title: string;
  keywords: string[];
  angle: string;
  sourced?: boolean;
  facts?: string[];
  sources?: { label: string; url: string }[];
  doneAt?: string;
  slug?: string;
  attempts?: number;
  mustCover?: string[];
  requiredH2?: string[];
};

type Topic = {
  category: { name: string; brief: string; seeds: string[] };
  title: string;
  keywords: string[];
  angle: string;
  provider: string;
  queueId?: string;
  facts?: string[];
  sources?: { label: string; url: string }[];
  mustCover?: string[];
  requiredH2?: string[];
  rewrite?: { slug: string; publishedAt: string };
};

const TREND_RE = /\b(ai|artificial intelligence|chatbot|openai|gemini|deepfake|hack|hacked|hacking|scam|fraud|phishing|cyber|data breach|password|upi|payment|instagram|whatsapp|facebook|google|android|iphone|smartphone|5g|internet|electricity|power cut|solar|electric vehicle|ev|battery|semiconductor|chip)\b/i;

/** Recent tech/AI news headlines → inspiration only (never copied, never linked). */
function trendingThemes(maxAgeH = 96): { title: string; body: string }[] {
  try {
    const raw = JSON.parse(fs.readFileSync(NEWS_CACHE, "utf8"));
    const items: { title?: string; dek?: string; body?: string[]; publishedAt?: string }[] = Array.isArray(raw) ? raw : raw.items || [];
    const cutoff = Date.now() - maxAgeH * 3600_000;
    return items
      .filter((n) => n.title && TREND_RE.test(`${n.title} ${n.dek || ""}`) && (!n.publishedAt || Date.parse(n.publishedAt) >= cutoff))
      .slice(0, 12)
      .map((n) => ({ title: String(n.title), body: [n.dek || "", ...(n.body || [])].join(" ") }));
  } catch {
    return [];
  }
}

type HistoryItem = { at: string; title: string; slug: string; category: string; keywords: string[]; status: string; reason?: string };

/* ------------------------------------------------------------------ LLM providers (free) */
type Chat = { role: "system" | "user" | "assistant"; content: string };
type Provider = { name: string; envVar: string; call: (msgs: Chat[], json: boolean) => Promise<string> };

let lastCallAt = 0;
/* ---------------------------------------------------------- free-tier token budget (Groq) */
// Groq free tier: per-model tokens-per-day (rolling 24h). We log every call's usage and give each
// article at most 1/ARTICLES_PER_DAY of each model's daily allowance, so ~8 articles/day always fit.
// Translations do not use Groq (GROQ_TRANSLATE_DISABLED=1; IndicTrans2/NLLB/mozhi on the VPS).
const USAGE_FILE = path.join(STATE_DIR, "token-usage.json");
const ARTICLES_PER_DAY = Number(process.env.COM_BLOG_WRITER_ARTICLES_PER_DAY || 3);
const DEFAULT_TPD: Record<string, number> = { "openai/gpt-oss-120b": 200_000, "openai/gpt-oss-20b": 200_000 };
type Usage = { entries: { at: number; model: string; tokens: number; run: string }[]; limits: Record<string, number>; blockedUntil: Record<string, number> };
const RUN_ID = new Date().toISOString();
const REVIEW_RESERVE: Record<string, number> = { "openai/gpt-oss-120b": 7000 };
let REVIEWING = false;
function readUsage(): Usage {
  const u = readJson<Usage>(USAGE_FILE, { entries: [], limits: {}, blockedUntil: {} });
  u.entries = (u.entries || []).filter((e) => Date.now() - e.at < 26 * 3600_000);
  u.limits ||= {};
  u.blockedUntil ||= {};
  return u;
}
function used24h(u: Usage, model: string, run?: string) {
  return u.entries.filter((e) => e.model === model && Date.now() - e.at < 24 * 3600_000 && (!run || e.run === run)).reduce((a, e) => a + e.tokens, 0);
}
function tpdLimit(u: Usage, model: string) {
  return u.limits[model] || DEFAULT_TPD[model] || 200_000;
}
/** Returns a reason to skip this model (without sending a request), or null if the call fits the budget. */
function budgetBlock(model: string, estTokens: number): string | null {
  const u = readUsage();
  if ((u.blockedUntil[model] || 0) > Date.now()) return `daily limit hit; retry after ${new Date(u.blockedUntil[model]).toISOString()}`;
  const limit = tpdLimit(u, model);
  const day = used24h(u, model);
  if (day + estTokens > limit * 0.97) return `would exceed daily budget (${day}/${limit} used in 24h)`;
  if (process.argv.includes("--mode=translate")) return null;
  const share = Math.floor(limit / ARTICLES_PER_DAY);
  const mine = used24h(u, model, RUN_ID);
  const reserve = REVIEWING ? 0 : REVIEW_RESERVE[model] || 0; // keep room for the mandatory fact review
  if (mine + estTokens > share - reserve) return `per-article share used (${mine}/${share}${reserve ? `, ${reserve} reserved for review` : ""})`;
  return null;
}
function recordUsage(model: string, tokens: number) {
  const u = readUsage();
  u.entries.push({ at: Date.now(), model, tokens, run: RUN_ID });
  writeJson(USAGE_FILE, u);
}
function recordDailyLimit(model: string, why: string) {
  const u = readUsage();
  const m = why.match(/Limit (\d+), Used (\d+)/);
  if (m) u.limits[model] = Number(m[1]);
  u.blockedUntil[model] = Date.now() + 2 * 3600_000; // rolling window: look again in 2h
  writeJson(USAGE_FILE, u);
}
/** Earliest time this model should have `need` tokens free again in the rolling 24h window. */
function nextAvailable(model: string, need: number): number {
  const u = readUsage();
  const limit = tpdLimit(u, model) * 0.97;
  const live = u.entries.filter((e) => e.model === model && Date.now() - e.at < 24 * 3600_000).sort((a, b) => a.at - b.at);
  let used = live.reduce((a, e) => a + e.tokens, 0);
  let t = Date.now();
  for (const e of live) {
    if (used + need <= limit) break;
    used -= e.tokens;
    t = e.at + 24 * 3600_000;
  }
  return Math.max(t, u.blockedUntil[model] || 0);
}

function budgetSummary(): string {
  const u = readUsage();
  const models = Array.from(new Set([...Object.keys(DEFAULT_TPD), ...u.entries.map((e) => e.model)]));
  return models.map((m) => `${m} ${Math.round(used24h(u, m) / 1000)}k/${Math.round(tpdLimit(u, m) / 1000)}k${(u.blockedUntil[m] || 0) > Date.now() ? " (blocked)" : ""}`).join(", ");
}

/** gpt-oss reasoning effort: "medium" for first drafts/reviews, "low" for repair rounds (smaller requests on free tiers). */
let REASONING: "low" | "medium" = "medium";
const MIN_CALL_GAP_MS = Number(process.env.COM_BLOG_WRITER_CALL_GAP_MS || 20_000);

async function openAiCompatible(
  url: string,
  key: string,
  model: string,
  msgs: Chat[],
  json: boolean,
  extra: Record<string, unknown> = {}
): Promise<string> {
  // Free tiers (Groq: ~8k tokens/minute) reject requests whose prompt + completion allowance is too big.
  const estPrompt = Math.ceil(msgs.reduce((a, m) => a + m.content.length, 0) / 3.5);
  const cap = Number(process.env.COM_BLOG_WRITER_MAX_TOKENS || 6000);
  const tpm = Number(process.env.COM_BLOG_WRITER_TPM || (url.includes("groq.com") ? 9000 : 1e9));
  const body: Record<string, unknown> = { model, messages: msgs, temperature: 0.6, max_completion_tokens: Math.max(3500, Math.min(cap, tpm - estPrompt)), ...extra };
  const isGroq = url.includes("groq.com");
  if (isGroq) {
    const block = budgetBlock(model, estPrompt + 3000);
    if (block) throw new Error(`skipped (budget): ${block}`);
  }
  // Shared cooldown (lib/ai-cooldown.ts): a model that hit its daily quota / 5xx recently is skipped instantly.
  const ck = coolKey(url, model, key);
  if (cooling(ck)) throw new Error("skipped (cooling down after quota/overload)");
  if (json) body.response_format = { type: "json_object" };
  for (let attempt = 0; attempt < 5; attempt++) {
    // free tiers have small per-minute token budgets: space calls out
    const gap = Date.now() - lastCallAt;
    if (gap < MIN_CALL_GAP_MS) await new Promise((r) => setTimeout(r, MIN_CALL_GAP_MS - gap));
    lastCallAt = Date.now();
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 240_000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify(body),
        signal: ctl.signal,
      });
      if (res.status === 429 || res.status >= 500) {
        const wait = Math.min(90, Math.max(5, Number(res.headers.get("retry-after")) || 20 * (attempt + 1)));
        const errBody = res.status === 429 ? (await res.text().catch(() => "")).replace(/org_[A-Za-z0-9]+/g, "org_…") : "";
        const why = errBody.match(/Limit \d+, Used \d+, Requested \d+|tokens per (minute|day)[^.]*/i)?.[0] || (/RESOURCE_EXHAUSTED|exceeded your current quota/i.test(errBody) ? "free-tier quota exhausted (per day)" : "");
        if (/per day/i.test(why) || cooldownFor(res.status, errBody) >= 3600_000) {
          if (isGroq) recordDailyLimit(model, why);
          cool(ck, 3 * 3600_000);
          throw new Error(`daily token limit reached (${why})`); // no point waiting: try the next provider
        }
        // 429 = rate limit: never retry in-run (it just burns attempts). Cool for Retry-After (min 15 min) and move on;
        // if every provider is cooling, the run ends and the next cron run picks the topic up again.
        if (res.status === 429) {
          cool(ck, Math.max(15 * 60_000, (Number(res.headers.get("retry-after")) || 0) * 1000));
          throw new Error(`HTTP 429${why ? ` (${why})` : ""} — cooling ${Math.round(Math.max(900, Number(res.headers.get("retry-after")) || 0) / 60)} min, next provider`);
        }
        // 5xx: one short retry, then cool it and use the next provider.
        if (attempt >= 1) {
          cool(ck, res.status >= 500 ? 10 * 60_000 : 2 * 60_000);
          throw new Error(`HTTP ${res.status}${why ? ` (${why})` : ""} twice — cooling, next provider`);
        }
        log(`  ${model}: HTTP ${res.status}${why ? ` (${why})` : ""}, retry in ${Math.min(wait, 15)}s`);
        await new Promise((r) => setTimeout(r, Math.min(wait, 15) * 1000));
        continue;
      }
      if (res.status === 400 && body.response_format) {
        delete body.response_format; // some models reject json mode → plain text + manual parse
        continue;
      }
      if (res.status === 413 && Number(body.max_completion_tokens) > 2500) {
        // free-tier per-minute budget counts the completion allowance too: shrink it and retry once more
        body.max_completion_tokens = Number(body.max_completion_tokens) - 1500;
        log(`  ${model}: HTTP 413 (request too large), retrying with max_completion_tokens=${body.max_completion_tokens}`);
        continue;
      }
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        const ms = cooldownFor(res.status, t);
        if (ms) cool(ck, ms);
        throw new Error(`HTTP ${res.status}: ${t.slice(0, 160)}`);
      }
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[]; usage?: { total_tokens?: number } };
      if (isGroq) recordUsage(model, data.usage?.total_tokens || estPrompt + 2000);
      const text = data.choices?.[0]?.message?.content || "";
      if (!text.trim()) throw new Error("empty completion");
      return text;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`${model}: gave up after retries`);
}

function providers(): Provider[] {
  const out: Provider[] = [];
  const groq = process.env.GROQ_API_KEY?.trim();
  // Full ranked strong chain shared by every writer (Groq, Gemini, NVIDIA, Cloudflare, OpenRouter :free, Cohere, ...;
  // see DEFAULT_STRONG_CHAIN in lib/ai-writer-fallbacks.ts). COM_BLOG_WRITER_GROQ_MODELS etc. still override per provider.
  for (const f of cloudFallbackSpecs("COM_BLOG_WRITER")) {
    const isGroq = f.url.includes("groq.com");
    const extra = isGroq && f.model.startsWith("openai/gpt-oss") ? undefined : isGroq && f.model.startsWith("qwen/") ? { reasoning_format: "hidden" } : f.extra;
    out.push({ name: f.name, envVar: f.envVar, call: (msgs, json) => openAiCompatible(f.url, f.key, f.model, msgs, json, extra ?? { reasoning_effort: REASONING }) });
  }
  // Small Groq models last: they rarely reach the length/structure gate, so every cloud model is tried first.
  if (groq)
    for (const m of (process.env.COM_BLOG_WRITER_GROQ_LAST_MODELS || "openai/gpt-oss-20b").split(",").map((x) => x.trim()).filter(Boolean))
      if (!out.some((p) => p.name === `groq:${m}`)) out.push({
        name: `groq:${m}`,
        envVar: "GROQ_API_KEY",
        call: (msgs, json) => openAiCompatible("https://api.groq.com/openai/v1/chat/completions", groq, m, msgs, json, m.startsWith("openai/gpt-oss") ? { reasoning_effort: REASONING } : {}),
      });
  return out;
}

const OLLAMA_STAMP = path.join(STATE_DIR, "ollama-last-write.txt");
function ollamaProvider(): Provider | null {
  const last = Number(readJson<number>(OLLAMA_STAMP, 0));
  if (Date.now() - last < 12 * 3600_000) return null; // slower rate on the VPS
  const base = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL || "qwen2.5:1.5b";
  // A tiny local model cannot write a 1,200-word article that passes the gate (tested: qwen2.5:1.5b times out / fails),
  // so only use Ollama for writing when the model is ~7B+ or the operator opts in explicitly.
  const size = Number((model.match(/(\d+(?:\.\d+)?)b\b/i) || [])[1] || 0);
  if (size < 7 && process.env.COM_BLOG_WRITER_OLLAMA !== "1") return null;
  return {
    name: `ollama:${model}`,
    envVar: "OLLAMA_BASE_URL",
    call: async (msgs, json) => {
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: msgs, stream: false, format: json ? "json" : undefined, options: { num_ctx: 8192, temperature: 0.5 } }),
      });
      if (!res.ok) throw new Error(`ollama HTTP ${res.status}`);
      const d = (await res.json()) as { message?: { content?: string } };
      // stamp only real (non-dry-run) successful calls, so failures/tests don't block the fallback for 12h
      if (d.message?.content && !process.argv.includes("--dry-run")) writeJson(OLLAMA_STAMP, Date.now());
      return d.message?.content || "";
    },
  };
}

async function llm(msgs: Chat[], json = true, only?: string[], exclude: string[] = []): Promise<{ text: string; provider: string }> {
  const all = providers().filter((p) => !only || only.some((o) => p.name.startsWith(o)));
  // Skip providers that already failed the quality gate twice for this article (unless nothing else is left).
  const list = all.filter((p) => !exclude.includes(p.name)).length ? all.filter((p) => !exclude.includes(p.name)) : all;
  if (only && !list.length) throw new Error(`no provider matching ${only.join(",")}`);
  const errors: string[] = [];
  for (const p of list) {
    try {
      return { text: await p.call(msgs, json), provider: p.name };
    } catch (e) {
      errors.push(`${p.name}: ${(e as Error).message.slice(0, 120)}`);
      log(`  provider failed ${p.name}: ${(e as Error).message.slice(0, 120)}`);
    }
  }
  const o = only ? null : ollamaProvider();
  if (o) {
    log("  falling back to local Ollama (slow, rate-limited to one write per 12h)");
    return { text: await o.call(msgs, json), provider: o.name };
  }
  throw new Error(
    `no writing provider worked (${errors.join(" | ") || "no key set"}). Set GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY or COHERE_API_KEY.`
  );
}

function parseJson<T>(text: string): T {
  const t = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("no JSON object in model output");
  return JSON.parse(t.slice(a, b + 1)) as T;
}

/* ------------------------------------------------------------------ corpus (for uniqueness + links) */
type CorpusPost = { slug: string; title: string; excerpt: string; content: string; url?: string; linkable: boolean; category?: string };

async function loadCorpus(_prisma: PrismaClient): Promise<CorpusPost[]> {
  // Uniqueness corpus = existing studio-insights articles on disk (published + drafts).
  const articles = loadArticles("studio-insights");
  const out: CorpusPost[] = articles.map((a) => ({
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    content: a.body,
    category: a.category,
    linkable: a.status === "published" && a.indexable !== false,
    url: `${STUDIO}/insights/${a.slug}`,
  }));
  return out;
}

/* ------------------------------------------------------------------ topic selection */
const TEMPLATE_TAIL = /\b(this week|in india|vs doing nothing|common mistakes|checklist|explained|for small business(es)?)\s*\??$/i;
const QUESTION_RE = /^(how|what|why|which|should|can|is|are|when|do|does|where|who|will)\b.*\?$/i;

function topicProblem(title: string, keywords: string[], corpus: CorpusPost[], history: HistoryItem[]): string | null {
  if (!QUESTION_RE.test(title.trim())) return "title is not a reader question";
  if (title.length > 95) return "title too long";
  if (TEMPLATE_TAIL.test(title.replace(/\?$/, "")) && !/^(how|what|why|which|should|can|is|are|when|do|does)\b/i.test(title)) return "template-style title";
  const slug = slugify(title);
  const tset = keySet(title);
  const kset = new Set(keywords.map((k) => k.toLowerCase().replace(/(ies|es|s)$/, "")));
  for (const p of corpus) {
    if (p.slug === slug) return `slug exists (${p.slug})`;
    const sim = jaccard(tset, keySet(p.title + " " + p.slug.replace(/-/g, " ")));
    if (sim >= 0.5) return `too close to existing "${p.title}" (${sim.toFixed(2)})`;
  }
  for (const h of history) {
    if (h.slug === slug) return `already in topic history (${h.slug})`;
    if (jaccard(tset, keySet(h.title)) >= 0.45) return `too close to history "${h.title}"`;
    const hk = new Set(h.keywords.map((k) => k.toLowerCase().replace(/(ies|es|s)$/, "")));
    if (kset.size >= 2 && hk.size >= 2 && overlapCoef(kset, hk) >= 0.67) return `keyword set overlaps "${h.title}"`;
  }
  return null;
}

function nextQueued(corpus: CorpusPost[], history: HistoryItem[]): Topic | null {
  const queue = readJson<QueueItem[]>(QUEUE_FILE, []);
  for (const q of queue) {
    if (q.status !== "pending") continue;
    // A retry of a queued topic may collide with its own earlier draft; ignore that one.
    const own = q.slug ? corpus.filter((c) => c.slug !== q.slug) : corpus;
    const ownHist = q.slug ? history.filter((h) => h.slug !== q.slug) : history;
    const why = topicProblem(q.title, q.keywords || [], own, ownHist);
    if (why) {
      log(`  queued topic "${q.title}" skipped: ${why}`);
      continue;
    }
    const cat = CATEGORIES.find((c) => c.name === q.category) || CATEGORIES[3];
    return { category: cat, title: q.title, keywords: q.keywords || [], angle: q.angle || "", provider: "queue", queueId: q.id, facts: q.facts, sources: q.sources, mustCover: q.mustCover, requiredH2: q.requiredH2 };
  }
  return null;
}

function markQueued(id: string, status: string, slug: string) {
  const queue = readJson<QueueItem[]>(QUEUE_FILE, []);
  const q = queue.find((x) => x.id === id);
  if (!q) return;
  // A queued topic that only produced a draft stays pending (retried on a later run, max 5 tries).
  q.attempts = (q.attempts || 0) + 1;
  q.status = status === "published" || q.attempts >= 5 ? status : "pending";
  q.slug = slug;
  q.doneAt = new Date().toISOString();
  writeJson(QUEUE_FILE, queue);
}

async function pickTopic(corpus: CorpusPost[], history: HistoryItem[]): Promise<Topic | null> {
  const trends = trendingThemes();
  // least-recently-used category first
  const lastUse = (c: string) => history.filter((h) => h.category === c && h.status === "published").map((h) => h.at).sort().pop() || "";
  const cats = [...CATEGORIES].sort((a, b) => lastUse(a.name).localeCompare(lastUse(b.name)));
  for (const cat of cats.slice(0, 3)) {
    const recent = [
      ...history.filter((h) => h.category === cat.name).slice(-40).map((h) => h.title),
      ...corpus.filter((p) => p.linkable).map((p) => p.title),
    ];
    const prompt = `Today is ${new Date().toISOString().slice(0, 10)}. Propose 8 article ideas for the "${cat.name}" section of Ebenezer Digital's .com service insights, read by business owners who may hire web, software, POS, SaaS, travel or ministry site work.
Section scope: ${cat.brief}.
Seed ideas (use, combine or go beyond them): ${cat.seeds.join("; ")}.
Rules:
- Each title is ONE clear question a real person would type into Google (starts with How/What/Why/Which/Should/Can/Is/Do…, ends with "?"), 45-85 characters, specific and practical.
- Evergreen-but-current: no year numbers, no "latest version", no news events, no prices.
- Every idea must be clearly different from each other and from these existing titles:
${recent.map((t) => `  - ${t}`).join("\n") || "  (none)"}
- Never use template patterns like "<X> This Week", "<X> In India", "<X> Vs Doing Nothing", "<X> Checklist", "<X> Explained".
${trends.length ? `- Trending themes in recent technology news (inspiration ONLY: if one fits this section, turn the underlying theme into an evergreen how-to/explainer question; never name the news event, people or companies involved, never write a news headline):\n${trends.map((t) => `  * ${t.title}`).join("\n")}` : ""}
Return JSON: {"ideas":[{"title":"...","keywords":["3-5 specific key terms"],"angle":"one sentence: what the reader will be able to do after reading"}]}`;
    const { text, provider } = await llm([
      { role: "system", content: "You are the commissioning editor of Ebenezer Digital service insights for Indian business buyers. Reply with JSON only." },
      { role: "user", content: prompt },
    ]);
    let ideas: { title: string; keywords: string[]; angle: string }[] = [];
    try {
      ideas = parseJson<{ ideas: typeof ideas }>(text).ideas || [];
    } catch (e) {
      log(`  topic JSON parse failed (${provider}):`, (e as Error).message);
      continue;
    }
    for (const idea of ideas) {
      if (!idea?.title) continue;
      const title = idea.title.trim();
      const newsLike = trends.find((t) => jaccard(keySet(t.title), keySet(title)) >= 0.5);
      const why = newsLike ? `too close to news headline "${newsLike.title}"` : topicProblem(title, idea.keywords || [], corpus, history);
      if (why) {
        log(`  reject topic "${title}": ${why}`);
        continue;
      }
      return { category: cat, title, keywords: (idea.keywords || []).slice(0, 6), angle: idea.angle || "", provider } as Topic;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ article generation */
type Draft = {
  title: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  tags: string[];
  body: string;
};

function linkChoices(topicText: string, corpus: CorpusPost[]) {
  const ks = keySet(topicText);
  const journal = corpus
    .filter((p) => p.linkable && p.url)
    .map((p) => ({ p, s: jaccard(ks, keySet(`${p.title} ${p.excerpt} ${p.category || ""}`)) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 6)
    .map((x) => ({ url: x.p.url!, label: x.p.title, score: x.s }));
  const eben = EBEN_LINKS.map((l) => ({ l, s: l.kw.filter((k) => ks.has(k.replace(/(ies|es|s)$/, "")) || topicText.toLowerCase().includes(k)).length }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 5)
    .map((x) => ({ url: x.l.url, label: x.l.label, score: x.s }));
  // Prefer related insights; always allow service/work links. Never require journal.
  const requireService = eben.some((e) => e.score > 0) || true;
  return { journal: [] as { url: string; label: string; score: number }[], eben, requireService, insights: journal };
}

const STYLE_RULES = `Writing rules (all mandatory):
- Audience: business owners, ministry admins and shopkeepers in India who hire digital services. Focus on software, websites, HTML/Java/C only when practical for buyers.
${STRUCTURE_RULES}
- Write entirely in English (Latin script only; no Hindi/Tamil script). Examples are illustrations — never call them "real-life" or "true stories".
- No H1, no tables, no images, no HTML, no code blocks, no emojis.
- Facts: NEVER invent statistics, percentages, survey or study results, quotes, named experts, prices, tariffs, subsidy amounts, dates or version numbers. If you are not certain a number or name is exactly right, leave it out and describe the idea in words. Avoid rupee amounts; use one only inside an explicit hypothetical calculation that starts with "Suppose" or "For example, if". Do not mention years. No superlatives like "most popular", "best", "guaranteed", "100%".
- Do not describe exact menus, buttons, settings names or features of a specific app or website unless you are certain they exist; describe the general step instead ("open the app's settings and look for the security or privacy section"). Do not claim a product or kit has features you were not told about.
- Official facts you may use if relevant: India's cybercrime helpline 1930 and the portal cybercrime.gov.in; RBI and NPCI as organisations; "your electricity distribution company (DISCOM)". Nothing else official unless you are certain.
- No fluff or filler ("in today's digital world", "game-changer", "unlock", "delve", "in conclusion"), no slogans, no keyword stuffing (do not repeat the title phrase more than twice), no news events, no promises.
- Links: use inline Markdown links [anchor text](URL) ONLY with URLs from the allowed list. Include 1-3 links to Ebenezer /services or /work pages. Never link to journal.ebenezerdigital.info, news, or Amazon products. Use natural anchor text, never "click here".`;

/** If the model left out internal links, add one short "Related" line before the FAQ (allowed, relevant links only). */
function ensureInternalLink(body: string, links: ReturnType<typeof linkChoices>): string {
  const internal = Array.from(body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)).filter((m) => /ebenezerdigital\.com\/(services|work|insights|contact)/.test(m[1]));
  if (internal.length) return body;
  let pick = [...links.eben.filter((e) => e.score > 0).slice(0, 2)];
  if (!pick.length) pick = links.eben.slice(0, 1);
  if (!pick.length) return body;
  const line = `**Related on Ebenezer Digital:** ${pick.map((l) => `[${l.label}](${l.url})`).join(" · ")}`;
  const at = body.search(/^##\s+(frequently asked|faq)/im);
  return at > 0 ? `${body.slice(0, at)}${line}\n\n${body.slice(at)}` : `${body}\n\n${line}`;
}

/** Short brief for repair rounds (keeps free-tier requests small): the essentials of draftPrompt. */
function repairBrief(topic: Topic, links: ReturnType<typeof linkChoices>, problems: string[] = []) {
  const needFacts = problems.some((p) => /fact-check|source|attribut/i.test(p));
  const needCover = problems.some((p) => /required section|sources/i.test(p));
  const allowed = [...links.eben.map((l) => `- [${l.label}](${l.url})`), ...((links as { insights?: { label: string; url: string }[] }).insights || []).map((l) => `- [${l.label}](${l.url})`)].join("\n");
  return `You wrote a service insights article titled "${topic.title}" (category ${topic.category.name}). Rules: ${STRUCTURE_BRIEF}; "## Frequently asked questions" with at least 3 "### ...?" questions; "## Summary"${topic.facts?.length ? '; "## Sources" at the end' : ""}. Plain simple English, no invented facts, statistics, prices or app menus, no superlatives. Links: 1-3 internal links from this list (use their exact URLs):
${allowed}
${topic.facts?.length ? `${needFacts ? `Verified facts (the only event facts allowed; attribute each to its source and link it):\n${topic.facts.map((f) => `- ${f}`).join("\n")}\n` : "Keep every event fact, attribution and source link exactly as in your draft; do not add new event details.\n"}Sources to link (use at least 3, and list them under "## Sources" at the end):\n${(topic.sources || []).map((s) => `- [${s.label}](${s.url})`).join("\n")}\n${needCover ? (topic.mustCover || []).map((m) => `Required: ${m}`).join("\n") : "Keep all existing sections."}` : ""}
JSON keys: title, excerpt (35-55 words, fresh), seoTitle (<=60 chars), seoDescription (130-155 chars), tags, body.`;
}

function draftPrompt(topic: Topic, links: ReturnType<typeof linkChoices>) {
  return `${draftPromptBase(topic, links)}\n\n${writerFacts(JSON.stringify(topic))}`;
}
function draftPromptBase(topic: Topic, links: ReturnType<typeof linkChoices>) {
  const sourced = topic.facts?.length
    ? `
VERIFIED FACTS (the ONLY facts you may state about these events; attribute each fact you use to its source in the sentence, e.g. "OpenAI told Reuters…" or "according to AP"; do not add any other event details, numbers, dates, names or quotes):
${topic.facts.map((f) => `- ${f}`).join("\n")}
Sources — link each one you use with an inline link, and end the article (after the Summary) with a "## Sources" section listing them as bullet links:
${(topic.sources || []).map((s) => `- [${s.label}](${s.url})`).join("\n")}
For this article you MAY mention the dates and numbers in the verified facts (only those). Never give step-by-step instructions for attacking or misusing systems; keep any technical explanation high-level and defensive. Explain what happened first, in plain words, then spend most of the article on practical protection steps in simple language.
`
    : "";
  const cover = topic.mustCover?.length ? `\nREQUIRED CONTENT (the editor asked for this; include all of it):\n${topic.mustCover.map((m) => `- ${m}`).join("\n")}\n` : "";
  return `Write a detailed, genuinely useful Ebenezer Digital service insights article for business buyers.${sourced}${cover}
Title (keep it, you may polish wording but it must stay a question): ${topic.title}
Section: ${topic.category.name}
Key terms to cover naturally: ${topic.keywords.join(", ")}
Reader outcome: ${topic.angle}

Allowed Ebenezer service and work links (use 1-3 where they genuinely help; exact URLs only):
${links.eben.map((l) => `- ${l.url} — ${l.label}`).join("\n")}
Related insights (optional, only if genuinely helpful):
${((links as { insights?: { url: string; label: string }[] }).insights || []).map((l) => `- ${l.url} — ${l.label}`).join("\n") || "- (none)"}

${STYLE_RULES}

Visitor-friendly wording: the title and seoTitle use the plain words people actually type into Google (no wordplay, no jargon); the seoDescription is one or two simple sentences saying exactly what the reader will learn.

Return JSON only:
{"title":"...?","excerpt":"35-55 word summary written fresh for a listing card (do not copy the intro)","seoTitle":"<= 60 characters, plain searchable words","seoDescription":"130-155 characters, simple language, written fresh, no quotes","tags":["3-6 lowercase tags"],"body":"Markdown body as specified"}`;
}

/* ------------------------------------------------------------------ quality gate */
type GateResult = { ok: boolean; problems: string[]; stats: Record<string, number | string> };

const PLACEHOLDER_RE = /lorem ipsum|\bTODO\b|\bTBD\b|\[insert|\[your |\{\{|\}\}|XXX|as an ai\b|as an? (large )?language model|I cannot|I can't help|\(link\)|\]\(#\)|\]\(\)/i;
const FLUFF_RE = /in today's (fast-paced |digital |modern )?world|game[- ]changer|unlock the (power|potential)|\bdelve\b|in conclusion|look no further|revolutioni[sz]e|ever-evolving|navigate the complexities/gi;
const STAT_RE = /\b\d+(\.\d+)?\s?(%|percent\b)|according to (a |the )?(study|survey|report|research|data|experts?)|(study|survey|research|report) (shows|found|finds|says|suggests)|statistics show|experts say|\bsaid\b\s*[,.]?\s*["“]/i;
const YEAR_RE = /\b(19[5-9]\d|20[0-4]\d)\b/;
const MONEY_RE = /(₹|\bRs\.?\s?|\bINR\s?)\s?\d|\b\d[\d,]*\s?(rupees|crore|lakh)\b/i;
const EXAMPLE_RE = /^(suppose|for example, if|for instance, if|imagine|if )/i;
const SUPERLATIVE_RE = /\b(most popular|the best\b|number one|no\.? ?1\b|guaranteed|100 ?%|always works|never fails|completely safe|fully secure)/i;
const NEWS_RE = /news\.ebenezerdigital|\/blog\/news|ebenezer news/i;

function sentencesOf(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
    .map((s) => s.trim())
    .filter((s) => /[a-z]/i.test(s));
}

function sanitizeLinks(body: string, allowed: Set<string>): { body: string; removed: string[] } {
  const removed: string[] = [];
  const out = body.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label: string, url: string) => {
    const clean = url.replace(/\/$/, "");
    if (allowed.has(clean) && !NEWS_RE.test(clean)) return `[${label}](${clean})`;
    removed.push(url);
    return label;
  });
  return { body: out, removed };
}

type GateOpts = { requireService: boolean; sourced: boolean; sourceUrls: string[]; newsTexts: string[]; requiredH2?: string[] };

function gate(d: Draft, corpus: CorpusPost[], opts: GateOpts): GateResult {
  const requireService = opts.requireService;
  const problems: string[] = [];
  const body = d.body.replace(/\r/g, "").trim();
  const words = wordCount(body);
  const blocks = body.split(/\n\n+/).map((b) => b.trim()).filter(Boolean);
  const h2 = blocks.filter((b) => /^##\s/.test(b)).map((b) => b.replace(/^##\s+/, ""));
  const faqIdx = h2.findIndex((h) => /frequently asked|faq/i.test(h));
  const faqQs = (() => {
    const start = body.search(/^##\s+.*(frequently asked|faq)/im);
    if (start < 0) return 0;
    const rest = body.slice(start).split(/\n(?=## )/)[0];
    return (rest.match(/^###\s+.+\?\s*$/gm) || []).length;
  })();
  const paras = blocks.filter((b) => !/^#/.test(b));
  const prose = plainText(paras.join("\n\n"));
  // Reading level: every line (list item) is its own sentence; the Sources list is not prose.
  const readable = plainText(body.split(/^##\s+sources?\s*$/im)[0].split(/\n\n+/).filter((b) => !/^#/.test(b.trim())).join("\n\n"));
  const sents = readable.split(/\n+/).flatMap((line) => sentencesOf(line)).filter((x) => x.trim());
  const sentWords = sents.map((s) => (s.match(/[A-Za-z0-9₹'’-]+/g) || []).length);
  const avgSent = sentWords.reduce((a, b) => a + b, 0) / Math.max(1, sentWords.length);
  const longSent = sentWords.filter((n) => n > 35).length / Math.max(1, sentWords.length);
  const wordsAll = prose.match(/[A-Za-z]+/g) || [];
  const longWords = wordsAll.filter((w) => w.length >= 11).length / Math.max(1, wordsAll.length);

  if (!QUESTION_RE.test(d.title.trim())) problems.push("title must be a reader question ending with ?");
  // shared readability/structure gate (length, quick answer, sections, short paragraphs, lists)
  const structure = checkArticleStructure(body, { requiredH2: opts.requiredH2, minWords: MIN_WORDS, maxWords: MAX_WORDS });
  problems.push(...structure.problems);
  if (/^#\s/m.test(body)) problems.push("contains an H1");
  if (faqIdx < 0 || faqQs < 3) problems.push(`FAQ missing or has < 3 questions (${faqQs})`);
  if (!h2.some((h) => /summary|key takeaways|in short/i.test(h))) problems.push("no Summary section");
  const intro = blocks.slice(0, blocks.findIndex((b) => /^##\s/.test(b)));
  if (wordCount(intro.join(" ")) < 40) problems.push("intro before first H2 is missing or too short");

  // repetition
  const normParas = paras.map((p) => tokens(p).join(" ")).filter((p) => p.split(" ").length >= 12);
  const seenP = new Set<string>();
  let dupParas = 0;
  for (const p of normParas) {
    if (seenP.has(p)) dupParas++;
    seenP.add(p);
  }
  for (let i = 0; i < normParas.length; i++)
    for (let j = i + 1; j < normParas.length; j++)
      if (jaccard(new Set(normParas[i].split(" ")), new Set(normParas[j].split(" "))) > 0.8) dupParas++;
  if (dupParas) problems.push(`${dupParas} repeated/near-identical paragraphs`);
  const sentCount = new Map<string, number>();
  for (const s of sents) {
    const k = tokens(s).join(" ");
    if (k.split(" ").length >= 8) sentCount.set(k, (sentCount.get(k) || 0) + 1);
  }
  const repSent = Array.from(sentCount.values()).filter((n) => n > 1).length;
  if (repSent > 1) problems.push(`${repSent} sentences repeated`);
  if (paras.some((p) => hasRepetitionLoop(plainText(p)))) problems.push("token repetition loop");
  if (h2.length !== new Set(h2.map((h) => h.toLowerCase())).size) problems.push("duplicate H2 headings");

  // placeholders / fluff / facts
  const ph = PLACEHOLDER_RE.exec(body) || PLACEHOLDER_RE.exec(d.excerpt);
  if (ph) problems.push(`placeholder or AI-chatter text "${ph[0]}" — use a concrete illustrative value instead of brackets/placeholders`);
  const fluff = (body.match(FLUFF_RE) || []).length;
  if (fluff > 0) problems.push(`fluff phrases (${fluff})`);
  // Sourced (verified-facts) articles may attribute facts and use the dates in their fact sheet; percentages stay banned.
  const statHit = STAT_RE.exec(prose);
  if (statHit && (!opts.sourced || /%|percent/i.test(statHit[0]))) problems.push(`unsourced statistic/quote pattern: "${statHit[0]}"`);
  if (!opts.sourced && YEAR_RE.test(prose)) problems.push(`mentions a year: ${(YEAR_RE.exec(prose) || [""])[0]}`);
  if (opts.sourced) {
    if (!h2.some((h) => /^sources?$/i.test(h.trim()))) problems.push('missing "## Sources" section');
    const srcLinks = new Set(Array.from(body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)).map((m) => m[1]).filter((u) => opts.sourceUrls.includes(u)));
    if (srcLinks.size < 3) problems.push("link at least 3 of the provided sources");
  }
  const moneyBad = sents.filter((s) => MONEY_RE.test(s) && !EXAMPLE_RE.test(s));
  if (moneyBad.length) problems.push(`remove this price/rupee amount (only explicit "Suppose…" calculations may use one): "${moneyBad[0].slice(0, 90)}"`);
  if (SUPERLATIVE_RE.test(prose)) problems.push(`remove the unprovable superlative "${(SUPERLATIVE_RE.exec(prose) || [""])[0]}"`);
  if (NEWS_RE.test(body)) problems.push("links to or mentions news");
  const nonLatin = (body.match(/[\u0900-\u0DFF\u0600-\u06FF\u4E00-\u9FFF]/g) || []).length;
  if (nonLatin > 0) problems.push("English article contains non-Latin script; write those words in English");
  if (/real[-\u2010\u2011\u2012\u2013 ]life (illustration|story|example|case)|true story/i.test(body)) problems.push('do not call illustrative examples "real-life"');

  // keyword stuffing
  const freq = new Map<string, number>();
  for (const w of wordsAll.map((x) => x.toLowerCase())) if (!STOP.has(w) && w.length > 3) freq.set(w, (freq.get(w) || 0) + 1);
  const top = Array.from(freq.entries()).sort((a, b) => b[1] - a[1])[0];
  const density = top ? top[1] / Math.max(1, wordsAll.length) : 0;
  if (density > 0.035) problems.push(`keyword stuffing: "${top![0]}" is ${(density * 100).toFixed(1)}% of words`);
  const titleCore = d.title.toLowerCase().replace(/[?.,]/g, "");
  if (prose.toLowerCase().split(titleCore).length - 1 > 2) problems.push("title phrase repeated > 2 times");

  // reading level
  if (avgSent > 22) problems.push(`sentences too long on average (${avgSent.toFixed(1)} words)`);
  if (longSent > 0.08) problems.push(`${(longSent * 100).toFixed(0)}% of sentences over 35 words`);
  if (longWords > 0.12) problems.push(`too many long words (${(longWords * 100).toFixed(0)}%)`);

  // links
  const links = Array.from(body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)).map((m) => m[1]);
  const jl = links.filter((u) => u.startsWith(JOURNAL));
  const el = links.filter((u) => /ebenezerdigital\.com\/(services|work|insights|contact)/.test(u) || u.replace(/\/$/, "") === "https://saas.ebenezerdigital.com");
  const otherEben = links.filter((u) => /ebenezerdigital\.(com|info|store|net)/.test(u) && !el.includes(u) && !u.startsWith(JOURNAL));
  if (jl.length) problems.push("must not link to the journal host from .com service blogs");
  if (requireService && el.length < 1) problems.push("no service/work link — add one natural inline link to an allowed /services or /work URL");
  if (el.length + otherEben.length < 1) problems.push("no internal Ebenezer links at all");
  if (el.length > 4) problems.push(`too many service/work links (${el.length})`);
  if (otherEben.length > 2) problems.push(`too many other Ebenezer links (${otherEben.length})`);
  if (!opts.sourced && new Set(links).size !== links.length) problems.push("same link used twice");
  // block Amazon ASIN invention
  if (/amazon\.|\/dp\/[A-Z0-9]{8,}|tag=ebenezerdigit/i.test(body)) problems.push("must not include Amazon/affiliate product links in .com service blogs");

  // meta
  const exWords = (d.excerpt.match(/\S+/g) || []).length;
  if (exWords < 20 || exWords > 65) problems.push(`excerpt length ${exWords} words (20-65)`);
  if (d.seoDescription.length < 100 || d.seoDescription.length > 165) problems.push(`seoDescription ${d.seoDescription.length} chars (100-165)`);
  if (d.seoTitle.length < 20 || d.seoTitle.length > 70) problems.push(`seoTitle ${d.seoTitle.length} chars (20-70)`);
  if (jaccard(keySet(d.excerpt), keySet(intro.join(" "))) > 0.7) problems.push("excerpt copies the intro");
  for (const p of corpus) if (p.excerpt && jaccard(keySet(p.excerpt), keySet(d.excerpt)) > 0.75) problems.push(`excerpt near-duplicates "${p.title}"`);

  // body similarity against every existing post
  const mine = shingles(body);
  let maxSim = 0;
  let maxWith = "";
  for (const p of corpus) {
    if (!p.content) continue;
    const s = jaccard(mine, shingles(p.content));
    if (s > maxSim) {
      maxSim = s;
      maxWith = p.slug;
    }
  }
  if (maxSim > 0.12) problems.push(`body too similar to ${maxWith} (shingle Jaccard ${maxSim.toFixed(3)})`);
  for (const n of opts.newsTexts) {
    if (n.length > 200 && jaccard(mine, shingles(n)) > 0.05) {
      problems.push("body reuses wording from a news story — rewrite in your own words");
      break;
    }
  }

  return {
    ok: problems.length === 0,
    problems,
    stats: {
      words,
      h2: h2.length,
      ...structure.stats,
      faqQuestions: faqQs,
      avgSentenceWords: Number(avgSent.toFixed(1)),
      longWordPct: Number((longWords * 100).toFixed(1)),
      journalLinks: jl.length,
      ebenLinks: el.length,
      serviceLinks: el.length,
      maxShingleSim: Number(maxSim.toFixed(3)),
      maxSimWith: maxWith || "-",
    },
  };
}

async function linksResolve(body: string): Promise<string[]> {
  const bad: string[] = [];
  const urls = Array.from(new Set(Array.from(body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)).map((m) => m[1])));
  for (const u of urls) {
    try {
      const url = new URL(u);
      if (!/(^|\.)ebenezerdigital\.(com|info|store)$/.test(url.host)) continue; // external sources were verified by the editor
      const res = await localGet(url.host, url.pathname || "/");
      if (res.status !== 200) bad.push(`${u} -> ${res.status}`);
    } catch (e) {
      bad.push(`${u} -> ${(e as Error).message}`);
    }
  }
  return bad;
}

/** One independent fact/safety review by the model; returns concrete issues (empty = fine). */
async function factReview(d: Draft, facts?: string[], writer = ""): Promise<string[] | null> {
  const prevReasoning = REASONING;
  REASONING = "medium"; // reviews always think carefully
  REVIEWING = true;
  try {
    const strong = (process.env.COM_BLOG_WRITER_REVIEW_MODELS || "groq:openai/gpt-oss-120b,gemini:,nvidia:,cloudflare:,openrouter:,cohere:").split(",");
    const { text } = await llm([
      { role: "system", content: "You are a strict fact-checker for a consumer technology guide for Indian readers. Reply with JSON only." },
      {
        role: "user",
        content: `Check this article. List ONLY concrete problems: (1) claims that are likely false or that a careful editor could not be confident about, (2) invented app menus, settings, buttons or product features, (3) statistics, prices, quotes or superlatives, (4) unsafe or misleading advice, (5) confusing or repeated sentences. Ignore style preferences and minor wording. If it is fine, return {"issues":[]}.
Only flag things you are confident are wrong or unverifiable. Every "fix" must REMOVE the sentence or make it more general and cautious; never suggest adding new product names, features, add-ons, links or numbers.
Return {"issues":[{"quote":"exact sentence","problem":"...","fix":"..."}]} with at most 8 items.

${facts?.length ? `These event facts were verified by the editor from the linked sources and must NOT be flagged (your training data may not include them). DO flag any claim about the events that goes beyond them, overstates them (e.g. "stole" when the fact says "used stolen"), or attributes to one party something another party said. A fix must never attribute a claim to "reports" or a source unless that exact claim is in the verified facts; general background (how AI agents work in general) should be fixed by phrasing it as general explanation, not as reporting:\n${facts.map((f) => `- ${f}`).join("\n")}\n\n` : ""}TITLE: ${d.title}

${d.body}`,
      },
    ], true, strong, writer ? [writer] : []);
    const parsed = parseJson<{ issues?: { quote?: string; problem?: string; fix?: string }[] }>(text);
    return (parsed.issues || [])
      .filter((i) => i && (i.quote || i.problem))
      .map((i) => `fact-check: "${String(i.quote || "").slice(0, 180)}" — ${i.problem || ""}${i.fix ? ` (fix: ${i.fix})` : ""}`);
  } catch (e) {
    log("  fact review unavailable:", (e as Error).message.slice(0, 120));
    return null; // never publish without the review
  } finally {
    REASONING = prevReasoning;
    REVIEWING = false;
  }
}

/** Models often overshoot the 100-165 char meta description: trim at a sentence, else word, boundary. */
function fitSeoDescription(d: string): string {
  if (d.length <= 160) return d;
  const cut = d.slice(0, 160);
  const sentence = cut.lastIndexOf(". ");
  if (sentence >= 100) return cut.slice(0, sentence + 1);
  const word = cut.lastIndexOf(" ");
  return cut.slice(0, word > 100 ? word : 157).replace(/[,;:\-–—\s]+$/, "") + ".";
}

function normalizeDraft(raw: Partial<Draft>): Draft {
  const body = normalizeArticleMarkdown(String(raw.body || ""));
  return {
    title: String(raw.title || "").trim(),
    excerpt: String(raw.excerpt || "").trim(),
    seoTitle: String(raw.seoTitle || "").trim(),
    seoDescription: fitSeoDescription(String(raw.seoDescription || "").trim().replace(/"/g, "")),
    tags: (Array.isArray(raw.tags) ? raw.tags : []).map((t) => String(t).toLowerCase().trim()).filter(Boolean).slice(0, 6),
    body,
  };
}

/* ------------------------------------------------------------------ translation */
type Unit = { kind: "h2" | "h3" | "p" | "li-ol" | "li-ul"; text: string };
type Block = { units: Unit[] };

function mdToHtmlInline(s: string): string {
  return s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}
function htmlToMdInline(s: string): string | null {
  const out = s.replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, "[$2]($1)").replace(/<strong>([\s\S]*?)<\/strong>/g, "**$1**");
  return /<\/?[a-z][^>]*>/i.test(out) ? null : out;
}
function parseBlocks(md: string): Block[] {
  return md
    .split(/\n\n+/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      if (/^##\s/.test(b) && !/^###\s/.test(b)) return { units: [{ kind: "h2", text: b.replace(/^##\s+/, "") }] };
      if (/^###\s/.test(b)) return { units: [{ kind: "h3", text: b.replace(/^###\s+/, "") }] };
      const lines = b.split("\n").filter((l) => l.trim());
      if (lines.every((l) => /^\d+\.\s/.test(l.trim()))) return { units: lines.map((l) => ({ kind: "li-ol" as const, text: l.trim().replace(/^\d+\.\s+/, "") })) };
      if (lines.every((l) => /^[-*]\s/.test(l.trim()))) return { units: lines.map((l) => ({ kind: "li-ul" as const, text: l.trim().replace(/^[-*]\s+/, "") })) };
      return { units: [{ kind: "p", text: b.replace(/\n/g, " ") }] };
    });
}
function renderBlocks(blocks: Block[], texts: string[]): string {
  let k = 0;
  return blocks
    .map((b) =>
      b.units
        .map((u, i) => {
          const t = texts[k++];
          if (u.kind === "h2") return `## ${t}`;
          if (u.kind === "h3") return `### ${t}`;
          if (u.kind === "li-ol") return `${i + 1}. ${t}`;
          if (u.kind === "li-ul") return `- ${t}`;
          return t;
        })
        .join("\n")
    )
    .join("\n\n");
}

async function translateMany(texts: string[], tgt: string): Promise<{ out: string[]; ok: boolean[]; providers: Record<string, number> }> {
  const out: string[] = [];
  const ok: boolean[] = [];
  const prov: Record<string, number> = {};
  const CHUNK = 10;
  for (let i = 0; i < texts.length; i += CHUNK) {
    const slice = texts.slice(i, i + CHUNK);
    const html = slice.map(mdToHtmlInline);
    const res = await translateTexts({ texts: html, src: "en", tgt, format: "html" });
    res.items.forEach((it, j) => {
      const back = it.fallback ? null : htmlToMdInline(it.text);
      const good = back !== null && !hasRepetitionLoop(back.replace(/\[[^\]]*\]\([^)]*\)/g, " "));
      out.push(good ? back! : slice[j]);
      ok.push(good);
      prov[good ? it.provider : "fallback-en"] = (prov[good ? it.provider : "fallback-en"] || 0) + 1;
    });
  }
  // cross-block loop guard: identical translations for different sources = model loop → English
  const seen = new Map<string, number>();
  out.forEach((t, i) => {
    if (!ok[i] || t.length < 25) return;
    if (seen.has(t) && texts[seen.get(t)!] !== texts[i]) {
      ok[i] = false;
      out[i] = texts[i];
    } else seen.set(t, i);
  });
  return { out, ok, providers: prov };
}

type PostRow = { id: string; slug: string; title: string; excerpt: string; content: string; category: string; coverImage: string | null; seoTitle: string | null; seoDescription: string | null; publishedAt: Date };

async function translatePost(prisma: PrismaClient, post: PostRow, locale: string, dryRun: boolean) {
  const t0 = Date.now();
  const blocks = parseBlocks(post.content);
  const units = blocks.flatMap((b) => b.units.map((u) => u.text));
  const meta = [post.title, post.excerpt, post.seoTitle || post.title, post.seoDescription || post.excerpt];
  const m = await translateMany(meta, locale);
  const b = await translateMany(units, locale);
  const srcChars = units.reduce((a, u) => a + u.length, 0);
  const okChars = units.reduce((a, u, i) => a + (b.ok[i] ? u.length : 0), 0);
  const coverage = okChars / Math.max(1, srcChars);
  const publish = m.ok[0] && coverage >= PUBLISH_COVERAGE;
  const body = renderBlocks(blocks, b.out);
  const status = publish ? "published" : "draft";
  const provs = Object.entries({ ...b.providers }).map(([k, v]) => `${k}:${v}`).join(",");
  log(`  ${post.slug} → ${locale}: ${status} coverage=${(coverage * 100).toFixed(1)}% title=${m.ok[0] ? "ok" : "EN"} units=${units.length} [${provs}] ${Math.round((Date.now() - t0) / 1000)}s`);
  if (dryRun) return { status, coverage };
  const data = {
    slug: post.slug,
    title: m.out[0],
    excerpt: m.out[1],
    body,
    metaTitle: m.out[2].slice(0, 300),
    metaDescription: m.out[3].slice(0, 320),
    heroImage: post.coverImage,
    status,
    sourceLocale: "en",
    publishedAt: publish ? new Date() : null,
  };
  await prisma.localizedContent.upsert({
    where: { contentKey_locale: { contentKey: `studio-insights:${post.slug}`, locale } },
    create: { contentKey: `studio-insights:${post.slug}`, locale, ...data },
    update: data,
  });
  if (publish) {
    saveBlogLocaleOverlay({
      slug: post.slug,
      locale,
      sourceLocale: "en",
      provider: Object.keys(m.providers)[0] || "mixed",
      at: Date.now(),
      sourceHash: blogSourceHash({ title: post.title, excerpt: post.excerpt, category: post.category }),
      title: m.out[0],
      excerpt: m.out[1],
      category: post.category,
    });
  }
  const st = readJson<Record<string, Record<string, unknown>>>(path.join(STATE_DIR, "translations.json"), {});
  st[post.slug] = { ...(st[post.slug] || {}), [locale]: { status, coverage: Number(coverage.toFixed(3)), at: new Date().toISOString() } };
  writeJson(path.join(STATE_DIR, "translations.json"), st);
  return { status, coverage };
}

/** Locales still missing (no row yet) for a writer post, ta/hi first. Drafts are retried once a day. */
async function pendingLocales(prisma: PrismaClient, slug: string, wanted: string[]): Promise<string[]> {
  const rows = await prisma.localizedContent.findMany({ where: { contentKey: `studio-insights:${slug}` }, select: { locale: true, status: true, updatedAt: true } });
  const rewrittenAt = Date.parse(readJson<Record<string, string>>(REWRITES_FILE, {})[slug] || "") || 0;
  // a translation made before the English article was rewritten is stale: redo it (old text stays live until then)
  const done = new Set(rows.filter((r) => r.updatedAt.getTime() > rewrittenAt && (r.status === "published" || Date.now() - r.updatedAt.getTime() < 24 * 3600_000)).map((r) => r.locale));
  const order = [...PRIORITY_LOCALES, ...wanted.filter((l) => !PRIORITY_LOCALES.includes(l))].filter((l) => wanted.includes(l));
  return order.filter((l) => !done.has(l));
}

/* ------------------------------------------------------------------ modes */
/** Topic for re-drafting an existing published writer article in place (same title, slug and publish date). */
function rewriteTopic(slug: string): Topic | null {
  const art = loadArticles("studio-insights").find((a) => a.slug === slug && a.id.startsWith("com-writer:"));
  if (!art) {
    log(`rewrite: no writer article with slug ${slug}`);
    return null;
  }
  const q = readJson<QueueItem[]>(QUEUE_FILE, []).find((x) => x.slug === slug || slugify(x.title) === slug);
  const category = CATEGORIES.find((c) => c.name === (q?.category || art.category)) || CATEGORIES[0];
  return {
    category,
    title: art.title,
    keywords: q?.keywords?.length ? q.keywords : Array.from(keySet(art.title)).slice(0, 7),
    angle: q?.angle || `The reader will understand ${art.title.replace(/\?$/, "").toLowerCase()} and know what to do next.`,
    provider: "rewrite",
    mustCover: q?.mustCover,
    requiredH2: q?.requiredH2,
    facts: q?.facts,
    sources: q?.sources,
    rewrite: { slug, publishedAt: art.publishedAt },
  };
}

async function writeOne(prisma: PrismaClient, args: Args) {
  const avail = providers().map((p) => `${p.name} (${p.envVar})`);
  log(`write: providers=${avail.join(", ") || "none"}; ollama fallback=${ollamaProvider() ? "allowed" : "off (model too small or rate-limited)"}${args.dryRun ? " [DRY RUN]" : ""}`);
  log(`groq budget (rolling 24h): ${budgetSummary()}; per-article share = 1/${ARTICLES_PER_DAY} of each model`);
  // Preflight: need budget for a draft on some model AND for the mandatory fact review on a strong model.
  const groqModels = (process.env.COM_BLOG_WRITER_GROQ_MODELS || "openai/gpt-oss-120b,openai/gpt-oss-20b").split(",");
  const reviewModels = (process.env.COM_BLOG_WRITER_REVIEW_MODELS || "groq:openai/gpt-oss-120b").split(",").filter((m) => m.startsWith("groq:")).map((m) => m.slice(5));
  const otherKeys = Boolean(process.env.OPENROUTER_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  if (process.env.GROQ_API_KEY && !otherKeys) {
    const canDraft = groqModels.some((m) => !budgetBlock(m, 9000));
    const canReview = reviewModels.some((m) => !budgetBlock(m, 6000));
    if (!canDraft || !canReview) {
      const next = Math.max(
        canDraft ? 0 : Math.min(...groqModels.map((m) => nextAvailable(m, 9000))),
        canReview ? 0 : Math.min(...reviewModels.map((m) => nextAvailable(m, 6000)))
      );
      log(`not enough free-tier budget for a reviewed article right now (draft=${canDraft}, review=${canReview}); queue left as is. Next window ≈ ${new Date(next).toISOString()}`);
      return null;
    }
  }
  const history = readJson<HistoryItem[]>(HISTORY_FILE, []);
  const corpus = await loadCorpus(prisma);
  log(`corpus: ${corpus.length} posts (${corpus.filter((p) => p.linkable).length} linkable)`);

  const topic = args.rewriteSlug ? rewriteTopic(args.rewriteSlug) : nextQueued(corpus, history) ?? (await pickTopic(corpus, history));
  if (!topic) {
    log("no acceptable topic this run (all candidates were near-duplicates) — nothing written");
    return null;
  }
  log(`topic: [${topic.category.name}] ${topic.title} (via ${topic.provider})`);

  const links = linkChoices(`${topic.title} ${topic.keywords.join(" ")} ${topic.category.name}`, corpus);
  const allowed = new Set([...links.eben, ...((links as { insights?: { url: string }[] }).insights || []), ...(topic.sources || [])].map((l) => l.url.replace(/\/$/, "")));
  const gateOpts: GateOpts = {
    requireService: links.requireService,
    sourced: Boolean(topic.facts?.length),
    sourceUrls: (topic.sources || []).map((s) => s.url.replace(/\/$/, "")),
    newsTexts: trendingThemes(24 * 14).map((t) => t.body),
    requiredH2: topic.requiredH2,
  };
  const baseMsgs: Chat[] = [
    { role: "system", content: `${EDITORIAL_VOICE}\n\nYou are writing practical, accurate, plain-English service guides for Indian business buyers (websites, software, POS, SaaS, travel and ministry sites). You never invent facts or Amazon products. Reply with JSON only.` },
    { role: "user", content: draftPrompt(topic, links) },
  ];
  let msgs: Chat[] = baseMsgs;
  // a retried queued topic replaces its own earlier draft, so don't compare against it
  const gateCorpus = corpus.filter((c) => c.slug !== slugify(topic.title));

  let draft: Draft | null = null;
  let result: GateResult | null = null;
  let provider = "";
  let reviewed = false;
  let reviewIssues: string[] = [];
  let judged = false;
  const MAX_ATTEMPTS = 5;
  const gateFails = new Map<string, number>();
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const r = await llm(msgs, true, undefined, Array.from(gateFails).filter(([, n]) => n >= 2).map(([p]) => p));
    provider = r.provider;
    let raw: Partial<Draft>;
    try {
      raw = parseJson<Partial<Draft>>(r.text);
    } catch (e) {
      log(`  attempt ${attempt}: JSON parse failed (${provider}): ${(e as Error).message}`);
      msgs = [...baseMsgs, { role: "user", content: "Your previous reply was not valid JSON. Return the complete article as one valid JSON object." }];
      continue;
    }
    draft = normalizeDraft(raw);
    if (topic.queueId || topic.rewrite) draft.title = topic.title; // queued/rewritten topics keep the approved title (and slug)
    const s = sanitizeLinks(draft.body, allowed);
    draft.body = s.body;
    if (s.removed.length) log(`  removed non-allowed links: ${s.removed.join(", ")}`);
    const badLinks = await linksResolve(draft.body);
    for (const bad of badLinks) {
      const url = bad.split(" -> ")[0];
      draft.body = draft.body.replace(new RegExp(`\\[([^\\]]+)\\]\\(${url.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}\\)`, "g"), "$1");
      log(`  removed dead link ${bad}`);
    }
    draft.body = ensureInternalLink(draft.body, links);
    result = gate(draft, gateCorpus, gateOpts);
    log(`  attempt ${attempt} (${provider}): ${result.ok ? "PASS" : "FAIL"} ${JSON.stringify(result.stats)}${result.ok ? "" : " — " + result.problems.join("; ")}`);
    // An independent fact/safety review is mandatory before anything is published.
    if (result.ok && !reviewed) {
      reviewed = true;
      const review = await factReview(draft, topic.facts, provider);
      if (review === null) {
        result = { ...result, ok: false, problems: ["fact review unavailable — saved as draft"] };
        if (topic.queueId) {
          log("  fact review unavailable (free-tier budget) — queued topic left pending for the next window; nothing saved");
          return null;
        }
        break;
      }
      reviewIssues = review;
      if (reviewIssues.length) {
        log(`  fact review: ${reviewIssues.length} issue(s) → revising\n    ${reviewIssues.join("\n    ")}`);
        result = { ...result, ok: false, problems: reviewIssues };
      } else log("  fact review: no issues");
    } else if (result.ok && reviewed && reviewIssues.length) {
      log("  revised after fact review; gate passes again");
    }
    // Editorial quality gate: a judge on a different provider scores tone, accuracy, clichés, language.
    // Below AI_QUALITY_THRESHOLD the article is regenerated once on the next strong model with the judge's notes.
    if (result.ok && !judged && process.env.COM_BLOG_WRITER_QUALITY_GATE !== "0") {
      judged = true;
      const v = await judgeOutput(`A practical article of ${MIN_WORDS}+ words for Indian readers titled "${draft.title}". Plain Indian English, no invented facts.`, `# ${draft.title}\n\n${draft.body}`, provider);
      log(`  editorial judge (${v.judge || "none"}): ${v.score ?? "n/a"}/10${v.issues ? ` — ${v.issues.slice(0, 200)}` : ""}`);
      if (v.score !== null && v.score < QUALITY_THRESHOLD) {
        result = { ...result, ok: false, problems: [`editorial quality ${v.score}/10: ${v.issues}`] };
        gateFails.set(provider, 1); // +1 below = 2 → the next attempt uses the next strong model
      }
    }
    if (result.ok) break;
    gateFails.set(provider, (gateFails.get(provider) || 0) + 1);
    if (attempt < MAX_ATTEMPTS) {
      // keep the context small (free-tier token limits): original brief + latest draft + fixes
      REASONING = "low";
      // Short drafts are the most common gate failure: give an explicit numeric expansion target.
      const draftWords = Number(result.stats.words) || 0;
      const shortBy = MIN_WORDS - draftWords;
      const lengthFix =
        shortBy > 0
          ? ` LENGTH: the body is ${draftWords} words but must be at least ${MIN_WORDS} (aim for ${MIN_WORDS + 300}). Keep every existing section and ADD about ${shortBy + 300} words: expand each main section with one more short paragraph that explains why the step matters, add one more practical worked example, and add one more FAQ question with a 2-3 sentence answer. Do not pad with repetition or fluff.`
          : "";
      msgs = [
        { role: "system", content: baseMsgs[0].content },
        { role: "user", content: repairBrief(topic, links, result.problems) },
        { role: "assistant", content: JSON.stringify({ ...raw, body: draft.body }).slice(0, 14000) },
        {
          role: "user",
          content: `The article needs these fixes:\n- ${result.problems.join("\n- ")}\nRewrite it to fix every problem while keeping all other rules (length, structure, links). For fact-check items, delete or generalise the sentence — do NOT add new product names, features, add-ons, numbers or claims. ${STRUCTURE_REPAIR_HINT}${lengthFix} Return the complete article as one JSON object.`,
        },
      ];
    }
  }
  if (!draft || !result) {
    log("no usable draft produced");
    history.push({ at: new Date().toISOString(), title: topic.title, slug: slugify(topic.title), category: topic.category.name, keywords: topic.keywords, status: "failed", reason: "no draft" });
    if (!args.dryRun) writeJson(HISTORY_FILE, history.slice(-2000));
    return null;
  }

  const title = topic.rewrite ? topic.title : QUESTION_RE.test(draft.title) ? draft.title : topic.title;
  const slug = slugify(title);
  const status = result.ok ? "published" : "draft";
  const article: GeneratedArticle = {
    id: `com-writer:${slug}`,
    surface: "studio-insights",
    slug,
    title,
    excerpt: draft.excerpt,
    body: draft.body,
    category: topic.category.name,
    tier: "standard",
    wordCount: result.stats.words as number,
    publishedAt: topic.rewrite?.publishedAt || new Date().toISOString(),
    indexable: result.ok,
    qualityScore: result.ok ? 88 : 55,
    status,
  };

  log(`result: ${status.toUpperCase()} "${title}" /insights/${slug} (${result.stats.words} words, ${provider})`);
  if (args.dryRun) {
    console.log("\n----- DRY RUN ARTICLE -----\n" + JSON.stringify({ ...article, body: undefined }, null, 2) + "\n\n" + draft.body + "\n----- END -----\n");
    return null;
  }
  const existing = loadArticles("studio-insights").find((a) => a.slug === slug);
  if (topic.rewrite) {
    if (!result.ok) {
      log(`rewrite of ${slug} did not pass the gate/review — live article left unchanged`);
      return null;
    }
    const rw = readJson<Record<string, string>>(REWRITES_FILE, {});
    rw[slug] = new Date().toISOString();
    writeJson(REWRITES_FILE, rw);
  } else if (existing && existing.status === "published" && existing.id.startsWith("com-writer:")) {
    log(`slug ${slug} already published - not overwriting`);
    return null;
  }
  if (existing && existing.status === "published" && !existing.id.startsWith("com-writer:") && !topic.queueId) {
    log(`slug ${slug} already exists as editorial article - not overwriting`);
    return null;
  }
  if (result.ok) {
    // unique, topic-relevant licensed photo (no image reused across articles)
    const img = await assignUniqueImage(`insights-${slug}`, title, topic.category.name, { log }).catch((e) => (log(`  image: ${(e as Error).message}`), null));
    if (img) article.coverImage = img.publicPath;
  }
  const saved = saveArticle(article);
  // saveArticle may re-run a looser gate; restore our publish decision
  const file = path.join(process.cwd(), "data", "content", `studio-insights-${slug}.article.json`);
  const finalArt: GeneratedArticle = { ...article, indexable: result.ok, status };
  fs.writeFileSync(file, JSON.stringify(finalArt, null, 2));
  history.push({ at: new Date().toISOString(), title, slug, category: topic.category.name, keywords: topic.keywords, status, reason: result.ok ? undefined : result.problems.join("; ").slice(0, 500) });
  writeJson(HISTORY_FILE, history.slice(-2000));
  if (topic.queueId) markQueued(topic.queueId, status, slug);
  log(`saved studio-insights ${slug} status=${status} indexable=${finalArt.indexable} gateIssues=${saved.issues.join("|") || "none"} → ${STUDIO}/insights/${slug}`);
  if (status === "published") invalidateSitemaps("ebenezerdigital.com");
  return result.ok ? ({ id: finalArt.id, slug, title, excerpt: draft.excerpt, content: draft.body, category: topic.category.name, coverImage: null, seoTitle: draft.seoTitle, seoDescription: draft.seoDescription, publishedAt: new Date() } as PostRow) : null;
}

async function translateRun(prisma: PrismaClient, args: Args, onlyPost?: PostRow, locales = ALL_LOCALES) {
  const deadline = Date.now() + args.budgetMin * 60_000;
  const wanted = args.locales?.length ? args.locales : locales;
  const posts: PostRow[] = onlyPost
    ? [onlyPost]
    : loadArticles("studio-insights")
        .filter((a) => a.id.startsWith("com-writer:") && a.status === "published" && a.indexable !== false && (!args.slug || a.slug === args.slug))
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 60)
        .map((a) => ({
          id: a.id,
          slug: a.slug,
          title: a.title,
          excerpt: a.excerpt,
          content: a.body,
          category: a.category,
          coverImage: a.coverImage || null,
          seoTitle: a.title,
          seoDescription: a.excerpt,
          publishedAt: new Date(a.publishedAt),
        }));
  // ta/hi for every post first, then the remaining locales
  const queue: { post: PostRow; locale: string }[] = [];
  for (const pass of [PRIORITY_LOCALES, wanted.filter((l) => !PRIORITY_LOCALES.includes(l))]) {
    for (const post of posts) {
      const pending = args.force && args.slug ? wanted : await pendingLocales(prisma, post.slug, wanted);
      for (const l of pending) if (pass.includes(l)) queue.push({ post, locale: l });
    }
  }
  log(`translate: ${queue.length} locale jobs pending across ${posts.length} posts; budget ${args.budgetMin} min${args.dryRun ? " [DRY RUN]" : ""}`);
  let n = 0;
  for (const job of queue) {
    if (Date.now() > deadline) {
      log(`budget reached after ${n} jobs; ${queue.length - n} left for the next run`);
      break;
    }
    const mem = availableMb();
    if (mem < 900 || buildLockHeld()) {
      log(`${mem < 900 ? `low RAM (${mem} MB available)` : "next build holds ~/.build.lock"} — stopping, will retry next run`);
      break;
    }
    try {
      await translatePost(prisma, job.post, job.locale, args.dryRun);
    } catch (e) {
      log(`  ${job.post.slug} → ${job.locale} failed: ${(e as Error).message.slice(0, 200)}`);
    }
    n++;
  }
}

async function main() {
  loadProjectEnv();
  const args = parseArgs(process.argv.slice(2));
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const prisma = new PrismaClient();
  try {
    if (args.mode === "write") {
      const row = await writeOne(prisma, args);
      if (row && !args.noTranslate) {
        if (availableMb() < 900 || buildLockHeld()) log("low RAM or build running — ta/hi translation deferred to the translate run");
        else await translateRun(prisma, { ...args, budgetMin: Math.max(args.budgetMin, 25), ...(args.rewriteSlug ? { force: true, slug: row.slug } : {}) }, row as PostRow, PRIORITY_LOCALES);
      }
    } else {
      await translateRun(prisma, args);
    }
  } catch (e) {
    log("ERROR", (e as Error).message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();
