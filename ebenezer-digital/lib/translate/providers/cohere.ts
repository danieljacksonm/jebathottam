/** Cohere Command A Translate via the OpenAI-compatible endpoint (COHERE_API_KEY). */
import { makeLlmProvider } from "./llm";

export const cohereProvider = makeLlmProvider({
  name: "cohere",
  dailyRequests: 33,
  url: "https://api.cohere.ai/compatibility/v1/chat/completions",
  keyEnv: "COHERE_API_KEY",
  modelEnv: "COHERE_TRANSLATE_MODEL",
  defaultModel: "command-a-translate-08-2025",
  disabledEnv: "COHERE_TRANSLATE_DISABLED",
  // Trial keys: 20 RPM / 1000 calls per month.
  minIntervalMs: Number(process.env.COHERE_MIN_INTERVAL_MS || 3500),
  maxPerCall: 25,
});
