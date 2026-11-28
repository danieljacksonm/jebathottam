/**
 * Eben AI chat providers: free cloud APIs first, local Ollama last.
 * Order: Groq → Gemini → OpenRouter (:free) → Cohere → Ollama.
 * Each provider streams plain text tokens. Keys come from env and are never logged.
 */
import type { ChatMessage } from "@/lib/ai";
import { OLLAMA_BASE_URL, OLLAMA_MODEL } from "@/lib/ai";

export type GenOpts = { maxTokens: number; temperature: number };
type Kind = "openai" | "gemini" | "cohere" | "ollama";
type Provider = {
  id: string;
  kind: Kind;
  /** Rough daily token budget for chat only (input+output, estimated). 0 = no cap. */
  dailyBudget: number;
  enabled: () => boolean;
  request: (messages: ChatMessage[], o: GenOpts, signal: AbortSignal) => Promise<Response>;
};

const env = (k: string) => process.env[k]?.trim() || "";
const list = (k: string, def: string) =>
  (process.env[k] || def)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

function openAiCompat(url: string, key: string, model: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return (messages: ChatMessage[], o: GenOpts, signal: AbortSignal) =>
    fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ model, messages, stream: true, temperature: o.temperature, max_tokens: o.maxTokens, ...extra }),
      signal,
    });
}

function buildProviders(): Provider[] {
  const out: Provider[] = [];
  // Groq: gpt-oss-20b first (writers mostly use 120b, so chat doesn't starve them), then Qwen.
  for (const m of list("CHAT_GROQ_MODELS", "openai/gpt-oss-20b")) {
    const extra = m.startsWith("openai/gpt-oss")
      ? { reasoning_effort: "low" }
      : m.startsWith("qwen/")
        ? { reasoning_format: "hidden" }
        : {};
    out.push({
      id: `groq:${m}`,
      kind: "openai",
      dailyBudget: Number(process.env.CHAT_GROQ_DAILY_TOKENS || 120_000),
      enabled: () => Boolean(env("GROQ_API_KEY")),
      request: (msgs, o, s) => openAiCompat("https://api.groq.com/openai/v1/chat/completions", env("GROQ_API_KEY"), m, extra)(msgs, o, s),
    });
  }
  for (const m of list("CHAT_GEMINI_MODELS", "gemini-2.5-flash-lite,gemini-flash-lite-latest")) {
    out.push({
      id: `gemini:${m}`,
      kind: "gemini",
      dailyBudget: 0,
      enabled: () => Boolean(env("GEMINI_API_KEY") || env("GOOGLE_API_KEY")),
      request: (msgs, o, signal) => {
        const system = msgs.filter((x) => x.role === "system").map((x) => x.content).join("\n\n");
        const contents = msgs
          .filter((x) => x.role !== "system")
          .map((x) => ({ role: x.role === "assistant" ? "model" : "user", parts: [{ text: x.content }] }));
        const gen: Record<string, unknown> = { temperature: o.temperature, maxOutputTokens: o.maxTokens };
        if (m.startsWith("gemini-2.5")) gen.thinkingConfig = { thinkingBudget: 0 };
        return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:streamGenerateContent?alt=sse`, {
          method: "POST",
          headers: { "x-goog-api-key": env("GEMINI_API_KEY") || env("GOOGLE_API_KEY"), "Content-Type": "application/json" },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: gen }),
          signal,
        });
      },
    });
  }
  for (const m of list("CHAT_OPENROUTER_MODELS", "google/gemma-4-31b-it:free,nvidia/nemotron-3-ultra-550b-a55b:free,nvidia/nemotron-3-super-120b-a12b:free")) {
    out.push({
      id: `openrouter:${m}`,
      kind: "openai",
      dailyBudget: 0,
      enabled: () => Boolean(env("OPENROUTER_API_KEY")),
      request: (msgs, o, s) =>
        openAiCompat("https://openrouter.ai/api/v1/chat/completions", env("OPENROUTER_API_KEY"), m, {}, {
          "HTTP-Referer": "https://ebenezerdigital.com",
          "X-Title": "Eben AI",
        })(msgs, o, s),
    });
  }
  for (const m of list("CHAT_COHERE_MODELS", "command-a-03-2025")) {
    out.push({
      id: `cohere:${m}`,
      kind: "cohere",
      dailyBudget: 0,
      enabled: () => Boolean(env("COHERE_API_KEY")),
      request: (msgs, o, signal) =>
        fetch("https://api.cohere.com/v2/chat", {
          method: "POST",
          headers: { Authorization: `Bearer ${env("COHERE_API_KEY")}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: m, messages: msgs, stream: true, temperature: o.temperature, max_tokens: o.maxTokens }),
          signal,
        }),
    });
  }
  if (process.env.CHAT_OLLAMA_DISABLED !== "1") {
    out.push({
      id: `ollama:${OLLAMA_MODEL}`,
      kind: "ollama",
      dailyBudget: 0,
      enabled: () => true,
      request: (msgs, o, signal) =>
        fetch(`${OLLAMA_BASE_URL}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: OLLAMA_MODEL,
            // Small local model: keep the prompt short.
            messages: msgs.map((x) => (x.role === "system" ? { ...x, content: x.content.slice(0, 5000) } : x)),
            stream: true,
            keep_alive: "10m",
            options: { temperature: o.temperature, num_predict: Math.min(o.maxTokens, 700), num_ctx: 4096, num_thread: 4 },
          }),
          signal,
        }),
    });
  }
  return out;
}

// ---- cooldowns + soft daily budgets (in memory, per PM2 process) ----
const cooldownUntil = new Map<string, number>();
const usage = new Map<string, { day: string; tokens: number }>();
const today = () => new Date().toISOString().slice(0, 10);

function cool(id: string, status: number, retryAfter: string | null) {
  let ms = 30_000;
  if (status === 429) ms = Math.min(15 * 60_000, Math.max(30_000, (Number(retryAfter) || 60) * 1000));
  else if (status === 401 || status === 403 || status === 404) ms = 30 * 60_000;
  else if (status === 0) ms = 20_000;
  cooldownUntil.set(id, Date.now() + ms);
}
function budgetLeft(p: Provider): boolean {
  if (!p.dailyBudget) return true;
  const u = usage.get(p.id);
  return !u || u.day !== today() || u.tokens < p.dailyBudget;
}
function addUsage(id: string, tokens: number) {
  const u = usage.get(id);
  if (!u || u.day !== today()) usage.set(id, { day: today(), tokens });
  else u.tokens += tokens;
}

// ---- stream parsing ----
async function* lines(res: Response): AsyncGenerator<string> {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) yield line;
    }
  }
  if (buf.trim()) yield buf.trim();
}

function tokenFrom(kind: Kind, line: string): string {
  let payload = line;
  if (kind !== "ollama") {
    if (!line.startsWith("data:")) return "";
    payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") return "";
  }
  let j: Record<string, any>;
  try {
    j = JSON.parse(payload);
  } catch {
    return "";
  }
  if (j.error) throw new Error(typeof j.error === "string" ? j.error : j.error.message || "provider error");
  if (kind === "openai") return j.choices?.[0]?.delta?.content || "";
  if (kind === "gemini") return (j.candidates?.[0]?.content?.parts || []).map((p: { text?: string; thought?: boolean }) => (p.thought ? "" : p.text || "")).join("");
  if (kind === "cohere") return j.type === "content-delta" ? j.delta?.message?.content?.text || "" : "";
  return j.message?.content || "";
}

export type StreamResult = { provider: string | null; text: string; tried: string[] };

/**
 * Try providers in order; stream tokens to onToken. A provider that fails before
 * its first token is skipped silently. Returns which provider answered (or null).
 */
export async function streamWithFallback(
  messages: ChatMessage[],
  o: GenOpts,
  onToken: (t: string) => void,
  clientSignal?: AbortSignal,
  preferGemini = false
): Promise<StreamResult> {
  const tried: string[] = [];
  const promptChars = messages.reduce((a, m) => a + m.content.length, 0);
  let providers = buildProviders();
  // Indian-language questions: Gemini writes much better Hindi/Tamil than gpt-oss-20b, so try it first.
  if (preferGemini) providers = [...providers.filter((x) => x.id.startsWith("gemini:")), ...providers.filter((x) => !x.id.startsWith("gemini:"))];
  for (const p of providers) {
    if (clientSignal?.aborted) break;
    if (!p.enabled() || (cooldownUntil.get(p.id) || 0) > Date.now() || !budgetLeft(p)) continue;
    tried.push(p.id);
    const isLocal = p.kind === "ollama";
    const ctrl = new AbortController();
    const abort = () => ctrl.abort();
    clientSignal?.addEventListener("abort", abort);
    // Connect + first token must arrive quickly; whole answer has a hard cap.
    let firstTimer = setTimeout(abort, isLocal ? 45_000 : 12_000);
    const totalTimer = setTimeout(abort, isLocal ? 110_000 : 60_000);
    let text = "";
    try {
      const res = await p.request(messages, o, ctrl.signal);
      if (!res.ok || !res.body) {
        cool(p.id, res.status, res.headers.get("retry-after"));
        console.warn(`[eben-chat] ${p.id} -> HTTP ${res.status}`);
        await res.body?.cancel().catch(() => undefined);
        continue;
      }
      for await (const line of lines(res)) {
        const t = tokenFrom(p.kind, line);
        if (!t) continue;
        if (!text) {
          clearTimeout(firstTimer);
          firstTimer = setTimeout(() => undefined, 0);
        }
        text += t;
        onToken(t);
      }
    } catch (err) {
      if (!text) {
        cool(p.id, 0, null);
        console.warn(`[eben-chat] ${p.id} failed: ${err instanceof Error ? err.name : "error"}`);
      }
    } finally {
      clearTimeout(firstTimer);
      clearTimeout(totalTimer);
      clientSignal?.removeEventListener("abort", abort);
    }
    if (text.trim()) {
      addUsage(p.id, Math.ceil((promptChars + text.length) / 3));
      return { provider: p.id, text, tried };
    }
  }
  return { provider: null, text: "", tried };
}
