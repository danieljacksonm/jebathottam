/** Meta NLLB-200 via public Hugging Face Space (winstxnhdw/nllb-api) — no API key.
 *  Used for non-Indic pairs before local Ollama. FLORES-200 language codes. */
import { INDICTRANS2_LANGS } from "../languages";
import type { TranslationProvider } from "../types";

const BASE = (process.env.NLLB_URL || "https://winstxnhdw-nllb-api.hf.space").replace(/\/$/, "");
/** Keep requests short: Space GET query + HF proxy limits. Segments are already ~400 chars. */
const MAX_CHARS = Number(process.env.NLLB_MAX_CHARS || 480);
const TIMEOUT_MS = Number(process.env.NLLB_TIMEOUT_MS || 45_000);

let health: { ok: boolean; at: number } = { ok: false, at: 0 };
/** Re-probe sooner when the Space was down so we pick it up quickly once it recovers. */
const HEALTH_OK_TTL_MS = 60_000;
const HEALTH_DOWN_TTL_MS = Number(process.env.NLLB_DOWN_RETRY_MS || 60_000);

/** ISO 639-1 / chrome codes → NLLB FLORES-200. */
const FLORES: Record<string, string> = {
  en: "eng_Latn",
  es: "spa_Latn",
  fr: "fra_Latn",
  de: "deu_Latn",
  pt: "por_Latn",
  it: "ita_Latn",
  nl: "nld_Latn",
  pl: "pol_Latn",
  ru: "rus_Cyrl",
  uk: "ukr_Cyrl",
  zh: "zho_Hans",
  ja: "jpn_Jpan",
  ko: "kor_Hang",
  ar: "arb_Arab",
  tr: "tur_Latn",
  id: "ind_Latn",
  ms: "zsm_Latn",
  vi: "vie_Latn",
  th: "tha_Thai",
  sv: "swe_Latn",
  da: "dan_Latn",
  fi: "fin_Latn",
  no: "nob_Latn",
  nb: "nob_Latn",
  cs: "ces_Latn",
  ro: "ron_Latn",
  hu: "hun_Latn",
  el: "ell_Grek",
  he: "heb_Hebr",
  fa: "pes_Arab",
  bg: "bul_Cyrl",
  sr: "srp_Cyrl",
  hr: "hrv_Latn",
  sk: "slk_Latn",
  sl: "slv_Latn",
  lt: "lit_Latn",
  lv: "lvs_Latn",
  et: "est_Latn",
  ca: "cat_Latn",
  eu: "eus_Latn",
  gl: "glg_Latn",
  af: "afr_Latn",
  sw: "swh_Latn",
  tl: "tgl_Latn",
  fil: "tgl_Latn",
};

function flores(code: string): string | null {
  return FLORES[code] || null;
}

function indicPair(src: string, tgt: string): boolean {
  return (src === "en" && INDICTRANS2_LANGS.has(tgt)) || (tgt === "en" && INDICTRANS2_LANGS.has(src));
}

async function translateOne(text: string, srcF: string, tgtF: string): Promise<string> {
  const q = text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
  const url =
    `${BASE}/api/v4/translator?` +
    new URLSearchParams({ text: q, source: srcF, target: tgtF }).toString();
  const res = await fetch(url, {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`nllb HTTP ${res.status}`);
  const j = (await res.json()) as { result?: unknown };
  if (typeof j.result !== "string") throw new Error("nllb bad response shape");
  return j.result;
}

export const nllbProvider: TranslationProvider = {
  name: "nllb",
  supports(src, tgt) {
    if (process.env.NLLB_TRANSLATE_DISABLED === "1") return false;
    if (src === tgt) return false;
    // Indic stays on IndicTrans2; this slot is for non-Indic (before Ollama).
    if (indicPair(src, tgt)) return false;
    return !!flores(src) && !!flores(tgt);
  },
  async available() {
    if (process.env.NLLB_TRANSLATE_DISABLED === "1") return false;
    if (Date.now() - health.at < (health.ok ? HEALTH_OK_TTL_MS : HEALTH_DOWN_TTL_MS)) return health.ok;
    try {
      const res = await fetch(`${BASE}/api/v4/language?text=hi`, {
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      });
      health = { ok: res.ok, at: Date.now() };
    } catch {
      health = { ok: false, at: Date.now() };
    }
    return health.ok;
  },
  async translate(segments, src, tgt) {
    const srcF = flores(src);
    const tgtF = flores(tgt);
    if (!srcF || !tgtF) throw new Error(`nllb unsupported pair ${src}->${tgt}`);
    const out: string[] = [];
    for (const seg of segments) {
      out.push(await translateOne(seg, srcF, tgtF));
    }
    return out;
  },
};
