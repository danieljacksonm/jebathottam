/**
 * Shared OpenAI-compatible LLM translation (Gemini, OpenRouter, Groq).
 * Professional website-translation prompt, JSON in/out, token placeholders preserved,
 * per-provider pacing and exponential backoff on 429/5xx (honours Retry-After).
 */
import fs from "fs";
import type { TranslationProvider } from "../types";

export type LlmConfig = {
  name: "gemini" | "gemini-lite" | "cohere" | "openrouter" | "groq" | "cerebras" | "sambanova" | "mistral" | "cloudflare" | "github" | "huggingface" | "nvidia";
  /** Optional: build the URL at call time (e.g. Cloudflare needs the account id). */
  urlFn?: () => string;
  /** Optional extra env var that must be set for the provider to be enabled. */
  requireEnv?: string;
  /** Free-tier requests/day per key; calls are spread evenly over 24h (env <NAME>_DAILY_REQUESTS overrides, 0 = off). */
  dailyRequests?: number;
  url: string;
  keyEnv: string;
  modelEnv: string;
  defaultModel: string;
  disabledEnv: string;
  /** Minimum ms between calls (rate limit pacing). */
  minIntervalMs: number;
  maxPerCall: number;
  extraHeaders?: Record<string, string>;
  jsonMode?: boolean;
};

const NAMES: Record<string, string> = {
  ta: "Tamil", hi: "Hindi", ml: "Malayalam", te: "Telugu", kn: "Kannada", ar: "Modern Standard Arabic",
  fr: "French (France)", de: "German (Germany)", es: "Spanish (neutral international)", ja: "Japanese", ko: "Korean",
  tr: "Turkish", en: "English", pt: "Portuguese", zh: "Simplified Chinese",
};
export function langName(code: string): string {
  if (NAMES[code]) return NAMES[code];
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) || code;
  } catch {
    return code;
  }
}

export function systemPrompt(src: string, tgt: string, n: number, polish = false): string {
  const T = langName(tgt);
  return [
    `You are a senior professional translator and copywriter localizing a premium web-development and digital-services company website (Ebenezer Digital) and a travel agency website from ${langName(src)} into ${T}.`,
    polish
      ? `Each item gives the English source ("src") and a machine draft ("draft"). Return a polished ${T} version: correct meaning, fluent, natural, idiomatic, as a native professional copywriter would write it. Keep the draft only where it is already excellent.`
      : `Translate every string with the meaning, tone and register a native ${T} professional copywriter would use: natural, fluent, concise, warm but businesslike. Never translate word-for-word; avoid awkward literal phrasing.`,
    `Strict rules:`,
    `- Tokens like [0], [1], [2] are placeholders (brand names, URLs, HTML tags, variables). Copy every token exactly, the same number of times; move it only if ${T} word order requires.`,
    `- Keep brand and product names in Latin script (Ebenezer Digital, Canaan, WhatsApp, Next.js, Google, etc.). Keep common tech terms (SEO, DNS, SSL, API) as is when that is standard in ${T}.`,
    `- Preserve Markdown structure: leading "## ", "- ", "1. ", "**" and line breaks.`,
    `- Keep numbers, prices, units, emojis and arrows (→) unchanged.`,
    `- Write in the native ${T} script${tgt === "ar" ? " (right-to-left Arabic script, Arabic punctuation like ، and ؟)" : ""}. Use the formal/polite register customary for business websites${tgt === "de" ? " (Sie)" : tgt === "fr" ? " (vous)" : tgt === "es" ? " (usted where a form of address is needed)" : ""}.`,
    `- Short UI labels (buttons, menus) must stay short UI labels.`,
    `- Never add, drop or embellish information: no new claims, numbers or adjectives that are not in the source, and no hype words. Plain, professional wording a careful human editor in India would publish.`,
    `- Output only translations: no notes, no quotes around them, no explanations.`,
    `Reply with JSON only: {"translations": ["..."]} with exactly ${n} strings in the same order.`,
  ].join("\n");
}

const lastCall: Record<string, number> = {};
const cooldown: Record<string, number> = {};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function cooldownFile(name: string) {
  return `/tmp/${name}-mt-cooldown-until`;
}
function coolingDown(name: string): boolean {
  let until = cooldown[name] || 0;
  try {
    until = Math.max(until, Number(fs.readFileSync(cooldownFile(name), "utf8").trim()) || 0);
  } catch {
    /* none */
  }
  return Date.now() < until;
}
function tripCooldown(name: string, ms: number) {
  cooldown[name] = Date.now() + ms;
  try {
    fs.writeFileSync(cooldownFile(name), String(cooldown[name]));
  } catch {
    /* best effort */
  }
}


/** All keys for a provider: KEY, KEY_2..KEY_9 and KEY_1..KEY_9 (numbered keys rotate). Never logged. */
export function keysFor(base: string): string[] {
  const out: string[] = [];
  for (const k of [base, ...Array.from({ length: 9 }, (_, i) => `${base}_${i + 1}`), ...Array.from({ length: 9 }, (_, i) => `${base}${i + 1}`)]) {
    const v = process.env[k]?.trim();
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}
const slotName = (name: string, i: number) => (i === 0 ? name : `${name}-k${i + 1}`);
function lastCallFile(name: string) {
  return `/tmp/${name}-mt-last-call`;
}
function readLast(name: string): number {
  let t = lastCall[name] || 0;
  try {
    t = Math.max(t, Number(fs.readFileSync(lastCallFile(name), "utf8").trim()) || 0);
  } catch {
    /* none */
  }
  return t;
}
function writeLast(name: string, t: number) {
  lastCall[name] = t;
  try {
    fs.writeFileSync(lastCallFile(name), String(t));
  } catch {
    /* best effort */
  }
}
/** Even pacing across the day: with N free requests/day per key, one call per 24h/N per key. */
function paceMs(cfg: LlmConfig): number {
  const env = process.env[`${cfg.name.toUpperCase().replace(/-/g, "_")}_DAILY_REQUESTS`];
  const perDay = env !== undefined && env !== "" ? Number(env) : cfg.dailyRequests || 0;
  return Math.max(cfg.minIntervalMs, perDay > 0 ? Math.floor(86_400_000 / perDay) : 0);
}
/** Longest we will sleep for a pacing slot; beyond that the provider is skipped and the chain moves on. */
const MAX_PACE_WAIT = Number(process.env.LLM_MAX_PACE_WAIT_MS || 5_000);

function parseItems(content: string, n: number): string[] {
  let txt = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const a = txt.indexOf("{");
  const b = txt.lastIndexOf("}");
  if (a >= 0 && b > a) txt = txt.slice(a, b + 1);
  const parsed = JSON.parse(txt) as { translations?: unknown };
  if (!Array.isArray(parsed.translations) || parsed.translations.length !== n) throw new Error("wrong item count");
  return parsed.translations.map((t) => String(t ?? ""));
}

export async function llmCall(cfg: LlmConfig, system: string, user: unknown, n: number): Promise<string[]> {
  const keys = keysFor(cfg.keyEnv);
  if (!keys.length) throw new Error(`${cfg.keyEnv} not set`);
  const errs: string[] = [];
  // Rotate across numbered keys: each key has its own cooldown + pacing slot.
  for (let ki = 0; ki < keys.length; ki++) {
    const slot = slotName(cfg.name, ki);
    if (coolingDown(slot)) {
      errs.push(`${slot} cooling down`);
      continue;
    }
    const wait = readLast(slot) + paceMs(cfg) - Date.now();
    if (wait > MAX_PACE_WAIT) {
      errs.push(`${slot} paced`);
      continue;
    }
    try {
      return await llmCallKey(cfg, slot, keys[ki], system, user, n);
    } catch (e) {
      errs.push((e as Error).message);
    }
  }
  throw new Error(errs.join("; ") || `${cfg.name} unavailable`);
}

async function llmCallKey(cfg: LlmConfig, slot: string, key: string, system: string, user: unknown, n: number): Promise<string[]> {
  const model = process.env[cfg.modelEnv] || cfg.defaultModel;
  const url = cfg.urlFn ? cfg.urlFn() : cfg.url;
  let delay = 4000;
  for (let attempt = 0; attempt < 6; attempt++) {
    if (coolingDown(slot)) throw new Error(`${slot} cooling down`);
    const wait = readLast(slot) + paceMs(cfg) - Date.now();
    if (wait > 0) await sleep(Math.min(wait, MAX_PACE_WAIT));
    writeLast(slot, Date.now());
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...(cfg.extraHeaders || {}) },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: Number(process.env.LLM_TRANSLATE_MAX_TOKENS || 8000),
          ...(cfg.jsonMode === false ? {} : { response_format: { type: "json_object" } }),
          messages: [
            { role: "system", content: system },
            { role: "user", content: JSON.stringify(user) },
          ],
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(180_000),
      });
    } catch (e) {
      if (attempt >= 2) throw e;
      await sleep(delay);
      delay *= 2;
      continue;
    }
    if (res.status === 429) {
      const body = await res.text().catch(() => "");
      // Daily / quota exhaustion: no point retrying this model today.
      if (/quota|per day|daily|RESOURCE_EXHAUSTED|insufficient/i.test(body)) {
        const m = /retry in (?:(\d+)h)?(?:(\d+)m)?/i.exec(body);
        const ms = m ? ((Number(m[1] || 0) * 60 + Number(m[2] || 0)) * 60_000) : 60 * 60_000;
        tripCooldown(slot, Math.max(ms, 15 * 60_000));
        throw new Error(`${slot} quota exhausted (cooldown)`);
      }
    }
    if (res.status === 429 || res.status >= 500) {
      const ra = Number(res.headers.get("retry-after"));
      const ms = Number.isFinite(ra) && ra > 0 ? ra * 1000 + 500 : delay;
      if (ms > 10 * 60_000 || attempt === 5) {
        tripCooldown(slot, Math.max(ms, 15 * 60_000));
        throw new Error(`${slot} HTTP ${res.status} (cooldown)`);
      }
      await sleep(ms);
      delay = Math.min(delay * 2, 120_000);
      continue;
    }
    if (!res.ok) {
      if (res.status === 402 || res.status === 401 || res.status === 403 || res.status === 404 || res.status === 410) tripCooldown(slot, 60 * 60_000);
      throw new Error(`${slot} HTTP ${res.status}`);
    }
    const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    try {
      return parseItems(j.choices?.[0]?.message?.content ?? "", n);
    } catch (e) {
      if (attempt >= 1) throw new Error(`${cfg.name} bad reply: ${(e as Error).message}`);
    }
  }
  throw new Error(`${cfg.name} retries exhausted`);
}

export function makeLlmProvider(cfg: LlmConfig): TranslationProvider & {
  polish(src: string[], drafts: string[], s: string, t: string): Promise<string[]>;
} {
  const enabled = () => {
    if (process.env[cfg.disabledEnv] === "1") return false;
    if (cfg.requireEnv && !process.env[cfg.requireEnv]?.trim()) return false;
    const keys = keysFor(cfg.keyEnv);
    return keys.some((_, i) => !coolingDown(slotName(cfg.name, i)));
  };
  return {
    name: cfg.name,
    supports: (src, tgt) => src !== tgt && enabled(),
    available: async () => enabled(),
    async translate(segments, src, tgt) {
      const out: string[] = [];
      for (let i = 0; i < segments.length; i += cfg.maxPerCall) {
        const chunk = segments.slice(i, i + cfg.maxPerCall);
        out.push(...(await llmCall(cfg, systemPrompt(src, tgt, chunk.length), { strings: chunk }, chunk.length)));
      }
      return out;
    },
    async polish(srcs, drafts, src, tgt) {
      const out: string[] = [];
      for (let i = 0; i < srcs.length; i += cfg.maxPerCall) {
        const items = srcs.slice(i, i + cfg.maxPerCall).map((s, k) => ({ src: s, draft: drafts[i + k] }));
        out.push(...(await llmCall(cfg, systemPrompt(src, tgt, items.length, true), { items }, items.length)));
      }
      return out;
    },
  };
}
