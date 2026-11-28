import { buildSystemPrompt, ChatMessage, MODEL_BRAND, resolveAiMode, validateInternalApiKey, type AiMode } from "@/lib/ai";
import { loadEbenKnowledge } from "@/lib/ai-knowledge";
import { formatSources, searchOwnContent, warmGroundingIndex, type GroundDoc } from "@/lib/ai-grounding";
import { streamWithFallback } from "@/lib/ai-providers";
import { aiStream } from "@/lib/ai-chain";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 120;

/** Keep free quotas safe: one question can't be an essay, one visitor can't flood. */
const MAX_QUESTION_CHARS = 2000;
const MAX_HISTORY = 8;
const PER_MIN = Number(process.env.CHAT_RATE_PER_MIN || 8);
const PER_DAY = Number(process.env.CHAT_RATE_PER_DAY || 80);

type Body = {
  messages?: { role: string; content: string }[];
  stream?: boolean;
  mode?: AiMode | string;
  context?: string;
  fast?: boolean;
  style?: string;
  language?: string;
};

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...extra } });

// ---- per-IP limits (memory) ----
const buckets = new Map<string, { min: number; minReset: number; day: number; dayReset: number }>();
function clientIp(request: Request): string {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const fwd = request.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return fwd?.length ? fwd[fwd.length - 1] : "unknown";
}
function checkLimit(ip: string): { ok: true } | { ok: false; retry: number; daily: boolean } {
  const now = Date.now();
  if (buckets.size > 20000) buckets.forEach((v, k) => { if (v.dayReset < now) buckets.delete(k); });
  let b = buckets.get(ip);
  if (!b) {
    b = { min: 0, minReset: now + 60_000, day: 0, dayReset: now + 86_400_000 };
    buckets.set(ip, b);
  }
  if (b.minReset <= now) {
    b.min = 0;
    b.minReset = now + 60_000;
  }
  if (b.dayReset <= now) {
    b.day = 0;
    b.dayReset = now + 86_400_000;
  }
  if (b.day >= PER_DAY) return { ok: false, retry: Math.ceil((b.dayReset - now) / 1000), daily: true };
  if (b.min >= PER_MIN) return { ok: false, retry: Math.ceil((b.minReset - now) / 1000), daily: false };
  b.min++;
  b.day++;
  return { ok: true };
}

// ---- language ----
type Lang = { name: string; nonLatin: boolean } | null;
const SCRIPTS: [RegExp, string][] = [
  [/[\u0B80-\u0BFF]/, "Tamil"],
  [/[\u0900-\u097F]/, "the same language as the user's message (Hindi, Marathi or Nepali — match it exactly)"],
  [/[\u0980-\u09FF]/, "the same language as the user's message (Bengali or Assamese — match it exactly)"],
  [/[\u0C00-\u0C7F]/, "Telugu"],
  [/[\u0C80-\u0CFF]/, "Kannada"],
  [/[\u0D00-\u0D7F]/, "Malayalam"],
  [/[\u0A80-\u0AFF]/, "Gujarati"],
  [/[\u0A00-\u0A7F]/, "Punjabi (Gurmukhi)"],
  [/[\u0B00-\u0B7F]/, "Odia"],
  [/[\u0600-\u06FF]/, "the same language as the user's message (Urdu or Arabic — match it exactly)"],
  [/[\u3040-\u30FF]/, "Japanese"],
  [/[\uAC00-\uD7AF]/, "Korean"],
  [/[\u4E00-\u9FFF]/, "Chinese"],
  [/[\u0400-\u04FF]/, "Russian"],
];
function detectLang(text: string): Lang {
  for (const [re, name] of SCRIPTS) if (re.test(text)) return { name, nonLatin: true };
  return null;
}

function fallbackMessage(text: string): string {
  if (/[\u0B80-\u0BFF]/.test(text))
    return "மன்னிக்கவும், Eben AI இப்போது மிகவும் பிஸியாக உள்ளது. ஒரு நிமிடம் கழித்து மீண்டும் முயற்சிக்கவும். அவசர உதவிக்கு WhatsApp +91 98944 96560 அல்லது info@ebenezerdigital.com என்ற முகவரிக்கு எழுதுங்கள்.";
  if (/[\u0900-\u097F]/.test(text))
    return "माफ़ कीजिए, Eben AI अभी बहुत व्यस्त है। कृपया एक मिनट बाद फिर से कोशिश करें। तुरंत मदद के लिए WhatsApp +91 98944 96560 या info@ebenezerdigital.com पर संपर्क करें।";
  return "Sorry — Eben AI is very busy right now and couldn't answer. Please try again in a minute. For urgent help, WhatsApp +91 98944 96560 or email info@ebenezerdigital.com.";
}

/** For non-English questions, get English search words so BM25 can match our (English) titles. */
async function englishSearchTerms(question: string): Promise<string> {
  const prompt = `Give 3-8 English search keywords for this question, space separated, nothing else:\n${question.slice(0, 500)}`;
  const gkey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  try {
    if (gkey) {
      const r = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: { "x-goog-api-key": gkey, "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 40, temperature: 0, thinkingConfig: { thinkingBudget: 0 } },
          }),
          signal: AbortSignal.timeout(4000),
        }
      );
      if (r.ok) {
        const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const t = d.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join(" ").trim();
        if (t) return t.slice(0, 200);
      }
    }
  } catch {
    /* optional */
  }
  return "";
}

function sourcesBlock(docs: GroundDoc[], markdown: boolean): string {
  if (!docs.length) {
    return `\n\n--- OUR PAGES ---\nNo matching page on our sites for this question. Answer from general knowledge (carefully; say when you are unsure). Do not invent links.\n--- END ---`;
  }
  const linkRule = markdown
    ? "Link pages as markdown, e.g. [title](URL)."
    : "Write links as the plain full URL on its own line (no markdown).";
  return `\n\n--- OUR PAGES (search results from Ebenezer sites) ---
${formatSources(docs)}
--- END ---
Use these pages when they are relevant: base facts on them and point the reader to 1-3 of the most useful ones with their exact URL. ${linkRule}
Never make up URLs; only use URLs listed above or in the context. If the pages don't cover the question, answer from general knowledge and don't force a link.`;
}

/** Strong tier of lib/ai-chain (DEFAULT_STRONG_CHAIN) with the editorial voice; falls back to the older fast chain. */
async function answer(
  messages: ChatMessage[],
  gen: { temperature: number; maxTokens: number },
  onToken: (t: string) => void,
  signal: AbortSignal,
  preferGemini: boolean
): Promise<{ text: string; provider: string; tried: string[] }> {
  const r = await aiStream(messages, onToken, {
    tier: "strong",
    prefix: "EBEN_CHAT",
    editorial: true,
    temperature: gen.temperature,
    maxTokens: gen.maxTokens,
    signal,
  });
  if (r.provider || signal.aborted) return r;
  const f = await streamWithFallback(messages, gen, onToken, signal, preferGemini);
  return { text: f.text, provider: f.provider || "", tried: [...r.tried, ...f.tried] };
}

export async function POST(request: Request) {
  if (!validateInternalApiKey(request)) return json({ error: "Unauthorized" }, 401);

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const history = (body.messages || [])
    .filter((m) => m && typeof m.content === "string" && m.content.trim() && (m.role === "user" || m.role === "assistant"))
    .slice(-MAX_HISTORY);
  const last = history[history.length - 1];
  if (!last || last.role !== "user") return json({ error: "Add at least one user message" }, 400);
  const question = last.content.trim();
  if (question.length > MAX_QUESTION_CHARS) {
    return json({ error: `Please keep your question under ${MAX_QUESTION_CHARS.toLocaleString("en-IN")} characters.` }, 413);
  }

  const limit = checkLimit(clientIp(request));
  if (!limit.ok) {
    return json(
      {
        error: limit.daily
          ? "You've reached today's free Eben AI limit. Please come back tomorrow."
          : "You're sending questions very fast. Please wait a minute and try again.",
      },
      429,
      { "Retry-After": String(limit.retry) }
    );
  }
  warmGroundingIndex();

  const mode = resolveAiMode(body.mode);
  const fast = body.fast === true;
  const style = body.style === "calm" || body.style === "direct" || body.style === "creative" ? body.style : undefined;
  const uiLanguage =
    typeof body.language === "string" && /^[a-zA-Z-]{2,16}$/.test(body.language.trim()) ? body.language.trim() : undefined;
  const markdown = Boolean(uiLanguage); // the AI Studio renders markdown; the small panels show plain text

  // Context: company facts + mode extras (+ client page context), then BM25 search results.
  const knowledge = mode === "news" ? "" : loadEbenKnowledge({ includeCatalog: mode === "product" || mode === "tools" });
  let extra = String(body.context || "").slice(0, 3000);
  if (mode === "tools" && !extra.includes("Ebenezer Tools catalog")) {
    const { buildToolsAiContext } = await import("@/lib/tools/context");
    extra = [buildToolsAiContext(25), extra].filter(Boolean).join("\n\n");
  }
  if (mode === "news" && !/today's headlines/i.test(extra)) {
    try {
      const { listPublicNews } = await import("@/lib/news-service");
      const top = (await listPublicNews()).slice(0, 10);
      if (top.length) {
        extra = [`Today's headlines:\n${top.map((s, i) => `${i + 1}. [${s.region}] ${s.title} — ${s.dek}`).join("\n")}`, extra]
          .filter(Boolean)
          .join("\n\n");
      }
    } catch {
      /* optional */
    }
  }

  const lang = detectLang(question);
  let searchText = question;
  if (lang?.nonLatin) searchText = `${question} ${await englishSearchTerms(question)}`;
  const prevUser = history.filter((m) => m.role === "user").slice(-2, -1)[0]?.content || "";
  let docs: GroundDoc[] = [];
  try {
    docs = await searchOwnContent(question.length < 40 && prevUser ? `${searchText} ${prevUser.slice(0, 200)}` : searchText, 6);
  } catch (err) {
    console.warn("[eben-chat] grounding failed:", err instanceof Error ? err.message : err);
  }

  const languageRule = lang
    ? `LANGUAGE (overrides anything above): reply in ${lang.name}, the language the user wrote in. Write every heading and summary line (e.g. "In short") in that language too. Keep names, URLs and technical terms as they are.`
    : `LANGUAGE (overrides anything above): reply in the same language the user writes in (if they write in English, use simple English${uiLanguage && uiLanguage !== "en" ? `; their preferred language is "${uiLanguage}"` : ""}).`;
  const system =
    buildSystemPrompt(mode, [knowledge, extra].filter(Boolean).join("\n\n"), { fast, style, language: undefined }) +
    sourcesBlock(docs, markdown) +
    `\n\nCHAT STYLE: You are Eben AI, a conversational assistant (the editorial rules above set your voice; ignore the "no preamble" rule only to the extent a natural one-line answer opener helps). Lead with the direct answer, then detail. Use short paragraphs, ## headings only for long answers, bullet or numbered lists for steps, tables for comparisons and fenced code blocks with a language tag for code. Ask one short clarifying question when the request is ambiguous. Never mention which company or model powers you. Ebenezer Digital does not publish prices for its custom services (websites, apps, automation): never quote or estimate a price for them; say the cost depends on the project and invite a free quote via https://ebenezerdigital.com/contact or WhatsApp +91 98944 96560. For store items and tools, only use prices written in the context. ${mode === "news" ? "Stick exactly to the headline facts; do not add or guess details. " : ""}${languageRule}`;

  const messages: ChatMessage[] = [
    { role: "system", content: system },
    ...history.map((m) => ({ role: m.role as ChatMessage["role"], content: m.content.trim().slice(0, MAX_QUESTION_CHARS) })),
  ];
  const gen = {
    temperature: 0.4,
    maxTokens: (fast ? 600 : 1100) * (lang?.nonLatin ? 2 : 1),
  };
  const sources = docs.slice(0, 4).map((d) => ({ title: d.title, url: d.url }));

  if (body.stream === false) {
    const r = await answer(messages, gen, () => undefined, request.signal, Boolean(lang?.nonLatin));
    const content = r.text.trim() || fallbackMessage(question);
    if (!r.provider) console.warn(`[eben-chat] all providers failed (tried ${r.tried.join(", ") || "none"})`);
    return json({ content, model: MODEL_BRAND, engine: r.provider || "fallback", mode, sources });
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => {
        try {
          controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
        } catch {
          /* client gone */
        }
      };
      try {
        const r = await answer(messages, gen, (token) => send({ token }), request.signal, Boolean(lang?.nonLatin));
        if (!r.provider) {
          console.warn(`[eben-chat] all providers failed (tried ${r.tried.join(", ") || "none"})`);
          send({ token: fallbackMessage(question) });
        }
        send({ done: true, model: MODEL_BRAND, engine: r.provider || "fallback", mode, sources });
      } catch {
        send({ token: fallbackMessage(question) });
      } finally {
        try {
          controller.enqueue(enc.encode("data: [DONE]\n\n"));
          controller.close();
        } catch {
          /* closed */
        }
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
