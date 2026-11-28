/** Local Ollama already on this VPS (qwen2.5:1.5b). Non-Indic only — Indic stays on IndicTrans2. */
import { execSync } from "child_process";
import { INDICTRANS2_LANGS } from "../languages";
import type { TranslationProvider } from "../types";

const BASE = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
const MODEL = () => process.env.OLLAMA_TRANSLATE_MODEL || "qwen2.5:1.5b";
/** Batch title+dek+body into one chat call; capped by chars so the 4k context is never exceeded. */
const MAX_PER_CALL = Math.max(1, Number(process.env.OLLAMA_TRANSLATE_MAX_PER_CALL || 8));
const MAX_CHARS_PER_CALL = Number(process.env.OLLAMA_TRANSLATE_MAX_CHARS || 1400);
const MIN_RAM_MB = Number(process.env.OLLAMA_TRANSLATE_MIN_RAM_MB || 900);

let health: { ok: boolean; at: number } = { ok: false, at: 0 };

function langName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) || code;
  } catch {
    return code;
  }
}

function availableRamMb(): number {
  try {
    const out = execSync("free -m", { encoding: "utf8" });
    const line = out.split("\n").find((l) => l.startsWith("Mem:"));
    if (!line) return 0;
    const parts = line.trim().split(/\s+/);
    return Number(parts[6] || parts[3] || 0);
  } catch {
    return 0;
  }
}

function indicPair(src: string, tgt: string): boolean {
  return (src === "en" && INDICTRANS2_LANGS.has(tgt)) || (tgt === "en" && INDICTRANS2_LANGS.has(src));
}

export const ollamaProvider: TranslationProvider = {
  name: "ollama",
  supports(src, tgt) {
    if (process.env.OLLAMA_TRANSLATE_DISABLED === "1") return false;
    if (src === tgt) return false;
    return !indicPair(src, tgt);
  },
  async available() {
    if (process.env.OLLAMA_TRANSLATE_DISABLED === "1") return false;
    if (Date.now() - health.at < 30_000) return health.ok;
    try {
      const ram = availableRamMb();
      if (ram > 0 && ram < MIN_RAM_MB) {
        health = { ok: false, at: Date.now() };
        return false;
      }
      const res = await fetch(`${BASE}/api/tags`, { signal: AbortSignal.timeout(1500), cache: "no-store" });
      const j = (await res.json()) as { models?: { name?: string }[] };
      const want = MODEL();
      const ok = res.ok && !!j.models?.some((m) => m.name === want || m.name?.startsWith(`${want}:`));
      health = { ok, at: Date.now() };
    } catch {
      health = { ok: false, at: Date.now() };
    }
    return health.ok;
  },
  async translate(segments, src, tgt) {
    const model = MODEL();

    const call = async (chunk: string[]): Promise<string[]> => {
      const system =
        `You are a professional translator. Translate each string from ${langName(src)} to ` +
        `${langName(tgt)} in natural ${langName(tgt)}. ` +
        `Rules: keep tokens like [0], [1] exactly; do not translate brand names; keep numbers; ` +
        `do not add notes; translate every string separately and never merge or split strings. ` +
        `The output must not be a copy of the English source. ` +
        `Reply with JSON only: {"translations": ["..."]} with exactly ${chunk.length} items in the same order.`;
      const chars = chunk.reduce((n, c) => n + c.length, 0);
      // CJK/Arabic/Cyrillic output ≈ 1 token/char; leave headroom for JSON quoting.
      const budget = Math.min(2048, Math.max(192, Math.ceil(chars * 1.6) + 32 * chunk.length));
      const res = await fetch(`${BASE}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          keep_alive: "20s",
          format: "json",
          options: { temperature: 0.1, num_predict: budget },
          messages: [
            { role: "system", content: system },
            { role: "user", content: JSON.stringify({ strings: chunk }) },
          ],
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(180_000),
      });
      if (!res.ok) throw new Error(`ollama HTTP ${res.status}`);
      const j = (await res.json()) as { message?: { content?: string } };
      const content = j.message?.content ?? "";
      let parsed: { translations?: unknown };
      try {
        parsed = JSON.parse(content);
      } catch {
        throw new Error("ollama non-JSON reply");
      }
      const raw = parsed.translations;
      const items = typeof raw === "string" ? [raw] : raw;
      if (!Array.isArray(items) || items.length !== chunk.length) {
        throw new Error("ollama wrong item count");
      }
      return items.map((item) => String(item ?? ""));
    };

    // Group consecutive segments up to MAX_PER_CALL items / MAX_CHARS_PER_CALL chars.
    const groups: string[][] = [];
    let cur: string[] = [];
    let curChars = 0;
    for (const seg of segments) {
      if (cur.length && (cur.length >= MAX_PER_CALL || curChars + seg.length > MAX_CHARS_PER_CALL)) {
        groups.push(cur);
        cur = [];
        curChars = 0;
      }
      cur.push(seg);
      curChars += seg.length;
    }
    if (cur.length) groups.push(cur);

    const out: string[] = [];
    for (const group of groups) {
      try {
        out.push(...(await call(group)));
      } catch (e) {
        if (group.length === 1) throw e;
        // Small model fumbled the batch (count/JSON) — retry this group one string at a time.
        for (const seg of group) out.push(...(await call([seg])));
      }
    }
    return out;
  },
};
