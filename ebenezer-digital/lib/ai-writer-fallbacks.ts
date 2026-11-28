/**
 * Shared cloud fallback chain for the article writers (journal, .com insights, future explainers).
 * Strong chain: one ranked list across Groq, Gemini, NVIDIA, Cloudflare, OpenRouter (:free only), Cohere, SambaNova, HF
 * (see DEFAULT_STRONG_CHAIN). All are called through their OpenAI-compatible endpoints. Keys come from env; never log them.
 *
 * Override per writer with <PREFIX>_GEMINI_MODELS / _OPENROUTER_MODELS / _COHERE_MODELS
 * (comma lists; the old singular <PREFIX>_GEMINI_MODEL / _OPENROUTER_MODEL still work),
 * or for every writer with WRITER_GEMINI_MODELS / WRITER_OPENROUTER_MODELS / WRITER_COHERE_MODELS.
 */
// gemini-2.5-* is closed to this key ("no longer available to new users"); gemini-3-flash-preview has ~20 req/day free.
export const DEFAULT_GEMINI_MODELS = "gemini-3-flash-preview,gemini-3.1-flash-lite";
export const DEFAULT_OPENROUTER_MODELS = "nvidia/nemotron-3-ultra-550b-a55b:free,google/gemma-4-31b-it:free,nvidia/nemotron-3-super-120b-a12b:free"; // free models only
export const DEFAULT_COHERE_MODELS = "command-a-03-2025";

export type FallbackSpec = {
  name: string;
  envVar: string;
  url: string;
  key: string;
  model: string;
  extra: Record<string, unknown>;
};


/** KEY plus numbered KEY_2..KEY_9 / KEY2..KEY9 (deduplicated). Each extra key is another free daily quota. */
export function keysFor(base: string): { envVar: string; key: string }[] {
  const out: { envVar: string; key: string }[] = [];
  const names = [base, ...Array.from({ length: 9 }, (_, i) => `${base}_${i + 1}`), ...Array.from({ length: 9 }, (_, i) => `${base}${i + 1}`)];
  for (const n of names) {
    const v = process.env[n]?.trim();
    if (v && !out.some((o) => o.key === v)) out.push({ envVar: n, key: v });
  }
  return out;
}

/** def = strong models (articles/translation quality); light = fast/small models for short jobs. */
type Optional = { kind: string; base: string; url: () => string; def: string; light?: string; require?: string };
// Used automatically when the key exists in .env, skipped silently otherwise.
const OPTIONAL: Optional[] = [
  { kind: "CEREBRAS", base: "CEREBRAS_API_KEY", url: () => "https://api.cerebras.ai/v1/chat/completions", def: "gpt-oss-120b,qwen-3-235b-a22b-instruct-2507", light: "llama3.1-8b" },
  { kind: "MISTRAL", base: "MISTRAL_API_KEY", url: () => "https://api.mistral.ai/v1/chat/completions", def: "mistral-medium-latest", light: "mistral-small-latest" },
  { kind: "GITHUB", base: "GITHUB_MODELS_TOKEN", url: () => "https://models.github.ai/inference/chat/completions", def: "openai/gpt-4.1", light: "openai/gpt-4.1-mini" }, // GitHub retired Models on 2026-07-30; skipped unless a token is set
  // NVIDIA retired llama-3.3-70b / gpt-oss-120b / llama-3.1-8b (410). moonshotai/kimi-k3 works but takes ~67s: opt in via WRITER_NVIDIA_MODELS="google/gemma-4-31b-it,moonshotai/kimi-k3".
  { kind: "NVIDIA", base: "NVIDIA_API_KEY", url: () => "https://integrate.api.nvidia.com/v1/chat/completions", def: "google/gemma-4-31b-it", light: "google/gemma-4-31b-it" },
  { kind: "SAMBANOVA", base: "SAMBANOVA_API_KEY", url: () => "https://api.sambanova.ai/v1/chat/completions", def: "DeepSeek-V3.1,Meta-Llama-3.3-70B-Instruct", light: "gemma-4-31B-it" },
  {
    kind: "CLOUDFLARE",
    base: "CLOUDFLARE_AI_TOKEN",
    require: "CLOUDFLARE_ACCOUNT_ID",
    url: () => `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID?.trim()}/ai/v1/chat/completions`,
    def: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    light: "@cf/meta/llama-3.1-8b-instruct-fast",
  },
  // Hugging Face router: last because free credits are tiny ($0.10/mo or less); ":fastest" lets HF pick the provider.
  { kind: "HF", base: "HF_TOKEN", url: () => "https://router.huggingface.co/v1/chat/completions", def: "openai/gpt-oss-120b:fastest", light: "meta-llama/Llama-3.1-8B-Instruct:fastest" },
];

/** Built-in provider endpoints (always considered when their key is in .env). */
const CORE: Optional[] = [
  { kind: "GROQ", base: "GROQ_API_KEY", url: () => "https://api.groq.com/openai/v1/chat/completions", def: "openai/gpt-oss-120b" },
  { kind: "GEMINI", base: "GEMINI_API_KEY", url: () => "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", def: DEFAULT_GEMINI_MODELS },
  { kind: "OPENROUTER", base: "OPENROUTER_API_KEY", url: () => "https://openrouter.ai/api/v1/chat/completions", def: DEFAULT_OPENROUTER_MODELS },
  { kind: "COHERE", base: "COHERE_API_KEY", url: () => "https://api.cohere.com/compatibility/v1/chat/completions", def: DEFAULT_COHERE_MODELS },
];

/**
 * Strong chain, ranked by the 2026-10-13 benchmark (/workspace/ai-quality: article intro, EN→Tamil, EN→Hindi,
 * product caption, judged on a different provider) — quality first, then speed. "kind:model" entries.
 * Override with <PREFIX>_STRONG_CHAIN or WRITER_STRONG_CHAIN. A per-kind model override
 * (<PREFIX>_<KIND>_MODELS / WRITER_<KIND>_MODELS) replaces that kind's models at its first position.
 * Free models only: OpenRouter entries must end in ":free".
 */
export const DEFAULT_STRONG_CHAIN = [
  "gemini:gemini-3.1-flash-lite", // 9.8 avg, ~9s (503s under load → cooled 10 min, next model)
  "groq:qwen/qwen3.8-27b", // 9.7, 0.5s
  "cloudflare:@cf/meta/llama-3.3-70b-instruct-fp8-fast", // 9.7, 5s
  "nvidia:google/gemma-4-31b-it", // 9.55, 8s
  "gemini:gemini-3-flash-preview", // not measurable today (daily quota); ~20 req/day
  "openrouter:nvidia/nemotron-3-ultra-550b-a55b:free", // 9.4, 30s, 50 req/day
  "cloudflare:@cf/nvidia/nemotron-3-120b-a12b", // 9.6 but 44s
  "groq:openai/gpt-oss-120b", // 8.4: transliterates brand names in ta/hi
  "openrouter:nvidia/nemotron-3-super-120b-a12b:free",
  "openrouter:google/gemma-4-31b-it:free",
  "cohere:command-a-03-2025", // trial key currently 429
  "sambanova:DeepSeek-V3.1", // account 429
  "hf:openai/gpt-oss-120b:fastest", // 402 (no credit) → cooled
].join(",");

function extraFor(kind: string, model: string): Record<string, unknown> {
  if (kind === "GROQ" && model.startsWith("openai/gpt-oss")) return { reasoning_effort: "medium" };
  return {};
}

export function cloudFallbackSpecs(prefix: string): FallbackSpec[] {
  const out: FallbackSpec[] = [];
  const all = [...CORE, ...OPTIONAL];
  const chain = (process.env[`${prefix}_STRONG_CHAIN`] || process.env.WRITER_STRONG_CHAIN || DEFAULT_STRONG_CHAIN)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => ({ kind: s.slice(0, s.indexOf(":")).toUpperCase(), model: s.slice(s.indexOf(":") + 1) }));
  // Kinds not in the ranked list (e.g. a newly added Cerebras/Mistral key) go last with their defaults.
  for (const o of all) if (!chain.some((c) => c.kind === o.kind)) for (const m of o.def.split(",")) chain.push({ kind: o.kind, model: m.trim() });
  const overridden = new Set<string>();
  for (const c of chain) {
    const o = all.find((x) => x.kind === c.kind);
    if (!o || (o.require && !process.env[o.require]?.trim())) continue;
    const ks = o.kind === "GEMINI" ? [...keysFor("GEMINI_API_KEY"), ...keysFor("GOOGLE_API_KEY")].filter((k, i, a) => a.findIndex((x) => x.key === k.key) === i) : keysFor(o.base);
    if (!ks.length) continue;
    const env = process.env[`${prefix}_${o.kind}_MODELS`] || process.env[`${prefix}_${o.kind}_MODEL`] || process.env[`WRITER_${o.kind}_MODELS`];
    let list = [c.model];
    if (env) {
      if (overridden.has(o.kind)) continue;
      overridden.add(o.kind);
      list = env.split(",").map((s) => s.trim()).filter(Boolean);
    }
    for (const m of list) {
      if (o.kind === "OPENROUTER" && !m.endsWith(":free")) continue; // never a paid OpenRouter model
      // Model-major order: the model is tried on every key before the next model.
      ks.forEach((k, i) => {
        const name = `${o.kind.toLowerCase()}:${m}${i ? `#${i + 1}` : ""}`;
        if (!out.some((x) => x.name === name)) out.push({ name, envVar: k.envVar, url: o.url(), key: k.key, model: m, extra: extraFor(o.kind, m) });
      });
    }
  }
  return out;
}

/**
 * Light chain for short, low-stakes jobs (titles, tags, summaries, classification): fast/small models first,
 * so the strong models' daily quota is kept for articles and translation. Falls back to the strong chain last.
 * Override small models per kind with <PREFIX>_<KIND>_LIGHT_MODELS or WRITER_<KIND>_LIGHT_MODELS.
 */
export const DEFAULT_GEMINI_LIGHT_MODELS = "gemini-3.1-flash-lite";
export const DEFAULT_GROQ_LIGHT_MODELS = "openai/gpt-oss-20b";
export function lightFallbackSpecs(prefix: string): FallbackSpec[] {
  const out: FallbackSpec[] = [];
  const pick = (kind: string, def: string) =>
    (process.env[`${prefix}_${kind}_LIGHT_MODELS`] || process.env[`WRITER_${kind}_LIGHT_MODELS`] || def).split(",").map((s) => s.trim()).filter(Boolean);
  for (const m of pick("GROQ", DEFAULT_GROQ_LIGHT_MODELS))
    keysFor("GROQ_API_KEY").forEach((k, i) =>
      out.push({ name: `groq:${m}${i ? `#${i + 1}` : ""}`, envVar: k.envVar, url: "https://api.groq.com/openai/v1/chat/completions", key: k.key, model: m, extra: m.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {} })
    );
  const gemKeys = [...keysFor("GEMINI_API_KEY"), ...keysFor("GOOGLE_API_KEY")].filter((k, i, a) => a.findIndex((x) => x.key === k.key) === i);
  for (const m of pick("GEMINI", DEFAULT_GEMINI_LIGHT_MODELS))
    gemKeys.forEach((k, i) =>
      out.push({ name: `gemini:${m}${i ? `#${i + 1}` : ""}`, envVar: k.envVar, url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", key: k.key, model: m, extra: {} })
    );
  for (const o of OPTIONAL) {
    if (!o.light || (o.require && !process.env[o.require]?.trim())) continue;
    const ks = keysFor(o.base);
    for (const m of pick(o.kind, o.light))
      ks.forEach((k, i) => out.push({ name: `${o.kind.toLowerCase()}:${m}${i ? `#${i + 1}` : ""}`, envVar: k.envVar, url: o.url(), key: k.key, model: m, extra: {} }));
  }
  // Strong chain as the final cloud fallback (deduplicated by name).
  for (const f of cloudFallbackSpecs(prefix)) if (!out.some((x) => x.name === f.name)) out.push(f);
  return out;
}

/** tier "strong" = articles / translation quality, "light" = short fast jobs. */
export function fallbackSpecs(prefix: string, tier: "strong" | "light" = "strong"): FallbackSpec[] {
  return tier === "light" ? lightFallbackSpecs(prefix) : cloudFallbackSpecs(prefix);
}
