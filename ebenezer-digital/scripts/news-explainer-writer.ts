/**
 * Original news explainers for news.ebenezerdigital.info.
 *
 *   npx tsx scripts/news-explainer-writer.ts [--count=1] [--dry-run] [--slug=<summary-slug>]
 *
 * Picks the strongest / trending recent source summary (India first), reads that summary plus its
 * cited source page, and writes a 500-800 word explainer (why it matters, background, what next)
 * grounded ONLY in those facts. Gates before publishing:
 *   - lib/content-quality/article-structure.ts (lead answer, short paragraphs, headings, lists)
 *   - fact gate: every number and every quoted phrase must appear in the source material
 *   - a unique licensed image from the unique-images registry (never reused) — no image, no publish
 * Writing uses cloud APIs only (Groq → Gemini → OpenRouter → Cohere via lib/ai-writer-fallbacks.ts),
 * so it holds only its own lock. Translation into the 21 locales is done by the existing news
 * translate cron (scripts/translate-news-missing.ts picks explainers up first).
 */
import { invalidateSitemaps } from "../lib/sitemap-invalidate";
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
import { cloudFallbackSpecs } from "../lib/ai-writer-fallbacks";
import { cool, cooldownFor, coolKey, cooling } from "../lib/ai-cooldown";
import { judgeOutput, QUALITY_THRESHOLD } from "../lib/ai-quality";
import { assignUniqueImage, safeImageKey } from "../lib/content-quality/unique-images";
import { checkArticleStructure, normalizeArticleMarkdown } from "../lib/content-quality/article-structure";
import { loadExplainers, explainerFilePath, type NewsExplainer } from "../lib/news-explainers";

const EXPLAINER_DIR = path.dirname(explainerFilePath());
function saveExplainers(items: NewsExplainer[]) {
  writeJson(explainerFilePath(), { items });
}
import { slugifyNewsTitle, newsPublicUrl } from "../lib/news-url";

const MIN_WORDS = 500;
const MAX_WORDS = 850;
const ATTEMPTS_FILE = path.join(EXPLAINER_DIR, "attempts.json");
const LIVE_FILE = path.join(process.cwd(), "data", "live-news-cache.json");
const ARCHIVE_FILE = path.join(process.cwd(), "data", "news-sitemap-archive.json");
const DRY = process.argv.includes("--dry-run");
const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const log = (...m: unknown[]) => console.log(new Date().toISOString(), "[explainer]", ...m);

type Story = {
  slug: string;
  title: string;
  dek: string;
  body: string[];
  region: string;
  topic: string;
  location: string;
  sourceLabel: string;
  publishedAt: string;
  originalUrl?: string;
  origin?: string;
  featured?: boolean;
  breaking?: boolean;
};

function readJson<T>(f: string, d: T): T {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8")) as T;
  } catch {
    return d;
  }
}
function writeJson(f: string, v: unknown) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(v, null, 1));
  fs.renameSync(tmp, f);
}

/* ------------------------------------------------------------ candidates */
const STOP = new Set("the a an and or of to in on at for with from by as is are was were be has have had will its it this that after over into amid says said new not but about more than up out who what why how".split(" "));
const keyWords = (t: string) => Array.from(new Set((t.toLowerCase().match(/[a-z][a-z0-9]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w))));

function pool(): Story[] {
  const live = readJson<any>(LIVE_FILE, []);
  const liveItems: Story[] = Array.isArray(live) ? live : live.items || [];
  const arch = readJson<any>(ARCHIVE_FILE, []);
  const archItems: Story[] = Array.isArray(arch) ? arch : arch.items || Object.values(arch.bySlug || {});
  const since = Date.now() - 72 * 3600_000;
  const by = new Map<string, Story>();
  for (const s of [...archItems, ...liveItems]) {
    if (!s?.slug || !s.title || s.origin !== "live") continue;
    const t = Date.parse(s.publishedAt);
    if (!Number.isFinite(t) || t < since) continue;
    by.set(s.slug, s);
  }
  return Array.from(by.values());
}

function score(s: Story, all: Story[]): number {
  const kw = keyWords(s.title);
  let trend = 0;
  for (const o of all) {
    if (o.slug === s.slug) continue;
    const ok = keyWords(o.title);
    if (kw.filter((w) => ok.includes(w)).length >= 2) trend++;
  }
  const ageH = (Date.now() - Date.parse(s.publishedAt)) / 3600_000;
  let sc = Math.min(trend, 5) * 2 + Math.max(0, 6 - ageH / 6);
  if (s.region === "India" || /india|delhi|mumbai|chennai|bengaluru|kolkata|hyderabad/i.test(`${s.title} ${s.location}`)) sc += 5;
  if (/business|tech|science|climate/i.test(s.region)) sc += 1.5;
  if (s.featured) sc += 1.5;
  if (s.breaking) sc += 1.5;
  if (/sports/i.test(s.region) || /\b(live updates|horoscope|quiz|photos|watch|video|crossword)\b/i.test(s.title)) sc -= 6;
  const len = [s.dek, ...(s.body || [])].join(" ").length;
  sc += Math.min(3, len / 400);
  return sc;
}

/* ---------------------------------------------------------- source fetch */
function decode(s: string): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
async function fetchSource(url: string): Promise<string> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20_000);
  try {
    const r = await fetch(url, {
      signal: ctl.signal,
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; EbenezerNewsBot/1.0; +https://news.ebenezerdigital.info)", Accept: "text/html" },
    });
    if (!r.ok) return "";
    const html = (await r.text()).slice(0, 1_500_000);
    const desc = decode((html.match(/<meta[^>]+(?:property|name)=["'](?:og:description|description)["'][^>]+content=["']([^"']+)/i) || [])[1] || "");
    const paras = Array.from(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
      .map((m) => decode(m[1]))
      .filter((p) => p.length > 60 && !/cookie|subscribe|sign up|newsletter|copyright|all rights reserved|javascript/i.test(p));
    const text = [desc, ...Array.from(new Set(paras))].join("\n").slice(0, 7000);
    return text;
  } catch {
    return "";
  } finally {
    clearTimeout(t);
  }
}

/* -------------------------------------------------------------- AI calls */
type Chat = { role: "system" | "user" | "assistant"; content: string };
type Provider = { name: string; url: string; key: string; model: string; extra: Record<string, unknown> };
function providers(): Provider[] {
  const out: Provider[] = [];
  // Full ranked strong chain (Groq first by benchmark); NEWS_EXPLAINER_GROQ_MODELS etc. still override per provider.
  for (const f of cloudFallbackSpecs("NEWS_EXPLAINER")) out.push({ name: f.name, url: f.url, key: f.key, model: f.model, extra: f.url.includes("groq.com") && f.model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : f.extra });
  return out;
}
const dead = new Set<string>();
let lastCall = 0;
async function callOne(p: Provider, msgs: Chat[]): Promise<string> {
  const body: Record<string, unknown> = { model: p.model, messages: msgs, temperature: 0.5, max_tokens: 3500, response_format: { type: "json_object" }, ...p.extra };
  const ck = coolKey(p.url, p.model, p.key);
  if (cooling(ck)) throw new Error("skipped (cooling down)");
  for (let attempt = 0; attempt < 3; attempt++) {
    const gap = Date.now() - lastCall;
    if (gap < 8000) await new Promise((r) => setTimeout(r, 8000 - gap));
    lastCall = Date.now();
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 180_000);
    try {
      const res = await fetch(p.url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` }, body: JSON.stringify(body), signal: ctl.signal });
      if (res.status === 429 || res.status >= 500) {
        const txt = await res.text().catch(() => "");
        if (/per day|daily|quota/i.test(txt) || cooldownFor(res.status, txt) >= 3600_000) {
          cool(ck, 3 * 3600_000);
          throw new Error(`daily limit`);
        }
        if (attempt >= 1) {
          cool(ck, res.status >= 500 ? 10 * 60_000 : 2 * 60_000);
          throw new Error(`HTTP ${res.status} twice — cooling`);
        }
        const wait = Math.min(60, Math.max(5, Number(res.headers.get("retry-after")) || 15 * (attempt + 1)));
        await new Promise((r) => setTimeout(r, wait * 1000));
        continue;
      }
      if (res.status === 400 && body.response_format) {
        delete body.response_format;
        continue;
      }
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        const ms = cooldownFor(res.status, t);
        if (ms) cool(ck, ms);
        throw new Error(`HTTP ${res.status}: ${t.slice(0, 140)}`);
      }
      const d = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = d.choices?.[0]?.message?.content || "";
      if (!text.trim()) throw new Error("empty completion");
      return text;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("gave up after retries");
}
async function llm(msgs: Chat[], exclude: string[] = []): Promise<{ text: string; provider: string }> {
  const errs: string[] = [];
  for (const p of providers()) {
    if (dead.has(p.name) || exclude.includes(p.name)) continue;
    try {
      return { text: await callOne(p, msgs), provider: p.name };
    } catch (e) {
      const m = (e as Error).message.slice(0, 120);
      errs.push(`${p.name}: ${m}`);
      log(`  provider failed ${p.name}: ${m}`);
      if (/daily|HTTP 4(01|03|04)/.test(m)) dead.add(p.name);
    }
  }
  throw new Error(`no provider worked: ${errs.join(" | ")}`);
}
function parseJson<T>(t: string): T {
  const s = t.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  return JSON.parse(s.slice(a, b + 1)) as T;
}

/* ---------------------------------------------------------------- gates */
const normText = (s: string) => s.toLowerCase().replace(/[“”"‘’'`]/g, "").replace(/[^a-z0-9\u0900-\u0dff%.₹$ ]+/g, " ").replace(/\s+/g, " ");
function factProblems(md: string, facts: string): string[] {
  const out: string[] = [];
  const src = facts.replace(/,(?=\d{2,3}\b)/g, "");
  const srcNums = new Set((src.match(/\d+(?:\.\d+)?/g) || []).map((n) => String(Number(n))));
  const text = md
    .split("\n")
    .map((l) => l.replace(/^\s*\d+\.\s+/, "").replace(/^#{2,3}\s+/, ""))
    .join("\n")
    .replace(/,(?=\d{2,3}\b)/g, "");
  const bad = Array.from(new Set((text.match(/\d+(?:\.\d+)?/g) || []).filter((n) => !srcNums.has(String(Number(n))))));
  if (bad.length) out.push(`these numbers are not in the source material — remove them or replace them with numbers that are: ${bad.slice(0, 12).join(", ")}`);
  const nsrc = normText(facts);
  const quotes = Array.from(md.matchAll(/[“"]([^”"]{12,400})[”"]/g)).map((m) => m[1]);
  const badQ = quotes.filter((q) => q.split(/\s+/).length >= 3 && !nsrc.includes(normText(q).trim()));
  if (badQ.length) out.push(`these quotes are not word-for-word in the source material — remove the quotation marks and paraphrase, or quote exactly: ${badQ.slice(0, 4).map((q) => `"${q.slice(0, 60)}"`).join("; ")}`);
  const vague = (md.match(/\b(thousands|millions|hundreds|dozens|lakhs|crores|scores) of\b/gi) || []).filter((w) => !nsrc.includes(w.toLowerCase().split(" ")[0]));
  if (vague.length) out.push(`do not estimate amounts ("${vague[0]}") that the source does not state`);
  if (/\b(I|we) (spoke|interviewed|asked)\b|told ebenezer|told this (paper|reporter)/i.test(md)) out.push("do not claim our own interviews or reporting");
  return out;
}
const wordCount = (s: string) => (s.replace(/[#*>`_]/g, " ").match(/\S+/g) || []).length;

/* ---------------------------------------------------------------- prompt */
const SYSTEM = `You are a senior explainer editor at Ebenezer News (India). You write ORIGINAL explainers that help readers understand a news story: what happened, why it matters, the background, and what happens next. You never invent facts.`;

function prompt(s: Story, facts: string): string {
  return `Write an explainer about this news story, in clear simple English for Indian readers.

FACT RULES (strict — the piece is rejected otherwise):
- Use ONLY facts found in the SOURCE MATERIAL below. Do not add names, dates, numbers, places, quotes or events that are not in it.
- Every number you write must appear in the source material. Do not convert, round or calculate new numbers.
- Quotes: only quote words that appear exactly in the source material; otherwise paraphrase without quotation marks. Attribute claims ("according to ${s.sourceLabel}", "officials said").
- Background and "what happens next" must come from the source material or be clearly general explanation of how such processes usually work (e.g. "Bills usually go to a committee before…"), never specific predictions or invented dates. Use "may", "could" for uncertain next steps.
- Do not claim Ebenezer did its own reporting. No opinion, no political side-taking.

WHAT MAKES A GOOD EXPLAINER (this is not a recap):
- Spend at most 3 short paragraphs on what happened. Spend most of the piece on WHY it matters, the BACKGROUND (what the issue, institution or dispute is and how it got here) and WHAT HAPPENS NEXT.
- Background may use well-established general knowledge (what an institution is, how a legal or political process normally works) stated plainly, with no numbers, dates or names that are not in the source material.
- Pick the facts that matter; do not list every detail from the report.

STRUCTURE ("body" in Markdown, 600-780 words — count carefully):
- First paragraph begins exactly with "**Quick answer:**" and answers in 2-3 sentences what happened and why it matters.
- Then exactly 5 sections with specific "## " headings written for this story (never generic like "Introduction", "Background", "Conclusion" alone; at least 3 words each). In order: what happened; why it matters (for whom in India, if relevant); how we got here (background); what happens next; "## Key facts at a glance".
- Write 16-18 SHORT prose paragraphs in total (1-3 sentences, under 55 words each); every section has at least 2 paragraphs before or after its list. Separate every block with a blank line.
- Exactly two bullet lists ("- " one item per line, 4-6 full-phrase items each): one in "why it matters" (who is affected) and the key facts list.
- One numbered list ("1. " one per line, 3-5 items) in "what happens next" (what to watch).
- No FAQ, no "Summary" heading, no links, no bold except the Quick answer label, no emojis.

Return JSON: {"title": "natural explainer headline, max 85 chars, e.g. 'Why … matters', 'What … means for …' or '… explained' (never combine 'How/What/Why' with 'explained') — not the news headline", "dek": "one-sentence standfirst, max 200 chars", "imageQuery": "3-5 plain English words for a generic stock photo of the subject (no person names, e.g. 'indian parliament building')", "body": "..."}

NEWS STORY (published on our site):
Headline: ${s.title}
Region: ${s.region} · Location: ${s.location} · Source: ${s.sourceLabel} · Published: ${s.publishedAt}
Summary: ${[s.dek, ...(s.body || [])].filter((x, i, a) => a.indexOf(x) === i).join(" ")}

SOURCE MATERIAL:
${facts}`;
}

type Draft = { title: string; dek: string; imageQuery: string; body: string };

/** Markdown → explainer blocks (heading / list item / paragraph per entry, inline Markdown stripped). */
function toBlocks(md: string): string[] {
  const out: string[] = [];
  for (const blk of md.split(/\n\n+/)) {
    for (const raw of blk.split("\n")) {
      const l = raw.trim();
      if (!l) continue;
      const clean = (s: string) => s.replace(/\*\*Quick answer:\*\*\s*/i, "").replace(/\*\*|__/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/(^|\s)\*(\S[^*]*\S)\*/g, "$1$2").trim();
      out.push(clean(/^\*\s/.test(l) ? l.replace(/^\*\s/, "- ") : l));
    }
  }
  return out.filter(Boolean);
}

async function writeOne(s: Story): Promise<NewsExplainer | null> {
  log(`candidate: ${s.slug} (${s.region}, ${s.sourceLabel})`);
  const summary = [s.dek, ...(s.body || [])].join("\n");
  const page = s.originalUrl ? await fetchSource(s.originalUrl) : "";
  const facts = [`[Our summary] ${s.title}\n${summary}`, page ? `[${s.sourceLabel} original report]\n${page}` : ""].filter(Boolean).join("\n\n");
  if (facts.length < 900) {
    log(`  skip: not enough source material (${facts.length} chars) to explain without guessing`);
    return null;
  }
  const msgs: Chat[] = [
    { role: "system", content: SYSTEM },
    { role: "user", content: prompt(s, facts) },
  ];
  let draft: Draft | null = null;
  let provider = "";
  let problems: string[] = [];
  let judged = false;
  const skip: string[] = [];
  for (let round = 0; round < 4; round++) {
    const r = await llm(msgs, skip);
    provider = r.provider;
    try {
      draft = parseJson<Draft>(r.text);
    } catch {
      problems = ["reply was not valid JSON"];
      msgs.push({ role: "assistant", content: r.text.slice(0, 6000) }, { role: "user", content: "Return valid JSON only with keys title, dek, imageQuery, body." });
      continue;
    }
    draft.body = normalizeArticleMarkdown(String(draft.body || ""));
    const st = checkArticleStructure(draft.body, { minWords: MIN_WORDS, maxWords: MAX_WORDS });
    problems = [...st.problems, ...factProblems(`${draft.title}\n${draft.dek}\n${draft.body}`, facts)];
    const lists = draft.body.split(/\n\n+/).filter((b) => /^([-*]|\d+\.)\s/.test(b.trim()));
    const big = lists.filter((b) => b.trim().split("\n").length > 7).length;
    if (big) problems.push(`${big} list(s) have more than 7 items — keep 3-6 items, only the facts that matter`);
    if (/^(how|what|why)\b.*\bexplained\b/i.test(draft.title || "")) problems.push("headline reads awkwardly: drop the word 'explained' when it starts with How/What/Why");
    if (!draft.title || draft.title.length > 110) problems.push("title missing or longer than 90 characters");
    if (draft.title && draft.title.trim().toLowerCase() === s.title.trim().toLowerCase()) problems.push("title must differ from the news headline");
    log(`  round ${round + 1} via ${provider}: ${st.stats.words} words, ${problems.length ? problems.join(" / ") : "PASS"}`);
    // Editorial quality gate (judge on another provider); below threshold → one rewrite on the next strong model.
    if (!problems.length && !judged && process.env.NEWS_EXPLAINER_QUALITY_GATE !== "0") {
      judged = true;
      const v = await judgeOutput(`A news explainer grounded ONLY in this source material:\n${facts.slice(0, 3500)}`, `# ${draft.title}\n${draft.dek}\n\n${draft.body}`, provider);
      log(`  editorial judge (${v.judge || "none"}): ${v.score ?? "n/a"}/10${v.issues ? ` — ${v.issues.slice(0, 200)}` : ""}`);
      if (v.score !== null && v.score < QUALITY_THRESHOLD) {
        problems = [`editorial quality ${v.score}/10: ${v.issues}`];
        skip.push(provider);
      }
    }
    if (!problems.length) break;
    msgs.push(
      { role: "assistant", content: JSON.stringify(draft).slice(0, 9000) },
      { role: "user", content: `Fix these problems and return the full corrected JSON (same keys). Keep every fact grounded in the source material.\n- ${problems.join("\n- ")}` }
    );
  }
  if (!draft || problems.length) {
    log(`  rejected after repairs: ${problems.join(" / ")}`);
    return null;
  }
  const existing = loadExplainers();
  let slug = `${slugifyNewsTitle(draft.title, 70)}`;
  if (!/explain/.test(slug) && !/^(why|what|how|who)-/.test(slug)) slug = `${slug}-explained`;
  const archive = readJson<any>(ARCHIVE_FILE, {});
  const taken = new Set([...existing.map((e) => e.slug), ...pool().map((p) => p.slug), ...((archive.items || []) as { slug: string }[]).map((a) => a.slug)]);
  let n = 2;
  const base = slug;
  while (taken.has(slug)) slug = `${base}-${n++}`;

  const key = safeImageKey(`news-explainer-${slug}`);
  const img = DRY ? null : await assignUniqueImage(key, draft.imageQuery || draft.title, s.topic || s.region, { log, maxCandidates: 40 });
  if (!img && !DRY) {
    log("  no unique image found — not publishing (will retry later)");
    return null;
  }
  const now = new Date().toISOString();
  return {
    id: `explainer-${slug}`,
    slug,
    title: draft.title.trim(),
    dek: String(draft.dek || "").trim().slice(0, 240),
    body: toBlocks(draft.body),
    region: s.region,
    topic: s.topic || s.region,
    location: s.location || "Global",
    publishedAt: now,
    updatedAt: now,
    coverImage: img?.publicPath || "",
    imageCredit: img ? { provider: img.provider, creator: img.creator, pageUrl: img.pageUrl, license: img.license } : undefined,
    summarySlug: s.slug,
    summaryRegion: s.region,
    summaryTitle: s.title,
    sourceUrl: s.originalUrl,
    sourceLabel: s.sourceLabel,
    status: "published",
    provider,
  };
}

async function main() {
  loadProjectEnv();
  if (!providers().length) throw new Error("no AI key set");
  const count = Math.max(1, Math.min(5, Number(arg("count") || 1)));
  const attempts = readJson<Record<string, number>>(ATTEMPTS_FILE, {});
  const done = loadExplainers();
  const doneSummaries = new Set(done.map((e) => e.summarySlug));
  const recentKw = done.filter((e) => Date.now() - Date.parse(e.publishedAt) < 4 * 86400_000).map((e) => keyWords(e.summaryTitle));
  const all = pool();
  const forced = arg("slug");
  const sameStory = (t: string) => {
    const kw = keyWords(t);
    return recentKw.some((k) => kw.filter((w) => k.includes(w)).length >= Math.max(2, Math.min(3, Math.ceil(kw.length * 0.35))));
  };
  let cands = all
    .filter((s) => (forced ? s.slug === forced : true))
    .filter((s) => !doneSummaries.has(s.slug))
    .filter((s) => forced || Date.now() - (attempts[s.slug] || 0) > 24 * 3600_000)
    .filter((s) => forced || !sameStory(s.title))
    .map((s) => ({ s, sc: score(s, all) }))
    .sort((a, b) => b.sc - a.sc)
    .map((x) => x.s);
  log(`pool=${all.length} candidates=${cands.length} target=${count}${DRY ? " (dry run)" : ""}`);
  let made = 0;
  for (const s of cands.slice(0, count * 3)) {
    if (made >= count) break;
    if (!forced && sameStory(s.title)) continue; // covered earlier in this run
    attempts[s.slug] = Date.now();
    if (!DRY) writeJson(ATTEMPTS_FILE, attempts);
    let ex: NewsExplainer | null = null;
    try {
      ex = await writeOne(s);
    } catch (e) {
      log(`  error: ${(e as Error).message.slice(0, 300)}`);
      if (/no provider worked/.test((e as Error).message)) break;
    }
    if (!ex) continue;
    recentKw.push(keyWords(s.title));
    if (DRY) {
      log(`DRY RUN — would publish ${ex.slug}\n${ex.title}\n${ex.dek}\n${ex.body.join("\n")}`);
    } else {
      const fresh = loadExplainers();
      fresh.unshift(ex);
      saveExplainers(fresh);
      log(`published ${newsPublicUrl(ex.region, ex.slug)} (${wordCount(ex.body.join(" "))} words, ${ex.provider})`);
      invalidateSitemaps("news.ebenezerdigital.info");
    }
    made++;
  }
  log(`done: ${made} explainer(s)`);
}

main().catch((e) => {
  console.error("[explainer] failed:", (e as Error).message);
  process.exit(1);
});
