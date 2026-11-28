/** Google Gemini via its OpenAI-compatible endpoint (GEMINI_API_KEY). Primary for non-Indic + polishing. */
import { makeLlmProvider } from "./llm";

export const geminiProvider = makeLlmProvider({
  name: "gemini",
  dailyRequests: 20,
  url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  keyEnv: "GEMINI_API_KEY",
  modelEnv: "GEMINI_TRANSLATE_MODEL",
  defaultModel: "gemini-3-flash-preview",
  disabledEnv: "GEMINI_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.GEMINI_MIN_INTERVAL_MS || 4500),
  maxPerCall: 25,
});

/** Separate free-tier quota bucket: used when the main Gemini model is exhausted. */
export const geminiLiteProvider = makeLlmProvider({
  name: "gemini-lite",
  dailyRequests: 500,
  url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
  keyEnv: "GEMINI_API_KEY",
  modelEnv: "GEMINI_LITE_TRANSLATE_MODEL",
  defaultModel: "gemini-3.1-flash-lite",
  disabledEnv: "GEMINI_TRANSLATE_DISABLED",
  minIntervalMs: Number(process.env.GEMINI_MIN_INTERVAL_MS || 4500),
  maxPerCall: 25,
});
