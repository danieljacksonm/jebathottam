/**
 * Per-host blog writer (tools / .net / discover / products / ai / saas / .store / .info) → <host>/blog.
 *
 *   npx tsx scripts/site-blog-writer.ts --mode=write --site=tools        # 1 article for one host (cron, daily, staggered)
 *   npx tsx scripts/site-blog-writer.ts --mode=seed --count=2 --site=all  # enqueue N per host, then work the queue
 *   npx tsx scripts/site-blog-writer.ts --mode=queue [--max=1]           # work pending queue items (after free-limit resets)
 *   npx tsx scripts/site-blog-writer.ts --mode=translate [--budget-min=20] [--site=..] # ta/hi via the shared translate chain (IndicTrans2 first)
 *
 * Text: lib/ai-chain.ts aiComplete (free cloud chain, tier "strong"; cooldowns shared with every writer).
 * Gate: lib/content-quality/article-structure.ts (shared structure gate) + the journal/com writer rules
 * (facts, fluff, repetition, links, length, reading level) + canonical uniqueness across EVERY host blog,
 * the journal and .com insights. A failed gate or missing fact review never publishes.
 * Images: topic-matched Pixabay photo first (lib/site-blog-pixabay.ts: LLM writes specific queries + required tag terms,
 * hits are relevance-checked against Pixabay tags, self-hosted in data/content-images), else the designed title +
 * category cover. AI scene illustration (lib/site-blog-cover.ts) only when SITE_BLOG_AI_COVERS=1. No badges.
 * Never a generic stock photo or a fake product photo.
 * Output: data/site-blogs/<kind>/<slug>.json (status published|draft); queue data/site-blogs/queue.json.
 * Cron holds /tmp/site-blog-writer.lock + the shared AI locks, and skips while ~/.build.lock is held.
 */
import fs from "fs";
import path from "path";
import http from "http";
import crypto from "crypto";
import { PrismaClient } from "@prisma/client";
import { loadProjectEnv } from "./load-project-env";
import { aiComplete, AllProvidersExhausted, type ChatMsg } from "../lib/ai-chain";
import { ARTICLE_WORDS, STRUCTURE_BRIEF, STRUCTURE_REPAIR_HINT, STRUCTURE_RULES, checkArticleStructure, normalizeArticleMarkdown } from "../lib/content-quality/article-structure";
import { hasRepetitionLoop } from "../lib/translate/checks";
import { writerFacts } from "../lib/writer-facts";
import { buildLockHeld } from "../lib/build-lock";
import { invalidateSitemaps } from "../lib/sitemap-invalidate";
import {
  JOURNAL_ORIGIN,
  SITE_BLOGS,
  SITE_BLOG_DIR,
  SITE_BLOG_KINDS,
  SITE_BLOG_LOCALES,
  SITE_BLOG_TRANSLATIONS_FILE,
  siteBlogContentKey,
  siteBlogFile,
  type SiteBlogKind,
  type SiteBlogPost,
} from "../lib/site-blog";

loadProjectEnv();

/* ------------------------------------------------------------------ args / utils */
type Mode = "write" | "seed" | "queue" | "translate";
const argv = process.argv.slice(2);
const arg = (k: string) => argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const MODE = (arg("mode") || "write") as Mode;
const SITE = arg("site") || "all";
const COUNT = Math.max(1, Number(arg("count") || 2));
const MAX = Math.max(1, Number(arg("max") || 1));
const BUDGET_MIN = Math.max(1, Number(arg("budget-min") || 20));
const DRY = argv.includes("--dry-run");
const QUEUE_FILE = path.join(SITE_BLOG_DIR, "queue.json");
const HISTORY_FILE = path.join(SITE_BLOG_DIR, "topic-history.json");
const CALL_GAP_MS = Number(process.env.SITE_BLOG_WRITER_CALL_GAP_MS || 15_000);
const MIN_WORDS = ARTICLE_WORDS.min;
const MAX_WORDS = ARTICLE_WORDS.max;

const log = (...m: unknown[]) => console.log(`[site-blog-writer ${new Date().toISOString().slice(0, 19)}Z]`, ...m);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
function readJson<T>(f: string, fb: T): T {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8")) as T;
  } catch {
    return fb;
  }
}
function writeJson(f: string, d: unknown) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
  fs.renameSync(tmp, f);
}
const STOP = new Set(
  "a an the and or of to in on for with by at from is are be can do does how what why which when should your you my i it its this that these those vs versus into about as up out more most simple simply easy guide tips ways best way step steps india indian 2025 2026 small business businesses home people everyday need know really use using choose choosing pick right".split(" ")
);
const tokens = (t: string) => t.toLowerCase().replace(/https?:\/\/\S+/g, " ").match(/[a-z0-9]+/g) || [];
const keySet = (t: string) => new Set(tokens(t).filter((x) => !STOP.has(x) && x.length > 2).map((x) => x.replace(/(ies|es|s)$/, "")));
function jaccard<T>(a: Set<T>, b: Set<T>) {
  if (!a.size || !b.size) return 0;
  let i = 0;
  a.forEach((x) => b.has(x) && i++);
  return i / (a.size + b.size - i);
}
function shingles(text: string, n = 5) {
  const t = tokens(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= t.length; i++) out.add(t.slice(i, i + n).join(" "));
  return out;
}
function slugify(title: string) {
  let s = title.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (s.length > 72) s = s.slice(0, 72).replace(/-[^-]*$/, "");
  return s;
}
const plainText = (md: string) => md.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[#*>`_]/g, " ").replace(/^\s*(\d+\.|-)\s+/gm, "");
const wordCount = (md: string) => (plainText(md).match(/[A-Za-z0-9₹'’-]+/g) || []).length;
function parseJson<T>(text: string): T {
  const t = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("no JSON object in model output");
  return JSON.parse(t.slice(a, b + 1)) as T;
}

function localGet(host: string, p: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: host.startsWith("saas.") ? 3004 : Number(process.env.PORT || 3000), path: p, method: "GET", headers: { Host: host, "User-Agent": "site-blog-writer" }, timeout: 60_000 }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c) => (body += c));
      res.on("end", () => resolve({ status: res.statusCode || 0, body }));
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
    req.end();
  });
}

/* ------------------------------------------------------------------ AI (shared chain, paced) */
let lastCall = 0;
async function ai(msgs: ChatMsg[], o: { json?: boolean; maxTokens?: number; temperature?: number; tier?: "strong" | "light" } = {}) {
  const gap = Date.now() - lastCall;
  if (gap < CALL_GAP_MS) await sleep(CALL_GAP_MS - gap);
  lastCall = Date.now();
  return aiComplete(msgs, { tier: o.tier || "strong", prefix: "SITE_BLOG_WRITER", json: o.json ?? true, maxTokens: o.maxTokens ?? 6000, temperature: o.temperature ?? 0.6 });
}

/* ------------------------------------------------------------------ corpus (canonical uniqueness) */
type CorpusPost = { key: string; slug: string; title: string; excerpt: string; content: string };
async function loadCorpus(prisma: PrismaClient | null): Promise<CorpusPost[]> {
  const out: CorpusPost[] = [];
  for (const kind of SITE_BLOG_KINDS) {
    const dir = path.join(SITE_BLOG_DIR, kind);
    for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.endsWith(".json")) : []) {
      const p = readJson<SiteBlogPost | null>(path.join(dir, f), null);
      if (p?.slug) out.push({ key: `${kind}:${p.slug}`, slug: p.slug, title: p.title, excerpt: p.excerpt, content: p.body });
    }
  }
  if (prisma) {
    try {
      const rows = await prisma.journalPost.findMany({ select: { slug: true, title: true, excerpt: true, content: true }, orderBy: { publishedAt: "desc" }, take: 600 });
      for (const r of rows) out.push({ key: `journal:${r.slug}`, slug: r.slug, title: r.title, excerpt: r.excerpt, content: r.content });
    } catch (e) {
      log("  corpus: journal unavailable:", (e as Error).message.slice(0, 80));
    }
  }
  const insights = path.join(process.cwd(), "data", "content");
  for (const f of fs.existsSync(insights) ? fs.readdirSync(insights).filter((x) => x.endsWith(".article.json")) : []) {
    const a = readJson<{ slug?: string; title?: string; excerpt?: string; body?: string } | null>(path.join(insights, f), null);
    if (a?.slug) out.push({ key: `insights:${a.slug}`, slug: a.slug, title: a.title || "", excerpt: a.excerpt || "", content: a.body || "" });
  }
  return out;
}

/* ------------------------------------------------------------------ internal links from the host's own sitemap */
type LinkOpt = { url: string; label: string; kw: Set<string> };
const linkCache = new Map<string, LinkOpt[]>();
async function siteLinks(kind: SiteBlogKind): Promise<LinkOpt[]> {
  if (linkCache.has(kind)) return linkCache.get(kind)!;
  const c = SITE_BLOGS[kind];
  const host = new URL(c.origin).host;
  const locs: string[] = [];
  try {
    const idx = await localGet(host, "/sitemap.xml");
    const subs = Array.from(idx.body.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]).filter((u) => u.includes("/sitemaps/") && !/\/sitemaps\/(locale|factory)/.test(u)).slice(0, 4);
    for (const s of subs) {
      const u = new URL(s);
      const r = await localGet(host, u.pathname);
      locs.push(...Array.from(r.body.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]));
    }
  } catch (e) {
    log("  links: sitemap fetch failed:", (e as Error).message);
  }
  if (kind === "saas") locs.push(`${c.origin}/`, `${c.origin}/register`, `${c.origin}/login`);
  const out: LinkOpt[] = [];
  for (const u of Array.from(new Set(locs))) {
    let p: string;
    try {
      const url = new URL(u);
      if (url.host !== host) continue;
      p = url.pathname.replace(/\/$/, "") || "/";
    } catch {
      continue;
    }
    if (/^\/(ta|hi|[a-z]{2})(\/|$)/.test(p) || /^\/blog(\/|$)/.test(p) || !c.linkPrefixes.test(p)) continue;
    const label = p === "/" ? `${c.siteName} home` : p.split("/").filter(Boolean).pop()!.replace(/-/g, " ");
    out.push({ url: `${c.origin}${p === "/" ? "" : p}`, label, kw: keySet(p.replace(/[/-]/g, " ")) });
  }
  linkCache.set(kind, out);
  return out;
}
function pickLinks(kind: SiteBlogKind, topicText: string, opts: LinkOpt[], n = 12) {
  const ks = keySet(topicText);
  const scored = opts.map((o) => ({ o, s: jaccard(ks, o.kw) + (o.url === SITE_BLOGS[kind].origin ? 0.01 : 0) })).sort((a, b) => b.s - a.s);
  const top = scored.filter((x) => x.s > 0).slice(0, n).map((x) => x.o);
  // always offer the host home + a few hub pages so the gate's "internal link" rule can be met
  for (const o of opts.filter((o) => o.url.split("/").length <= 4)) if (top.length < n && !top.includes(o)) top.push(o);
  return top.slice(0, n);
}
function relatedJournal(topicText: string, corpus: CorpusPost[]) {
  const ks = keySet(topicText);
  return corpus
    .filter((c) => c.key.startsWith("journal:"))
    .map((c) => ({ c, s: jaccard(ks, keySet(`${c.title} ${c.excerpt}`)) }))
    .filter((x) => x.s >= 0.12)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => ({ slug: x.c.slug, title: x.c.title, url: `${JOURNAL_ORIGIN}/${x.c.slug}` }));
}

/* ------------------------------------------------------------------ topics */
const QUESTION_RE = /^(how|what|why|which|should|can|is|are|when|do|does|where|who|will)\b.*\?$/i;
type HistoryItem = { at: string; kind: SiteBlogKind; title: string; slug: string; status: string; reason?: string };
type Topic = { kind: SiteBlogKind; category: string; title: string; keywords: string[]; angle: string };

function topicProblem(title: string, corpus: CorpusPost[], history: HistoryItem[]): string | null {
  if (!QUESTION_RE.test(title.trim())) return "title is not a reader question";
  if (title.length > 95 || title.length < 30) return "title length";
  const slug = slugify(title);
  const t = keySet(title);
  for (const p of corpus) {
    if (p.slug === slug) return `slug exists (${p.key})`;
    const sim = jaccard(t, keySet(`${p.title} ${p.slug.replace(/-/g, " ")}`));
    if (sim >= 0.5) return `too close to "${p.title}" (${p.key}, ${sim.toFixed(2)})`;
  }
  for (const h of history.slice(-400)) {
    if (h.slug === slug) return "already in history";
    if (jaccard(t, keySet(h.title)) >= 0.45) return `too close to history "${h.title}"`;
  }
  return null;
}

async function pickTopic(kind: SiteBlogKind, corpus: CorpusPost[], history: HistoryItem[]): Promise<Topic | null> {
  const c = SITE_BLOGS[kind];
  const lastUse = (cat: string) => history.filter((h) => h.kind === kind && h.status === "published" && h.reason === cat).map((h) => h.at).sort().pop() || "";
  const cats = [...c.categories].sort((a, b) => lastUse(a.name).localeCompare(lastUse(b.name)));
  for (const cat of cats.slice(0, 2)) {
    const existing = [...corpus.filter((p) => p.key.startsWith(`${kind}:`)).map((p) => p.title), ...history.filter((h) => h.kind === kind).slice(-30).map((h) => h.title)];
    const { text } = await ai(
      [
        { role: "system", content: `You are the commissioning editor of the ${c.blogName} on ${c.siteName} (${c.origin}). Reply with JSON only.` },
        {
          role: "user",
          content: `Propose 8 article ideas for the "${cat.name}" section. Readers: ${c.audience}.
Section scope: ${cat.brief}.
Seed ideas (use, combine or go beyond): ${cat.seeds.join("; ")}.
Rules:
- Each title is ONE clear question a real person would type into Google (How/What/Why/Which/Should/Can/Is/Do…, ends with "?"), 45-85 characters, specific and practical.
- Evergreen: no years, no prices, no news events, no "latest version".
- Clearly different from each other and from these existing titles:
${existing.map((x) => `  - ${x}`).join("\n") || "  (none)"}
Return JSON: {"ideas":[{"title":"...","keywords":["3-5 key terms"],"angle":"one sentence: what the reader can do after reading"}]}`,
        },
      ],
      { maxTokens: 1500, temperature: 0.8 }
    );
    let ideas: { title: string; keywords?: string[]; angle?: string }[] = [];
    try {
      ideas = parseJson<{ ideas: typeof ideas }>(text).ideas || [];
    } catch (e) {
      log("  topic JSON parse failed:", (e as Error).message);
      continue;
    }
    for (const idea of ideas) {
      if (!idea?.title) continue;
      const why = topicProblem(idea.title.trim(), corpus, history);
      if (why) {
        log(`  reject topic "${idea.title}": ${why}`);
        continue;
      }
      return { kind, category: cat.name, title: idea.title.trim(), keywords: (idea.keywords || []).slice(0, 6), angle: idea.angle || "" };
    }
  }
  return null;
}

/* ------------------------------------------------------------------ prompts + gate */
type Draft = { title: string; excerpt: string; seoTitle: string; seoDescription: string; tags: string[]; body: string };

function styleRules(kind: SiteBlogKind) {
  const c = SITE_BLOGS[kind];
  return `Writing rules (all mandatory):
- Audience: ${c.audience}.
${STRUCTURE_RULES}
- Write entirely in English (Latin script only). Examples are illustrations — never call them "real-life" or "true stories".
- No H1, no images, no HTML, no code blocks, no emojis. A simple Markdown comparison table is allowed only if it truly helps.
- Facts: NEVER invent statistics, percentages, survey results, quotes, named experts, prices, dates or version numbers. Avoid rupee amounts except inside an explicit hypothetical that starts with "Suppose" or "For example, if". Do not mention years. No superlatives like "most popular", "the best", "guaranteed", "100%".
- Do not describe exact menus, buttons or settings of an app unless you are certain they exist; describe the general step instead.
- Official facts you may use if relevant: India's cybercrime helpline 1930 and cybercrime.gov.in; the GST portal gst.gov.in; RBI and NPCI as organisations.
- No fluff ("in today's digital world", "game-changer", "unlock", "delve", "in conclusion"), no keyword stuffing, no news events.
${c.rules.map((r) => `- ${r}`).join("\n")}
- Links: inline Markdown links [anchor](URL) ONLY with URLs from the allowed list; natural anchors, never "click here"; never the same URL twice.`;
}

function draftPrompt(t: Topic, links: LinkOpt[], journal: { url: string; title: string }[]) {
  return `${draftPromptBase(t, links, journal)}\n\n${writerFacts(JSON.stringify(t))}`;
}
function draftPromptBase(t: Topic, links: LinkOpt[], journal: { url: string; title: string }[]) {
  const c = SITE_BLOGS[t.kind];
  return `Write a detailed, genuinely useful article for the ${c.blogName} on ${c.siteName}.
Title (keep it a question; you may polish wording): ${t.title}
Section: ${t.category}
Key terms to cover naturally: ${t.keywords.join(", ")}
Reader outcome: ${t.angle}

Allowed ${c.siteName} links (use 2-4 that genuinely help; exact URLs only):
${links.map((l) => `- ${l.url} — ${l.label}`).join("\n")}
${journal.length ? `Related Ebenezer Journal articles (optional, at most 1, only if it truly helps):\n${journal.map((j) => `- ${j.url} — ${j.title}`).join("\n")}` : ""}

Body format: ${STRUCTURE_BRIEF}; include "## Frequently asked questions" with at least 3 "### ...?" questions, and end with "## Summary".

${styleRules(t.kind)}

Return JSON only:
{"title":"...?","excerpt":"35-55 word summary written fresh for a listing card","seoTitle":"<= 60 characters, plain searchable words","seoDescription":"130-155 characters, simple language","tags":["3-6 lowercase tags"],"body":"Markdown body"}`;
}

const PLACEHOLDER_RE = /lorem ipsum|\bTODO\b|\bTBD\b|\[insert|\[your |\{\{|\}\}|XXX|as an ai\b|as an? (large )?language model|I cannot|I can't help|\(link\)|\]\(#\)|\]\(\)/i;
const FLUFF_RE = /in today's (fast-paced |digital |modern )?world|game[- ]changer|unlock the (power|potential)|\bdelve\b|in conclusion|look no further|revolutioni[sz]e|ever-evolving|navigate the complexities/gi;
const STAT_RE = /\b\d+(\.\d+)?\s?(%|percent\b)|according to (a |the )?(study|survey|report|research|data|experts?)|(study|survey|research|report) (shows|found|finds|says|suggests)|statistics show|experts say/i;
const YEAR_RE = /\b(19[5-9]\d|20[0-4]\d)\b/;
const MONEY_RE = /(₹|\bRs\.?\s?|\bINR\s?)\s?\d|\b\d[\d,]*\s?(rupees|crore|lakh)\b/i;
const EXAMPLE_RE = /^(suppose|for example, if|for instance, if|imagine|if )/i;
const SUPERLATIVE_RE = /\b(most popular|the best\b|number one|no\.? ?1\b|guaranteed|100 ?%|always works|never fails|completely safe|fully secure)/i;
const sentencesOf = (t: string) => t.split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s));

type Gate = { ok: boolean; problems: string[]; stats: Record<string, number | string> };
function gate(kind: SiteBlogKind, d: Draft, corpus: CorpusPost[]): Gate {
  const c = SITE_BLOGS[kind];
  const problems: string[] = [];
  const body = d.body.replace(/\r/g, "").trim();
  const words = wordCount(body);
  const blocks = body.split(/\n\n+/).map((b) => b.trim()).filter(Boolean);
  const h2 = blocks.filter((b) => /^##\s/.test(b)).map((b) => b.replace(/^##\s+/, ""));
  const faqStart = body.search(/^##\s+.*(frequently asked|faq)/im);
  const faqQs = faqStart < 0 ? 0 : (body.slice(faqStart).split(/\n(?=## )/)[0].match(/^###\s+.+\?\s*$/gm) || []).length;
  const paras = blocks.filter((b) => !/^#/.test(b) && !/^\|/.test(b));
  const prose = plainText(paras.join("\n\n"));
  const sents = prose.split(/\n+/).flatMap((l) => sentencesOf(l));
  const sw = sents.map((s) => (s.match(/[A-Za-z0-9₹'’-]+/g) || []).length);
  const avgSent = sw.reduce((a, b) => a + b, 0) / Math.max(1, sw.length);
  const longSent = sw.filter((n) => n > 35).length / Math.max(1, sw.length);
  const allW = prose.match(/[A-Za-z]+/g) || [];
  const longWords = allW.filter((w) => w.length >= 11).length / Math.max(1, allW.length);

  if (!QUESTION_RE.test(d.title.trim())) problems.push("title must be a reader question ending with ?");
  const structure = checkArticleStructure(body, { minWords: MIN_WORDS, maxWords: MAX_WORDS });
  problems.push(...structure.problems);
  if (/^#\s/m.test(body)) problems.push("contains an H1");
  if (faqQs < 3) problems.push(`FAQ missing or has < 3 questions (${faqQs})`);
  if (!h2.some((h) => /summary|key takeaways|in short/i.test(h))) problems.push("no Summary section");
  const normParas = paras.map((p) => tokens(p).join(" ")).filter((p) => p.split(" ").length >= 12);
  let dup = 0;
  for (let i = 0; i < normParas.length; i++) for (let j = i + 1; j < normParas.length; j++) if (jaccard(new Set(normParas[i].split(" ")), new Set(normParas[j].split(" "))) > 0.8) dup++;
  if (dup) problems.push(`${dup} near-identical paragraphs`);
  if (paras.some((p) => hasRepetitionLoop(plainText(p)))) problems.push("token repetition loop");
  if (h2.length !== new Set(h2.map((h) => h.toLowerCase())).size) problems.push("duplicate H2 headings");
  const ph = PLACEHOLDER_RE.exec(body) || PLACEHOLDER_RE.exec(d.excerpt);
  if (ph) problems.push(`placeholder or AI-chatter text "${ph[0]}"`);
  const fluff = (body.match(FLUFF_RE) || []).length;
  if (fluff) problems.push(`fluff phrases (${fluff})`);
  const stat = STAT_RE.exec(prose);
  if (stat && !sents.some((s) => s.includes(stat[0]) && EXAMPLE_RE.test(s))) problems.push(`unsourced statistic pattern "${stat[0]}"`);
  if (YEAR_RE.test(prose)) problems.push(`mentions a year: ${(YEAR_RE.exec(prose) || [""])[0]}`);
  const money = sents.filter((s) => MONEY_RE.test(s) && !EXAMPLE_RE.test(s));
  if (money.length) problems.push(`remove this price/rupee amount (only "Suppose…" examples may use one): "${money[0].slice(0, 90)}"`);
  if (SUPERLATIVE_RE.test(prose)) problems.push(`remove the superlative "${(SUPERLATIVE_RE.exec(prose) || [""])[0]}"`);
  if (/news\.ebenezerdigital|\/blog\/news/i.test(body)) problems.push("links to news");
  if ((body.match(/[\u0900-\u0DFF\u0600-\u06FF\u4E00-\u9FFF]/g) || []).length) problems.push("non-Latin script in English article");
  if (/real[-\u2010\u2011 ]life (illustration|story|example|case)|true story/i.test(body)) problems.push('do not call examples "real-life"');
  if (/amazon\.|\/dp\/[A-Z0-9]{8,}/i.test(body)) problems.push("no Amazon links in the body (the site adds tagged links itself)");
  const freq = new Map<string, number>();
  for (const w of allW.map((x) => x.toLowerCase())) if (!STOP.has(w) && w.length > 3) freq.set(w, (freq.get(w) || 0) + 1);
  const top = Array.from(freq.entries()).sort((a, b) => b[1] - a[1])[0];
  const density = top ? top[1] / Math.max(1, allW.length) : 0;
  if (density > 0.035) problems.push(`keyword stuffing: "${top![0]}" is ${(density * 100).toFixed(1)}%`);
  if (avgSent > 22) problems.push(`sentences too long on average (${avgSent.toFixed(1)})`);
  if (longSent > 0.08) problems.push(`${(longSent * 100).toFixed(0)}% of sentences over 35 words`);
  if (longWords > 0.13) problems.push(`too many long words (${(longWords * 100).toFixed(0)}%)`);
  const links = Array.from(body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)).map((m) => m[1]);
  const own = links.filter((u) => u.startsWith(c.origin));
  if (own.length < 1) problems.push(`no internal ${c.siteName} link — add 2-3 natural inline links from the allowed list`);
  if (own.length > 6) problems.push(`too many internal links (${own.length})`);
  if (new Set(links).size !== links.length) problems.push("same link used twice");
  const exW = (d.excerpt.match(/\S+/g) || []).length;
  if (exW < 20 || exW > 65) problems.push(`excerpt length ${exW} words (20-65)`);
  if (d.seoDescription.length < 100 || d.seoDescription.length > 165) problems.push(`seoDescription ${d.seoDescription.length} chars (100-165)`);
  if (d.seoTitle.length < 20 || d.seoTitle.length > 70) problems.push(`seoTitle ${d.seoTitle.length} chars (20-70)`);
  // canonical uniqueness: body + excerpt vs every host blog, the journal and .com insights
  const mine = shingles(body);
  let maxSim = 0;
  let maxWith = "";
  for (const p of corpus) {
    if (!p.content) continue;
    const s = jaccard(mine, shingles(p.content));
    if (s > maxSim) {
      maxSim = s;
      maxWith = p.key;
    }
    if (p.excerpt && jaccard(keySet(p.excerpt), keySet(d.excerpt)) > 0.75) problems.push(`excerpt near-duplicates ${p.key}`);
    if (slugify(d.title) === p.slug) problems.push(`slug already used by ${p.key}`);
  }
  if (maxSim > 0.12) problems.push(`body too similar to ${maxWith} (${maxSim.toFixed(3)})`);
  return { ok: problems.length === 0, problems, stats: { words, h2: h2.length, faqQs, avgSent: Number(avgSent.toFixed(1)), ownLinks: own.length, maxSim: Number(maxSim.toFixed(3)), maxWith: maxWith || "-" } };
}

function fitSeo(d: string) {
  if (d.length <= 160) return d;
  const cut = d.slice(0, 160);
  const s = cut.lastIndexOf(". ");
  if (s >= 100) return cut.slice(0, s + 1);
  const w = cut.lastIndexOf(" ");
  return cut.slice(0, w > 100 ? w : 157).replace(/[,;:\-–—\s]+$/, "") + ".";
}
function normalizeDraft(raw: Partial<Draft>): Draft {
  return {
    title: String(raw.title || "").trim(),
    excerpt: String(raw.excerpt || "").trim(),
    seoTitle: String(raw.seoTitle || "").trim().slice(0, 70),
    seoDescription: fitSeo(String(raw.seoDescription || "").trim().replace(/"/g, "")),
    tags: (Array.isArray(raw.tags) ? raw.tags : []).map((t) => String(t).toLowerCase().trim()).filter(Boolean).slice(0, 6),
    body: normalizeArticleMarkdown(String(raw.body || "")),
  };
}
function sanitizeLinks(body: string, allowed: Set<string>) {
  const removed: string[] = [];
  const out = body.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) => {
    const clean = url.replace(/\/$/, "");
    if (allowed.has(clean)) return `[${label}](${clean})`;
    removed.push(url);
    return label;
  });
  return { body: out, removed };
}
async function deadLinks(body: string) {
  const bad: string[] = [];
  for (const u of Array.from(new Set(Array.from(body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)).map((m) => m[1])))) {
    try {
      const url = new URL(u);
      if (!/ebenezerdigital\.(com|net|info|store)$/.test(url.host)) continue;
      const r = await localGet(url.host, url.pathname || "/");
      if (r.status !== 200) bad.push(u);
    } catch {
      bad.push(u);
    }
  }
  return bad;
}
function ensureInternalLink(kind: SiteBlogKind, body: string, links: LinkOpt[]) {
  const c = SITE_BLOGS[kind];
  if (body.includes(`](${c.origin}`)) return body;
  const pick = links.slice(0, 2);
  if (!pick.length) return body;
  const line = `**Related on ${c.siteName}:** ${pick.map((l) => `[${l.label}](${l.url})`).join(" · ")}`;
  const at = body.search(/^##\s+(frequently asked|faq)/im);
  return at > 0 ? `${body.slice(0, at)}${line}\n\n${body.slice(at)}` : `${body}\n\n${line}`;
}

async function factReview(d: Draft): Promise<string[] | null> {
  try {
    const { text } = await ai(
      [
        { role: "system", content: "You are a strict fact-checker for a consumer technology guide for Indian readers. Reply with JSON only." },
        {
          role: "user",
          content: `Check this article. List ONLY concrete problems: (1) claims likely false or unverifiable, (2) invented app menus, settings, features, plan names or prices, (3) statistics, quotes or superlatives, (4) unsafe or misleading advice (money, tax, security), (5) confusing or repeated sentences. Ignore style. Every "fix" must remove the sentence or make it more general; never add new facts.
Return {"issues":[{"quote":"exact sentence","problem":"...","fix":"..."}]} (max 8) or {"issues":[]}.

TITLE: ${d.title}

${d.body}`,
        },
      ],
      { maxTokens: 2000, temperature: 0.1 }
    );
    const parsed = parseJson<{ issues?: { quote?: string; problem?: string; fix?: string }[] }>(text);
    return (parsed.issues || []).filter((i) => i && (i.quote || i.problem)).map((i) => `fact-check: "${String(i.quote || "").slice(0, 180)}" — ${i.problem || ""}${i.fix ? ` (fix: ${i.fix})` : ""}`);
  } catch (e) {
    if (e instanceof AllProvidersExhausted) throw e;
    log("  fact review unavailable:", (e as Error).message.slice(0, 120));
    return null;
  }
}

/* ------------------------------------------------------------------ cover image */
const PHOTO_QUERY_PROMPT = `You pick stock-photo search queries for an article cover. Return JSON {"queries":[{"q":"...","need":["..."]}]} with 3 queries, most specific first.
Each "q" is 2-4 plain English words describing a real photo that clearly shows the article's topic (people doing the task, the real objects involved), e.g. "calculator receipts shop".
"need" lists 2-4 single lowercase words that a matching photo's tags must contain (e.g. ["calculator","receipt","invoice"]).
No brand or product names, no abstract concepts, no words like "concept", "background" or "illustration".`;

async function coverFor(kind: SiteBlogKind, slug: string, d: Draft, category: string): Promise<Pick<SiteBlogPost, "coverImage" | "coverAlt" | "coverCaption">> {
  // 1) topic-matched Pixabay photo (relevance-checked), 2) optional AI scene, 3) designed cover (no coverImage).
  try {
    const px = await import("../lib/site-blog-pixabay");
    let queries: { q: string; need: string[]; min?: number }[] = [];
    try {
      const { text } = await ai(
        [
          { role: "system", content: PHOTO_QUERY_PROMPT },
          { role: "user", content: `Title: ${d.title}\nCategory: ${category}\nTags: ${d.tags.join(", ")}\nSummary: ${d.excerpt}` },
        ],
        { tier: "light", maxTokens: 300, temperature: 0.3 }
      );
      const parsed = parseJson<{ queries?: { q?: string; need?: string[] }[] }>(text);
      queries = (parsed.queries || [])
        .filter((x) => x?.q && Array.isArray(x.need) && x.need.length)
        .slice(0, 3)
        .map((x) => ({ q: String(x.q).slice(0, 60), need: x.need!.map((n) => String(n).toLowerCase()).slice(0, 4), min: x.need!.length >= 3 ? 2 : 1 }));
    } catch (e) {
      if (e instanceof AllProvidersExhausted) throw e;
      log("  cover queries unavailable:", (e as Error).message.slice(0, 120));
    }
    if (queries.length) {
      const e = await px.pixabayCoverFor(`site-blog-${kind}-${slug}`.slice(0, 80), queries, log);
      if (e) return { coverImage: px.blogCoverPath(e), coverAlt: d.title };
    }
  } catch (e) {
    if (e instanceof AllProvidersExhausted) throw e;
    log("  pixabay cover unavailable:", (e as Error).message.slice(0, 120));
  }
  if (process.env.SITE_BLOG_AI_COVERS === "1") {
    try {
      const covers = await import("../lib/site-blog-cover");
      const r = await covers.makeSiteBlogCover(kind, slug, d.title, category, null);
      if (r.coverImage) return r;
    } catch (e) {
      log("  cover illustration unavailable:", (e as Error).message.slice(0, 120));
    }
  }
  return {};
}

/* ------------------------------------------------------------------ write one */
type Result = { status: "published" | "draft" | "skipped" | "exhausted"; slug?: string; reason?: string };

async function writeOne(prisma: PrismaClient | null, kind: SiteBlogKind, fixedTopic?: Topic): Promise<Result> {
  const c = SITE_BLOGS[kind];
  const history = readJson<HistoryItem[]>(HISTORY_FILE, []);
  const corpus = await loadCorpus(prisma);
  log(`[${kind}] corpus ${corpus.length} posts (all host blogs + journal + insights)`);
  let topic: Topic | null;
  try {
    topic = fixedTopic && !topicProblem(fixedTopic.title, corpus, history) ? fixedTopic : await pickTopic(kind, corpus, history);
  } catch (e) {
    if (e instanceof AllProvidersExhausted) return { status: "exhausted", reason: e.message };
    throw e;
  }
  if (!topic) return { status: "skipped", reason: "no unique topic" };
  log(`[${kind}] topic: [${topic.category}] ${topic.title}`);
  const opts = await siteLinks(kind);
  const links = pickLinks(kind, `${topic.title} ${topic.keywords.join(" ")} ${topic.category}`, opts);
  const journal = relatedJournal(`${topic.title} ${topic.keywords.join(" ")}`, corpus);
  const allowed = new Set([...links.map((l) => l.url), ...journal.map((j) => j.url)].map((u) => u.replace(/\/$/, "")));
  const base: ChatMsg[] = [
    { role: "system", content: `You are a senior editor writing practical, accurate, plain-English guides for ${c.siteName}. You never invent facts. Reply with JSON only.` },
    { role: "user", content: draftPrompt(topic, links, journal) },
  ];
  let msgs = base;
  let draft: Draft | null = null;
  let g: Gate | null = null;
  let provider = "";
  let reviewed = false;
  try {
    for (let attempt = 1; attempt <= 5; attempt++) {
      const r = await ai(msgs);
      provider = r.provider;
      try {
        draft = normalizeDraft(parseJson<Partial<Draft>>(r.text));
      } catch (e) {
        log(`  attempt ${attempt}: bad JSON (${provider})`);
        msgs = [...base, { role: "user", content: "Your previous reply was not valid JSON. Return the complete article as one JSON object." }];
        continue;
      }
      const s = sanitizeLinks(draft.body, allowed);
      draft.body = s.body;
      if (s.removed.length) log(`  removed non-allowed links: ${s.removed.slice(0, 5).join(", ")}`);
      for (const u of await deadLinks(draft.body)) {
        draft.body = draft.body.replace(new RegExp(`\\[([^\\]]+)\\]\\(${u.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}\\)`, "g"), "$1");
        log(`  removed dead link ${u}`);
      }
      draft.body = ensureInternalLink(kind, draft.body, links);
      g = gate(kind, draft, corpus);
      log(`  attempt ${attempt} (${provider}): ${g.ok ? "PASS" : "FAIL"} ${JSON.stringify(g.stats)}${g.ok ? "" : " — " + g.problems.join("; ")}`);
      if (g.ok && !reviewed) {
        const issues = await factReview(draft);
        if (issues === null) {
          g = { ...g, ok: false, problems: ["fact review unavailable"] };
          break;
        }
        reviewed = true;
        if (issues.length) {
          log(`  fact review: ${issues.length} issue(s) → revise`);
          g = { ...g, ok: false, problems: issues };
        }
      }
      if (g.ok) break;
      msgs = [
        ...base,
        { role: "assistant", content: JSON.stringify(draft) },
        { role: "user", content: `Revise the article to fix ALL of these problems, keeping everything else:\n${g.problems.map((p) => `- ${p}`).join("\n")}\n${STRUCTURE_REPAIR_HINT}\nReturn the complete JSON object again.` },
      ];
    }
  } catch (e) {
    if (e instanceof AllProvidersExhausted) return { status: "exhausted", reason: e.message };
    throw e;
  }
  if (!draft) return { status: "skipped", reason: "no draft" };
  const slug = slugify(draft.title);
  const ok = Boolean(g?.ok && reviewed);
  let body = draft.body;
  if (ok && kind === "products") {
    // Tagged Amazon search link (real URL, no invented ASIN) next to our own best-of pages.
    const q = encodeURIComponent((topic.keywords[0] || topic.category).slice(0, 60));
    body = body.replace(/(\n##\s+(frequently asked|faq))/i, `\n\n**Compare prices:** browse current listings on [Amazon.in](https://www.amazon.in/s?k=${q}&tag=ebenezerdigit-21) (affiliate link), or our [${SITE_BLOGS.products.siteName} picks](${SITE_BLOGS.products.origin}).\n$1`);
  }
  const now = new Date().toISOString();
  const post: SiteBlogPost = {
    kind,
    slug,
    title: draft.title,
    excerpt: draft.excerpt,
    body,
    category: topic.category,
    tags: draft.tags,
    seoTitle: draft.seoTitle,
    seoDescription: draft.seoDescription,
    author: `${c.siteName} Editorial`,
    publishedAt: now,
    updatedAt: now,
    status: ok ? "published" : "draft",
    words: wordCount(body),
    provider,
    gate: { ...(g?.stats || {}), reviewed, problems: g?.problems.slice(0, 8) || [] },
    journal: journal.map((j) => ({ slug: j.slug, title: j.title })),
  };
  if (ok) Object.assign(post, await coverFor(kind, slug, draft, topic.category));
  if (DRY) console.log("\n----- DRY RUN ARTICLE -----\n" + JSON.stringify({ ...post, body: undefined }, null, 2) + "\n\n" + draft.body + "\n----- END -----\n");
  if (!DRY) {
    const file = ok ? siteBlogFile(kind, slug) : path.join(SITE_BLOG_DIR, "_drafts", kind, `${slug}.json`);
    writeJson(file, post);
    history.push({ at: now, kind, title: draft.title, slug, status: post.status, reason: topic.category });
    writeJson(HISTORY_FILE, history);
    if (ok) invalidateSitemaps(new URL(c.origin).host);
  }
  log(`[${kind}] ${post.status.toUpperCase()} ${slug} (${post.words} words, ${provider})`);
  return { status: post.status, slug, reason: ok ? undefined : g?.problems.slice(0, 3).join("; ") };
}

/* ------------------------------------------------------------------ queue */
type QueueItem = { id: string; kind: SiteBlogKind; status: "pending" | "done" | "failed"; attempts: number; createdAt: string; notBefore?: string; slug?: string; last?: string };
function nextUtcMidnight() {
  const d = new Date();
  d.setUTCHours(24, 5, 0, 0);
  return d.toISOString();
}
async function workQueue(prisma: PrismaClient | null, max: number, only?: SiteBlogKind[]) {
  let done = 0;
  for (let guard = 0; guard < 40 && done < max; guard++) {
    const q = readJson<QueueItem[]>(QUEUE_FILE, []);
    // round-robin: lowest seed number first so every host gets one article before any gets two
    const rank = (x: QueueItem) => Number(x.id.match(/-(\d+)$/)?.[1] || 0);
    const item = q
      .filter((x) => x.status === "pending" && (!only || only.includes(x.kind)) && (!x.notBefore || Date.parse(x.notBefore) <= Date.now()))
      .sort((a, b) => rank(a) - rank(b))[0];
    if (!item) break;
    if (buildLockHeld()) {
      log("build lock held — pausing queue");
      break;
    }
    const r = await writeOne(prisma, item.kind);
    const q2 = readJson<QueueItem[]>(QUEUE_FILE, []);
    const it = q2.find((x) => x.id === item.id)!;
    it.attempts += 1;
    it.last = `${r.status}${r.reason ? `: ${r.reason.slice(0, 200)}` : ""}`;
    if (r.status === "published") {
      it.status = "done";
      it.slug = r.slug;
      done++;
    } else if (r.status === "exhausted") {
      // free limits used up: retry automatically after the daily reset (cron --mode=queue)
      it.notBefore = new Date(Date.now() + 2 * 3600_000).toISOString();
      if (it.attempts >= 3) it.notBefore = nextUtcMidnight();
      writeJson(QUEUE_FILE, q2);
      log(`free AI limits exhausted — ${item.kind} item stays queued until ${it.notBefore}`);
      break;
    } else {
      if (it.attempts >= 6) it.status = "failed";
      else it.notBefore = new Date(Date.now() + 30 * 60_000).toISOString();
    }
    writeJson(QUEUE_FILE, q2);
  }
  return done;
}

/* ------------------------------------------------------------------ translation (ta/hi, like the journal) */
type Unit = { kind: "h2" | "h3" | "p" | "li-ol" | "li-ul" | "raw"; text: string };
function parseBlocks(md: string): Unit[][] {
  return md.split(/\n\n+/).map((b) => b.trim()).filter(Boolean).map((b) => {
    if (/^###\s/.test(b)) return [{ kind: "h3", text: b.replace(/^###\s+/, "") }];
    if (/^##\s/.test(b)) return [{ kind: "h2", text: b.replace(/^##\s+/, "") }];
    if (/^\|/.test(b)) return [{ kind: "raw", text: b }];
    const lines = b.split("\n").filter((l) => l.trim());
    if (lines.every((l) => /^\d+\.\s/.test(l.trim()))) return lines.map((l) => ({ kind: "li-ol" as const, text: l.trim().replace(/^\d+\.\s+/, "") }));
    if (lines.every((l) => /^[-*]\s/.test(l.trim()))) return lines.map((l) => ({ kind: "li-ul" as const, text: l.trim().replace(/^[-*]\s+/, "") }));
    return [{ kind: "p", text: b.replace(/\n/g, " ") }];
  });
}
const mdToHtml = (s: string) => s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>').replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
function htmlToMd(s: string): string | null {
  const out = s.replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, "[$2]($1)").replace(/<strong>([\s\S]*?)<\/strong>/g, "**$1**");
  return /<\/?[a-z][^>]*>/i.test(out) ? null : out;
}
async function translateMany(texts: string[], tgt: string) {
  const { translateTexts } = await import("../lib/translate");
  const out: string[] = [];
  const ok: boolean[] = [];
  for (let i = 0; i < texts.length; i += 10) {
    const slice = texts.slice(i, i + 10);
    const res = await translateTexts({ texts: slice.map(mdToHtml), src: "en", tgt, format: "html" });
    res.items.forEach((it, j) => {
      const back = it.fallback ? null : htmlToMd(it.text);
      const good = back !== null && !hasRepetitionLoop(back.replace(/\[[^\]]*\]\([^)]*\)/g, " "));
      out.push(good ? back! : slice[j]);
      ok.push(good);
    });
  }
  return { out, ok };
}
async function translatePost(prisma: PrismaClient, p: SiteBlogPost, locale: string) {
  const blocks = parseBlocks(p.body);
  const units = blocks.flat().filter((u) => u.kind !== "raw");
  const meta = await translateMany([p.title, p.excerpt, p.seoTitle || p.title, p.seoDescription || p.excerpt], locale);
  const b = await translateMany(units.map((u) => u.text), locale);
  const src = units.reduce((a, u) => a + u.text.length, 0);
  const good = units.reduce((a, u, i) => a + (b.ok[i] ? u.text.length : 0), 0);
  const coverage = good / Math.max(1, src);
  const publish = meta.ok[0] && coverage >= 0.9;
  let k = 0;
  const body = blocks
    .map((bl) =>
      bl
        .map((u, i) => {
          if (u.kind === "raw") return u.text;
          const t = b.out[k++];
          return u.kind === "h2" ? `## ${t}` : u.kind === "h3" ? `### ${t}` : u.kind === "li-ol" ? `${i + 1}. ${t}` : u.kind === "li-ul" ? `- ${t}` : t;
        })
        .join("\n")
    )
    .join("\n\n");
  const status = publish ? "published" : "draft";
  log(`  ${p.kind}:${p.slug} → ${locale}: ${status} coverage ${(coverage * 100).toFixed(1)}%`);
  if (DRY) return status;
  const key = siteBlogContentKey(p.kind, p.slug);
  const data = { slug: p.slug, title: meta.out[0], excerpt: meta.out[1], body, metaTitle: meta.out[2].slice(0, 300), metaDescription: meta.out[3].slice(0, 320), heroImage: p.coverImage || null, status, sourceLocale: "en", publishedAt: publish ? new Date() : null };
  await prisma.localizedContent.upsert({ where: { contentKey_locale: { contentKey: key, locale } }, create: { contentKey: key, locale, ...data }, update: data });
  const pub = readJson<Record<string, string[]>>(SITE_BLOG_TRANSLATIONS_FILE, {});
  const id = `${p.kind}:${p.slug}`;
  pub[id] = Array.from(new Set([...(pub[id] || []).filter((l) => l !== locale), ...(publish ? [locale] : [])]));
  writeJson(SITE_BLOG_TRANSLATIONS_FILE, pub);
  // file copy for apps without DB access (saas.ebenezerdigital.com billing app reads these)
  writeJson(path.join(SITE_BLOG_DIR, "_i18n", p.kind, `${p.slug}.${locale}.json`), { title: data.title, excerpt: data.excerpt, body: data.body, metaTitle: data.metaTitle, metaDescription: data.metaDescription, status });
  if (publish) invalidateSitemaps(new URL(SITE_BLOGS[p.kind].origin).host);
  return status;
}
async function translateMode(prisma: PrismaClient, kinds: SiteBlogKind[]) {
  const deadline = Date.now() + BUDGET_MIN * 60_000;
  const posts = kinds.flatMap((k) => {
    const dir = path.join(SITE_BLOG_DIR, k);
    return (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => f.endsWith(".json")).map((f) => readJson<SiteBlogPost | null>(path.join(dir, f), null)).filter((p): p is SiteBlogPost => Boolean(p && p.status === "published")).map((p) => ({ ...p, kind: k }));
  }).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  for (const p of posts) {
    const rows = await prisma.localizedContent.findMany({ where: { contentKey: siteBlogContentKey(p.kind, p.slug) }, select: { locale: true, status: true, updatedAt: true } });
    for (const loc of SITE_BLOG_LOCALES) {
      const r = rows.find((x) => x.locale === loc);
      const fresh = r && r.updatedAt.getTime() >= Date.parse(p.updatedAt);
      if (fresh && (r!.status === "published" || Date.now() - r!.updatedAt.getTime() < 24 * 3600_000)) continue;
      if (Date.now() > deadline) return log("translate: budget used");
      if (buildLockHeld()) return log("translate: build lock held — stopping");
      try {
        await translatePost(prisma, p, loc);
      } catch (e) {
        log(`  translate ${p.slug} ${loc} failed: ${(e as Error).message.slice(0, 120)}`);
      }
    }
  }
}

/* ------------------------------------------------------------------ main */
async function main() {
  const kinds = SITE === "all" ? SITE_BLOG_KINDS : (SITE.split(",").filter((k) => (SITE_BLOG_KINDS as string[]).includes(k)) as SiteBlogKind[]);
  if (!kinds.length) throw new Error(`unknown --site=${SITE}`);
  if (buildLockHeld() && MODE !== "seed") return log("~/.build.lock held — skipping this run");
  const prisma = process.env.DATABASE_URL ? new PrismaClient() : null;
  try {
    if (MODE === "translate") {
      if (!prisma) throw new Error("DATABASE_URL required for translations");
      await translateMode(prisma, kinds);
    } else if (MODE === "seed") {
      const q = readJson<QueueItem[]>(QUEUE_FILE, []);
      for (const k of kinds) {
        const have = q.filter((x) => x.kind === k && x.id.startsWith("seed-")).length;
        for (let i = have; i < COUNT; i++) q.push({ id: `seed-${k}-${i + 1}`, kind: k, status: "pending", attempts: 0, createdAt: new Date().toISOString() });
      }
      if (!DRY) writeJson(QUEUE_FILE, q);
      log(`queued seeds: ${q.filter((x) => x.status === "pending").map((x) => x.id).join(", ")}`);
      if (argv.includes("--enqueue-only")) return;
      // round-robin so every host gets its first article before any host gets its second
      const order = q.filter((x) => x.status === "pending").sort((a, b) => Number(a.id.split("-").pop()) - Number(b.id.split("-").pop()));
      for (const it of order) {
        const n = await workQueue(prisma, 1, [it.kind]);
        const left = readJson<QueueItem[]>(QUEUE_FILE, []).find((x) => x.id === it.id);
        if (left?.status === "pending" && left.notBefore && Date.parse(left.notBefore) > Date.now() && /exhausted/.test(left.last || "")) {
          log("stopping seed run: free limits exhausted; cron --mode=queue finishes the rest after the reset");
          break;
        }
        void n;
      }
    } else if (MODE === "queue") {
      await workQueue(prisma, MAX, SITE === "all" ? undefined : kinds);
    } else {
      // daily cadence: a pending queue item for this host first, else a fresh topic
      for (const k of kinds) {
        const pending = readJson<QueueItem[]>(QUEUE_FILE, []).some((x) => x.kind === k && x.status === "pending");
        if (pending) await workQueue(prisma, 1, [k]);
        else {
          const r = await writeOne(prisma, k);
          if (r.status === "exhausted" && !DRY) {
            const q = readJson<QueueItem[]>(QUEUE_FILE, []);
            q.push({ id: `daily-${k}-${crypto.randomBytes(3).toString("hex")}`, kind: k, status: "pending", attempts: 1, createdAt: new Date().toISOString(), notBefore: new Date(Date.now() + 2 * 3600_000).toISOString(), last: "exhausted" });
            writeJson(QUEUE_FILE, q);
            log(`[${k}] free limits exhausted — queued for the next window`);
          }
        }
      }
    }
  } finally {
    await prisma?.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
