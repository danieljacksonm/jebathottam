/**
 * Quality gate for user-facing AI copy: articles, translations, product copy, social captions.
 *
 *   const r = await aiQuality(messages, { kind: "translation", lang: "ta" });
 *
 * 1. Generate on the strong chain (with the shared editorial voice).
 * 2. Cheap local checks: AI clichés / hype words, wrong script for ta/hi/ml/te/kn, leftover preamble.
 * 3. An AI judge on a DIFFERENT provider scores accuracy, natural tone, cleanliness, language/script and
 *    instruction-following (0-10, invented facts cap accuracy at 3).
 * 4. Below the threshold (AI_QUALITY_THRESHOLD, default 7), regenerate once on the next strong model with the
 *    judge's notes, judge again and keep the better of the two.
 * Judge calls are short (max ~400 output tokens) and go through the same paced, cooldown-aware chain.
 * Never throws because the judge is unavailable: the draft is then returned unjudged (score null).
 */
import { aiComplete, type AiOptions, type ChatMsg } from "./ai-chain";
import { AI_CLICHES } from "./ai-editorial";
import { cooling, coolKey } from "./ai-cooldown";
import { fallbackSpecs, type FallbackSpec } from "./ai-writer-fallbacks";

export type QualityKind = "article" | "translation" | "product" | "caption";
export type Verdict = { score: number | null; accuracy?: number; tone?: number; clean?: number; language?: number; follows?: number; issues: string; judge?: string };
export type QualityResult = { text: string; provider: string; verdict: Verdict; regenerated: boolean; attempts: { provider: string; score: number | null }[] };

export const QUALITY_THRESHOLD = Number(process.env.AI_QUALITY_THRESHOLD || 7);

const SCRIPT: Record<string, RegExp> = { ta: /[\u0B80-\u0BFF]/g, hi: /[\u0900-\u097F]/g, mr: /[\u0900-\u097F]/g, ml: /[\u0D00-\u0D7F]/g, te: /[\u0C00-\u0C7F]/g, kn: /[\u0C80-\u0CFF]/g, bn: /[\u0980-\u09FF]/g };

/** Deterministic checks (no API call). Returns problems found. */
export function localChecks(text: string, lang = "en"): string[] {
  const out: string[] = [];
  const low = text.toLowerCase();
  const hits = AI_CLICHES.filter((w) => new RegExp(`\\b${w.replace(/[-']/g, ".")}`, "i").test(low));
  if (hits.length) out.push(`AI clichés: ${hits.join(", ")}`);
  if (/^(sure|certainly|here(?:'s| is| are)|of course)\b/i.test(text.trim())) out.push("preamble before the content");
  const re = SCRIPT[lang];
  if (re) {
    const letters = (text.match(/\p{L}/gu) || []).length || 1;
    const native = (text.match(re) || []).length;
    if (native / letters < 0.6) out.push(`wrong script: only ${Math.round((100 * native) / letters)}% ${lang} script`);
  }
  return out;
}

const JUDGE_PROMPT = `You are a strict editorial quality judge for Ebenezer Digital, a web studio in Madurai, India.
Score the OUTPUT for the TASK from 0 to 10 on each criterion:
- accuracy: faithful to the source/facts given; nothing invented (any invented statistic, price, date, name, feature or claim caps accuracy at 3)
- tone: natural, professional human voice; plain Indian English where the output is English
- clean: no hype or AI clichés (delve, unleash, unlock, elevate, seamless, game-changer, etc.), no preamble or notes
- language: correct target language and script, fluent and idiomatic (wrong language or script caps this at 2); brand names in Latin script
- follows: length, format and other instructions
Reply with JSON only: {"accuracy":n,"tone":n,"clean":n,"language":n,"follows":n,"score":n,"issues":"one short sentence"} where score is the average of the five.`;

/** Judge candidates: fast, strong, generous free limits. The one sharing the generator's provider is skipped. */
const DEFAULT_JUDGES = "groq:openai/gpt-oss-120b,cloudflare:@cf/meta/llama-3.3-70b-instruct-fp8-fast,nvidia:google/gemma-4-31b-it,openrouter:nvidia/nemotron-3-ultra-550b-a55b:free,gemini:gemini-3.1-flash-lite";
// The judge reuses the ranked-chain builder with its own list (AI_JUDGE_STRONG_CHAIN overrides).
function judgePool(): FallbackSpec[] {
  const prev = process.env.AI_JUDGE_STRONG_CHAIN;
  if (!prev) process.env.AI_JUDGE_STRONG_CHAIN = DEFAULT_JUDGES;
  return fallbackSpecs("AI_JUDGE", "strong");
}
function judgeSpecs(generator: string): FallbackSpec[] {
  const genKind = generator.split(":")[0];
  const wanted = (process.env.AI_JUDGE_STRONG_CHAIN || DEFAULT_JUDGES).split(",").map((s) => s.trim());
  const all = judgePool();
  return wanted
    .flatMap((w) => all.filter((f) => f.name === w || f.name.startsWith(`${w}#`)))
    .filter((f) => f.name.split(":")[0] !== genKind && !cooling(coolKey(f.url, f.model, f.key)));
}

function parseVerdict(t: string): Verdict | null {
  const m = t.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const d = JSON.parse(m[0]) as Record<string, unknown>;
    const parts = ["accuracy", "tone", "clean", "language", "follows"].map((k) => Number(d[k])).filter((n) => Number.isFinite(n));
    const score = parts.length === 5 ? Math.min(...[parts.reduce((a, b) => a + b, 0) / 5, Number(d.score) || 10]) : Number(d.score);
    if (!Number.isFinite(score)) return null;
    return { score: Math.round(score * 10) / 10, accuracy: parts[0], tone: parts[1], clean: parts[2], language: parts[3], follows: parts[4], issues: String(d.issues || "") };
  } catch {
    return null;
  }
}

/** Score an output with a judge on a different provider than `generator` ("kind:model"). */
export async function judgeOutput(task: string, output: string, generator: string, lang = "en"): Promise<Verdict> {
  const local = localChecks(output, lang);
  const specs = judgeSpecs(generator);
  if (!specs.length) return { score: null, issues: local.join("; ") || "no judge available" };
  const msgs: ChatMsg[] = [
    { role: "system", content: JUDGE_PROMPT },
    { role: "user", content: `TASK:\n${task.slice(0, 6000)}\n\nOUTPUT:\n${output.slice(0, 9000)}` },
  ];
  // Restrict the chain to the judge models (exclude everything else by name).
  const names = specs.map((s) => s.name);
  const exclude = judgePool().map((f) => f.name).filter((n) => !names.includes(n));
  try {
    const r = await aiComplete(msgs, { tier: "strong", prefix: "AI_JUDGE", json: true, temperature: 0, maxTokens: 1200, exclude });
    const v = parseVerdict(r.text);
    if (!v) return { score: null, issues: "judge reply unparsable", judge: r.provider };
    // Local hard failures pull the score down even if the judge missed them.
    if (local.some((x) => x.startsWith("wrong script"))) v.score = Math.min(v.score ?? 0, 3);
    else if (local.length) v.score = Math.max(0, (v.score ?? 0) - 1);
    v.issues = [v.issues, ...local].filter(Boolean).join("; ");
    v.judge = r.provider;
    return v;
  } catch (e) {
    return { score: null, issues: `judge failed: ${(e as Error).message.slice(0, 80)}` };
  }
}

const baseName = (p: string) => p.replace(/#\d+$/, "");

/** Generate with the strong chain, judge on another provider, regenerate once on the next strong model if below threshold. */
export async function aiQuality(msgs: ChatMsg[], o: AiOptions & { kind: QualityKind; lang?: string; threshold?: number } = { kind: "article" }): Promise<QualityResult> {
  const threshold = o.threshold ?? QUALITY_THRESHOLD;
  const task = msgs.filter((m) => m.role === "user").map((m) => m.content).join("\n\n");
  const opts: AiOptions = { tier: "strong", editorial: true, ...o };
  const first = await aiComplete(msgs, opts);
  const v1 = await judgeOutput(task, first.text, first.provider, o.lang);
  const attempts = [{ provider: first.provider, score: v1.score }];
  if (v1.score === null || v1.score >= threshold) return { ...first, verdict: v1, regenerated: false, attempts };
  let second: { text: string; provider: string };
  try {
    second = await aiComplete(
      [...msgs, { role: "assistant", content: first.text }, { role: "user", content: `An editor rejected this (${v1.score}/10): ${v1.issues}\nRewrite it from scratch following every instruction. Use only the facts given. Output only the final text.` }],
      { ...opts, exclude: [...(o.exclude || []), baseName(first.provider)] }
    );
  } catch {
    return { ...first, verdict: v1, regenerated: false, attempts };
  }
  const v2 = await judgeOutput(task, second.text, second.provider, o.lang);
  attempts.push({ provider: second.provider, score: v2.score });
  const best = (v2.score ?? -1) >= (v1.score ?? -1) ? { ...second, verdict: v2 } : { ...first, verdict: v1 };
  return { ...best, regenerated: true, attempts };
}
