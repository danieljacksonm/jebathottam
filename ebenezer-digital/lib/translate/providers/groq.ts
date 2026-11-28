/** Groq (GROQ_API_KEY) — fast LLM fallback, openai/gpt-oss-120b by default (llama-3.3-70b is not enabled on this account). */
import { makeLlmProvider } from "./llm";

export const groqProvider = makeLlmProvider({
  name: "groq",
  dailyRequests: 1000,
  url: "https://api.groq.com/openai/v1/chat/completions",
  keyEnv: "GROQ_API_KEY",
  modelEnv: "GROQ_TRANSLATE_MODEL",
  defaultModel: "openai/gpt-oss-120b",
  disabledEnv: "GROQ_TRANSLATE_DISABLED",
  // Free tier ~30 RPM / 6-12k TPM : pace ~1 call / 8 s, backoff on 429.
  minIntervalMs: Number(process.env.GROQ_MIN_INTERVAL_MS || 8000),
  maxPerCall: 15,
});
