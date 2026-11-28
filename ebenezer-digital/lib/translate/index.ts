/**
 * Shared translation layer.
 * Chain per string: cache -> IndicTrans2 (Indian languages, local) -> NLLB (HF Space, non-Indic)
 * -> Mozhi/DuckDuckGo (free, non-Indic) -> Ollama qwen (local gaps) -> Groq (when key set and not disabled) -> fallback.
 * Every provider output must pass checks before use/caching.
 */
import { getCached, setCached, cacheStats } from "./cache";
export { flushTranslationCache } from "./cache";
import { checkTranslation, containsErrorText } from "./checks";
import { mask, splitHtml, stripInline, unmask } from "./protect";
import { cohereProvider } from "./providers/cohere";
import { geminiLiteProvider, geminiProvider } from "./providers/gemini";
import { groqProvider } from "./providers/groq";
import { openrouterProvider } from "./providers/openrouter";
import { indicTrans2Provider } from "./providers/indictrans2";
import { mozhiProvider } from "./providers/mozhi";
import { nllbProvider } from "./providers/nllb";
import { ollamaProvider } from "./providers/ollama";
import { EXTRA_LLM_NAMES, EXTRA_LLM_PROVIDERS } from "./providers/extra";
import type {
  ProviderName,
  TextFormat,
  TranslateInput,
  TranslateItem,
  TranslateResult,
  TranslationProvider,
} from "./types";

export * from "./types";
export { checkTranslation, containsErrorText } from "./checks";

// Indic: IndicTrans2 first; LLMs (Gemini -> Cohere Command A Translate -> Gemini Lite -> OpenRouter -> Groq) for everything else and as Indic retry.
// Legacy free MT (nllb/mozhi/ollama) only as last resort.
const PROVIDERS: TranslationProvider[] = [indicTrans2Provider, geminiProvider, cohereProvider, geminiLiteProvider, openrouterProvider, groqProvider, ...EXTRA_LLM_PROVIDERS, nllbProvider, mozhiProvider, ollamaProvider];
const LANG_RE = /^[a-z]{2,3}$/;
const LONG_SEGMENT = 400;
const HAS_LETTER = new RegExp("\\p{L}", "u");
const INLINE_NAMES = "a|abbr|b|cite|em|i|mark|q|s|small|span|strong|sub|sup|u";
const INLINE_OPEN_SPACE = new RegExp(`(<(?:${INLINE_NAMES})\\b[^<>]*>)[ \\t]+`, "g");
const INLINE_CLOSE_SPACE = new RegExp(`[ \\t]+(<\\/(?:${INLINE_NAMES})>)`, "g");

type Prepared = {
  segments: string[];
  rebuild: (translated: string[]) => string | null;
};

/** Break long text into sentence-ish chunks so small MT models don't truncate. */
function splitLong(text: string): string[] {
  if (text.length <= LONG_SEGMENT) return [text];
  const parts = text.split(/(?<=[.!?।])\s+/);
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if (cur && (cur + " " + p).length > LONG_SEGMENT) {
      out.push(cur);
      cur = p;
    } else cur = cur ? `${cur} ${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}

/** Turn one source string into MT-safe segments plus a function to reassemble the result. */
function prepare(text: string, format: TextFormat): Prepared {
  type Slot = { lead: string; trail: string; masks: string[][]; count: number } | { literal: string };
  const slots: Slot[] = [];
  const segments: string[] = [];

  const html = format === "html";
  const hasWords = (t: string) => HAS_LETTER.test(html ? stripInline(t) : t);
  const addText = (chunk: string) => {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(chunk)!;
    const body = m[2];
    if (!hasWords(body)) {
      slots.push({ literal: chunk });
      return;
    }
    // Keep line structure: translate each non-empty line separately.
    const lines = body.split(/(\n+)/);
    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      if (/^\n+$/.test(line) || !hasWords(line)) {
        slots.push({ literal: (li === 0 ? m[1] : "") + line + (li === lines.length - 1 ? m[3] : "") });
        continue;
      }
      const pieces = splitLong(line);
      const masks: string[][] = [];
      for (const piece of pieces) {
        const mk = mask(piece, { inlineHtml: html });
        masks.push(mk.values);
        segments.push(mk.text);
      }
      slots.push({ lead: li === 0 ? m[1] : "", trail: li === lines.length - 1 ? m[3] : "", masks, count: pieces.length });
    }
  };

  if (html) {
    for (const part of splitHtml(text)) {
      if (part.kind === "tag") slots.push({ literal: part.value });
      else addText(part.value);
    }
  } else {
    addText(text);
  }

  return {
    segments,
    rebuild(translated) {
      let k = 0;
      let out = "";
      for (const s of slots) {
        if ("literal" in s) {
          out += s.literal;
          continue;
        }
        const pieces: string[] = [];
        for (let i = 0; i < s.count; i++) {
          const restored = unmask(translated[k++] ?? "", s.masks[i]);
          if (restored === null) return null;
          pieces.push(restored.trim());
        }
        out += s.lead + pieces.join(" ") + s.trail;
      }
      // MT tends to pad masked inline tags with spaces: "<strong> fast </strong>".
      return html ? out.replace(INLINE_OPEN_SPACE, "$1").replace(INLINE_CLOSE_SPACE, "$1") : out;
    },
  };
}

function normLang(code: string): string {
  return code.trim().toLowerCase().split(/[-_]/)[0];
}

export async function providerStatus() {
  const out: Record<string, { enabled: boolean; available: boolean }> = {};
  for (const p of PROVIDERS) {
    const enabled =
      ["groq", "gemini", "gemini-lite", "cohere", "openrouter", ...EXTRA_LLM_NAMES].includes(p.name)
        ? await p.available()
        : p.name === "ollama"
          ? process.env.OLLAMA_TRANSLATE_DISABLED !== "1"
          : p.name === "nllb"
            ? process.env.NLLB_TRANSLATE_DISABLED !== "1"
            : p.name === "mozhi"
              ? process.env.MOZHI_TRANSLATE_DISABLED !== "1"
              : process.env.INDICTRANS2_DISABLED !== "1";
    out[p.name] = { enabled, available: enabled ? await p.available().catch(() => false) : false };
  }
  return { providers: out, cache: cacheStats() };
}

export async function translateTexts(input: TranslateInput): Promise<TranslateResult> {
  const t0 = Date.now();
  const src = normLang(input.src || "en");
  const tgt = normLang(input.tgt);
  const format: TextFormat = input.format === "html" ? "html" : "text";
  if (!LANG_RE.test(src) || !LANG_RE.test(tgt)) throw new Error("invalid language code");

  const items: (TranslateItem | null)[] = input.texts.map((text) => {
    if (src === tgt || !HAS_LETTER.test(text)) return { text, provider: "passthrough", fallback: false, issues: [] };
    return null;
  });
  const issues: string[][] = input.texts.map(() => []);
  const allow = (n: ProviderName) => !input.providers || input.providers.includes(n);

  if (!input.noCache && allow("cache")) {
    input.texts.forEach((text, i) => {
      if (items[i]) return;
      const hit = getCached(src, tgt, text, format);
      if (hit && checkTranslation(text, hit.t, tgt, format).length === 0) {
        items[i] = { text: hit.t, provider: "cache", fallback: false, issues: [] };
      }
    });
  }

  // An explicit providers list also sets the order (e.g. Groq first for bulk jobs).
  const chain = input.providers
    ? (input.providers.map((n) => PROVIDERS.find((p) => p.name === n)).filter(Boolean) as TranslationProvider[])
    : PROVIDERS;
  for (const provider of chain) {
    const pending = items.map((it, i) => (it ? -1 : i)).filter((i) => i >= 0);
    if (!pending.length) break;
    if (!allow(provider.name) || !provider.supports(src, tgt)) continue;
    if (!(await provider.available())) {
      pending.forEach((i) => issues[i].push(`${provider.name}:unavailable`));
      continue;
    }
    const prepared = pending.map((i) => prepare(input.texts[i], format));
    const flat = prepared.flatMap((p) => p.segments);
    let translated: string[];
    try {
      translated = await provider.translate(flat, src, tgt);
    } catch (e) {
      pending.forEach((i) => issues[i].push(`${provider.name}:error(${(e as Error).message.slice(0, 80)})`));
      continue;
    }
    let k = 0;
    pending.forEach((i, idx) => {
      const p = prepared[idx];
      const seg = translated.slice(k, k + p.segments.length);
      k += p.segments.length;
      const out = p.rebuild(seg);
      if (out === null) {
        issues[i].push(`${provider.name}:placeholders-lost`);
        return;
      }
      const problems = checkTranslation(input.texts[i], out, tgt, format);
      if (problems.length) {
        issues[i].push(...problems.map((x) => `${provider.name}:${x}`));
        return;
      }
      items[i] = { text: out, provider: provider.name, fallback: false, issues: issues[i] };
      setCached(src, tgt, input.texts[i], format, out, provider.name);
    });
  }

  const final: TranslateItem[] = items.map(
    (it, i) => it ?? { text: input.texts[i], provider: "fallback", fallback: true, issues: issues[i] }
  );
  return { src, tgt, items: final, ms: Date.now() - t0 };
}
