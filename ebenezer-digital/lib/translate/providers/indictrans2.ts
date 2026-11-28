/** Local IndicTrans2 (AI4Bharat, MIT) service on 127.0.0.1:8765 — en<->Indian languages. */
import { INDICTRANS2_LANGS } from "../languages";
import type { TranslationProvider } from "../types";

const BASE = (process.env.INDICTRANS2_URL || "http://127.0.0.1:8765").replace(/\/$/, "");
const MAX_PER_CALL = 32;

let health: { ok: boolean; at: number } = { ok: false, at: 0 };

export const indicTrans2Provider: TranslationProvider = {
  name: "indictrans2",
  supports(src, tgt) {
    if (process.env.INDICTRANS2_DISABLED === "1") return false;
    return (src === "en" && INDICTRANS2_LANGS.has(tgt)) || (tgt === "en" && INDICTRANS2_LANGS.has(src));
  },
  async available() {
    if (Date.now() - health.at < 30_000) return health.ok;
    try {
      const res = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(1500), cache: "no-store" });
      const j = (await res.json()) as { models?: Record<string, boolean> };
      health = { ok: res.ok && !!j.models && Object.values(j.models).some(Boolean), at: Date.now() };
    } catch {
      health = { ok: false, at: Date.now() };
    }
    return health.ok;
  },
  async translate(segments, src, tgt) {
    const out: string[] = [];
    for (let i = 0; i < segments.length; i += MAX_PER_CALL) {
      const chunk = segments.slice(i, i + MAX_PER_CALL);
      const res = await fetch(`${BASE}/translate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texts: chunk, src, tgt }),
        cache: "no-store",
        signal: AbortSignal.timeout(Math.min(180_000, 20_000 + chunk.length * 4_000)),
      });
      if (!res.ok) throw new Error(`indictrans2 HTTP ${res.status}`);
      const j = (await res.json()) as { translations?: unknown };
      if (!Array.isArray(j.translations) || j.translations.length !== chunk.length) {
        throw new Error("indictrans2 bad response shape");
      }
      out.push(...j.translations.map(String));
    }
    return out;
  },
};
