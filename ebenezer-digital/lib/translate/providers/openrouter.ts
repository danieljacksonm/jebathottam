/** OpenRouter (OPENROUTER_API_KEY) — second LLM in the chain. */
import { makeLlmProvider } from "./llm";

export const openrouterProvider = makeLlmProvider({
  name: "openrouter",
  dailyRequests: 50, // free tier: 50 free-model requests/day per key
  url: "https://openrouter.ai/api/v1/chat/completions",
  keyEnv: "OPENROUTER_API_KEY",
  modelEnv: "OPENROUTER_TRANSLATE_MODEL",
  defaultModel: "nvidia/nemotron-3-ultra-550b-a55b:free", // free-only: never default to a paid model
  disabledEnv: "OPENROUTER_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.OPENROUTER_MIN_INTERVAL_MS || 1500),
  maxPerCall: 25,
  extraHeaders: { "HTTP-Referer": "https://ebenezerdigital.com", "X-Title": "Ebenezer Digital translate" },
});
