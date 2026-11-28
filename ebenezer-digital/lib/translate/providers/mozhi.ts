/** Mozhi (mozhi.aryak.me) front-end for DuckDuckGo translate — free, no key.
 *  Fast non-Indic fallback when the NLLB HF Space is down; sits before local Ollama.
 *  Kill switch: MOZHI_TRANSLATE_DISABLED=1. Indic pairs stay on IndicTrans2. */
import { INDICTRANS2_LANGS } from "../languages";
import type { TranslationProvider } from "../types";

const BASE = (process.env.MOZHI_URL || "https://mozhi.aryak.me").replace(/\/$/, "");
const ENGINE = process.env.MOZHI_ENGINE || "duckduckgo";
const TIMEOUT_MS = Number(process.env.MOZHI_TIMEOUT_MS || 25_000);
/** GET query limit; segments are normally ~400 chars (index.ts splitLong). */
const MAX_CHARS = Number(process.env.MOZHI_MAX_CHARS || 1500);
const HEALTH_TTL_MS = 60_000;

let health: { ok: boolean; at: number } = { ok: false, at: 0 };

/** Site codes → DuckDuckGo/Bing codes accepted by mozhi (from /api/target_languages). */
const CODE: Record<string, string> = {
  es: "es", fr: "fr", ar: "ar", de: "de", pt: "pt", ru: "ru", ja: "ja", ko: "ko", zh: "zh",
  tr: "tr", id: "id", en: "en", it: "it", nl: "nl", pl: "pl", uk: "uk", ms: "ms", vi: "vi",
  th: "th", sv: "sv", da: "da", fi: "fi", no: "nb", nb: "nb", cs: "cs", ro: "ro", hu: "hu",
  el: "el", he: "he", fa: "fa", bg: "bg", sr: "sr-Cyrl", hr: "hr", sk: "sk", sl: "sl",
  lt: "lt", lv: "lv", et: "et", ca: "ca", eu: "eu", gl: "gl", af: "af", sw: "sw", tl: "fil",
  fil: "fil", am: "am", hy: "hy", az: "az", ka: "ka", kk: "kk", km: "km", lo: "lo", mk: "mk",
  my: "my", si: "si", sq: "sq", uz: "uz", cy: "cy", ga: "ga", is: "is", mt: "mt", zu: "zu",
};

function code(c: string): string | null {
  return CODE[c] || null;
}

function indicPair(src: string, tgt: string): boolean {
  return INDICTRANS2_LANGS.has(src) || INDICTRANS2_LANGS.has(tgt);
}

/** DDG drops "[0]" mask tokens but keeps ICU-style "{0}" verbatim (tested es/ja/zh/ko/ru/ar/de) —
 *  swap on the way in/out. Real {placeholders} are already masked to [n] upstream, so no clash. */
const toWire = (s: string) => s.replace(/\[\s*(\d+)\s*\]/g, "{$1}");
const fromWire = (s: string) => s.replace(/[{｛]\s*(\d+)\s*[}｝]/g, "[$1]");

async function translateOne(text: string, src: string, tgt: string): Promise<string> {
  if (!text.trim()) return text;
  if (text.length > MAX_CHARS) throw new Error(`mozhi segment too long (${text.length})`);
  const url =
    `${BASE}/api/translate?` +
    new URLSearchParams({ engine: ENGINE, from: src, to: tgt, text: toWire(text) }).toString();
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`mozhi HTTP ${res.status}`);
  const j = (await res.json()) as Record<string, unknown>;
  const out = j["translated-text"];
  if (typeof out !== "string" || !out.trim()) throw new Error("mozhi bad response shape");
  return fromWire(out);
}

export const mozhiProvider: TranslationProvider = {
  name: "mozhi",
  supports(src, tgt) {
    if (process.env.MOZHI_TRANSLATE_DISABLED === "1") return false;
    if (src === tgt || indicPair(src, tgt)) return false;
    return !!code(src) && !!code(tgt);
  },
  async available() {
    if (process.env.MOZHI_TRANSLATE_DISABLED === "1") return false;
    if (Date.now() - health.at < HEALTH_TTL_MS) return health.ok;
    try {
      const out = await translateOne("Good morning", "en", "es");
      health = { ok: new RegExp("\\p{L}", "u").test(out) && out.trim().toLowerCase() !== "good morning", at: Date.now() };
    } catch {
      health = { ok: false, at: Date.now() };
    }
    return health.ok;
  },
  async translate(segments, src, tgt) {
    const s = code(src);
    const t = code(tgt);
    if (!s || !t) throw new Error(`mozhi unsupported pair ${src}->${tgt}`);
    const out: string[] = [];
    try {
      for (const seg of segments) out.push(await translateOne(seg, s, t));
    } catch (e) {
      // Mark unhealthy so the rest of the run goes straight to Ollama until the TTL expires.
      health = { ok: false, at: Date.now() };
      throw e;
    }
    return out;
  },
};
