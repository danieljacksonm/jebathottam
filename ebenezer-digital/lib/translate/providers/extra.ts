/**
 * Optional OpenAI-compatible LLM translators. Each one is enabled automatically when its key
 * exists in .env (numbered keys KEY_2.. rotate) and skipped silently otherwise.
 */
import { makeLlmProvider } from "./llm";

export const cerebrasProvider = makeLlmProvider({
  name: "cerebras",
  url: "https://api.cerebras.ai/v1/chat/completions",
  keyEnv: "CEREBRAS_API_KEY",
  modelEnv: "CEREBRAS_TRANSLATE_MODEL",
  defaultModel: "gpt-oss-120b",
  disabledEnv: "CEREBRAS_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.CEREBRAS_MIN_INTERVAL_MS || 3000),
  maxPerCall: 20,
  dailyRequests: 14400,
});
export const sambanovaProvider = makeLlmProvider({
  name: "sambanova",
  url: "https://api.sambanova.ai/v1/chat/completions",
  keyEnv: "SAMBANOVA_API_KEY",
  modelEnv: "SAMBANOVA_TRANSLATE_MODEL",
  defaultModel: "Meta-Llama-3.3-70B-Instruct",
  disabledEnv: "SAMBANOVA_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.SAMBANOVA_MIN_INTERVAL_MS || 6000),
  maxPerCall: 15,
  jsonMode: false,
});
export const mistralProvider = makeLlmProvider({
  name: "mistral",
  url: "https://api.mistral.ai/v1/chat/completions",
  keyEnv: "MISTRAL_API_KEY",
  modelEnv: "MISTRAL_TRANSLATE_MODEL",
  defaultModel: "mistral-medium-latest",
  disabledEnv: "MISTRAL_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.MISTRAL_MIN_INTERVAL_MS || 2000),
  maxPerCall: 25,
});
export const cloudflareProvider = makeLlmProvider({
  name: "cloudflare",
  url: "",
  urlFn: () => `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID?.trim()}/ai/v1/chat/completions`,
  requireEnv: "CLOUDFLARE_ACCOUNT_ID",
  keyEnv: "CLOUDFLARE_AI_TOKEN",
  modelEnv: "CLOUDFLARE_TRANSLATE_MODEL",
  defaultModel: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  disabledEnv: "CLOUDFLARE_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.CLOUDFLARE_MIN_INTERVAL_MS || 4000),
  maxPerCall: 15,
  jsonMode: false,
  dailyRequests: Number(process.env.CLOUDFLARE_DAILY_REQUESTS || 120), // ~10k free neurons/day on llama-3.3-70b fp8 ≈ 120 batched calls
});
export const githubModelsProvider = makeLlmProvider({
  name: "github",
  url: "https://models.github.ai/inference/chat/completions",
  keyEnv: "GITHUB_MODELS_TOKEN",
  modelEnv: "GITHUB_TRANSLATE_MODEL",
  defaultModel: "openai/gpt-4.1",
  disabledEnv: "GITHUB_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.GITHUB_MIN_INTERVAL_MS || 8000),
  maxPerCall: 20,
  dailyRequests: 50,
});
// NOTE: GitHub Models was retired by GitHub on 2026-07-30; kept env-gated in case access returns (no token = skipped).
/** NVIDIA NIM (build.nvidia.com free trial credits). 402 "credits expired" trips a 1h cooldown per key. */
export const nvidiaProvider = makeLlmProvider({
  name: "nvidia",
  url: "https://integrate.api.nvidia.com/v1/chat/completions",
  keyEnv: "NVIDIA_API_KEY",
  modelEnv: "NVIDIA_TRANSLATE_MODEL",
  defaultModel: "google/gemma-4-31b-it", // older NIM models return 410
  disabledEnv: "NVIDIA_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.NVIDIA_MIN_INTERVAL_MS || 3000), // free tier ~40 req/min
  maxPerCall: 15,
  jsonMode: false,
});
/** Hugging Face Inference Providers router (small monthly free credits per account). */
export const huggingfaceProvider = makeLlmProvider({
  name: "huggingface",
  url: "https://router.huggingface.co/v1/chat/completions",
  keyEnv: "HF_TOKEN",
  modelEnv: "HF_TRANSLATE_MODEL",
  defaultModel: "openai/gpt-oss-120b:fastest",
  disabledEnv: "HF_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.HF_MIN_INTERVAL_MS || 6000),
  maxPerCall: 15,
  jsonMode: false,
  dailyRequests: Number(process.env.HUGGINGFACE_DAILY_REQUESTS || 30), // credits are tiny: spread them over the day
});
export const EXTRA_LLM_PROVIDERS = [cerebrasProvider, mistralProvider, githubModelsProvider, nvidiaProvider, sambanovaProvider, cloudflareProvider, huggingfaceProvider];
export const EXTRA_LLM_NAMES = ["cerebras", "mistral", "github", "nvidia", "sambanova", "cloudflare", "huggingface"] as const;
