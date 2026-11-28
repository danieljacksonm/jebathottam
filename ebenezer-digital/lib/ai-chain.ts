/**
 * Generic chat completion over the free cloud chain, with tiering and a night-only local fallback queue.
 *
 *   aiComplete(messages, { tier: "light" })  → fast/small models first (titles, tags, summaries)
 *   aiComplete(messages, { tier: "strong" }) → strong models (articles, translation quality)
 *
 * Every provider/key is tried in order; 429 / quota / 402 / 5xx moves on to the next one (shared cooldowns: lib/ai-cooldown.ts).
 * For user-facing copy use aiQuality() from lib/ai-quality.ts (judge pass on another provider + one regeneration).
 * If every cloud provider fails and `queueOnFail` is set, the job is written to data/ai-night-queue/
 * and scripts/ai-night-runner.ts runs it later with a small local Ollama model (23:00-06:00 IST only).
 * Keys are never logged.
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fallbackSpecs, type FallbackSpec } from "./ai-writer-fallbacks";
import { cool, cooldownFor, coolKey, cooling } from "./ai-cooldown";
import { withEditorialVoice } from "./ai-editorial";

export type ChatMsg = { role: "system" | "user" | "assistant"; content: string };
export type AiOptions = {
  tier?: "strong" | "light";
  prefix?: string;
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
  /** Queue for the night-time local model if every cloud provider is exhausted. Value = job kind label. */
  queueOnFail?: string;
  /** Skip these provider names (e.g. the model whose output just failed the quality gate); also skips their #2.. keys. */
  exclude?: string[];
  /** Prepend the shared Ebenezer Digital editorial voice (lib/ai-editorial.ts) to the system prompt. */
  editorial?: boolean;
};

export const NIGHT_QUEUE_DIR = path.join(process.cwd(), "data", "ai-night-queue");

/** Pacing: at least this many ms between calls to the same provider host from one process (free-tier RPM). */
const MIN_GAP_MS = Number(process.env.AI_CHAIN_MIN_GAP_MS || 2500);
const lastHit: Record<string, number> = {};
async function pace(url: string) {
  const host = url.split("/")[2] || url;
  const wait = (lastHit[host] || 0) + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastHit[host] = Date.now();
}

async function callSpec(f: FallbackSpec, msgs: ChatMsg[], o: AiOptions): Promise<string> {
  const body: Record<string, unknown> = {
    model: f.model,
    messages: msgs,
    temperature: o.temperature ?? 0.3,
    max_tokens: o.maxTokens ?? 1500,
    ...(o.json ? { response_format: { type: "json_object" } } : {}),
    ...f.extra,
  };
  const ck = coolKey(f.url, f.model, f.key);
  for (let attempt = 0; attempt < 3; attempt++) {
    await pace(f.url);
    const res = await fetch(f.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${f.key}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
      cache: "no-store",
    });
    if (res.status === 400 && body.response_format) {
      delete body.response_format;
      continue;
    }
    if (!res.ok && res.status !== 400) {
      const txt = await res.text().catch(() => "");
      const ms = cooldownFor(res.status, txt);
      // one quick retry for a transient per-minute 429 / 5xx, then cool the model and move on
      if (res.status === 429) {
        cool(ck, Math.max(15 * 60_000, (Number(res.headers.get("retry-after")) || 0) * 1000));
        throw new Error("HTTP 429 (cooling, next provider)");
      }
      if (attempt === 0 && ms > 0 && ms <= 10 * 60_000) {
        await new Promise((r) => setTimeout(r, 4000));
        continue;
      }
      if (ms) cool(ck, ms);
      throw new Error(`HTTP ${res.status}${ms >= 3600_000 ? " quota" : ""}`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = d.choices?.[0]?.message?.content || "";
    if (!text.trim()) throw new Error("empty completion");
    return text;
  }
  throw new Error("gave up");
}

export class AllProvidersExhausted extends Error {
  constructor(msg: string, public queuedId?: string) {
    super(msg);
  }
}

export async function aiComplete(msgs: ChatMsg[], o: AiOptions = {}): Promise<{ text: string; provider: string }> {
  const errs: string[] = [];
  if (o.editorial) msgs = withEditorialVoice(msgs);
  for (const f of fallbackSpecs(o.prefix || "AI_CHAIN", o.tier || "light")) {
    if (o.exclude?.some((x) => f.name === x || f.name.startsWith(`${x}#`))) continue;
    if (cooling(coolKey(f.url, f.model, f.key))) {
      errs.push(`${f.name}: cooling`);
      continue;
    }
    try {
      return { text: await callSpec(f, msgs, o), provider: f.name };
    } catch (e) {
      errs.push(`${f.name}: ${(e as Error).message.slice(0, 80)}`);
    }
  }
  const queuedId = o.queueOnFail ? enqueueNightJob(o.queueOnFail, msgs, o) : undefined;
  throw new AllProvidersExhausted(`all cloud providers failed (${errs.length})${queuedId ? `; queued ${queuedId} for night run` : ""}`, queuedId);
}

export type NightJob = { id: string; kind: string; createdAt: string; messages: ChatMsg[]; json?: boolean; maxTokens?: number; attempts?: number };
export function enqueueNightJob(kind: string, messages: ChatMsg[], o: AiOptions = {}): string {
  fs.mkdirSync(path.join(NIGHT_QUEUE_DIR, "pending"), { recursive: true });
  const id = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const job: NightJob = { id, kind, createdAt: new Date().toISOString(), messages, json: o.json, maxTokens: o.maxTokens };
  fs.writeFileSync(path.join(NIGHT_QUEUE_DIR, "pending", `${id}.json`), JSON.stringify(job));
  return id;
}
/** Result of a night job (null while still pending). */
export function nightJobResult(id: string): { text: string; model: string } | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(NIGHT_QUEUE_DIR, "done", `${id}.json`), "utf8")).result;
  } catch {
    return null;
  }
}

/**
 * Streaming chat over the same ranked chain (tier "strong" = DEFAULT_STRONG_CHAIN). Used by Eben AI chat.
 * Tries each provider/key in order; a 429/quota/5xx (or no first token within `firstTokenMs`) cools it and moves on.
 * Once tokens have been sent to the client a mid-stream failure ends the answer instead of restarting it.
 * <think>…</think> blocks from reasoning models are dropped. Keys are never logged.
 */
export async function aiStream(
  msgs: ChatMsg[],
  onToken: (t: string) => void,
  o: AiOptions & { signal?: AbortSignal; firstTokenMs?: number; totalMs?: number } = {}
): Promise<{ text: string; provider: string; tried: string[] }> {
  const tried: string[] = [];
  if (o.editorial) msgs = withEditorialVoice(msgs);
  for (const f of fallbackSpecs(o.prefix || "AI_CHAIN", o.tier || "strong")) {
    if (o.signal?.aborted) break;
    if (o.exclude?.some((x) => f.name === x || f.name.startsWith(`${x}#`))) continue;
    const ck = coolKey(f.url, f.model, f.key);
    if (cooling(ck)) continue;
    tried.push(f.name);
    const ctrl = new AbortController();
    const abort = () => ctrl.abort();
    o.signal?.addEventListener("abort", abort);
    let firstTimer = setTimeout(abort, o.firstTokenMs ?? 15_000);
    const totalTimer = setTimeout(abort, o.totalMs ?? 75_000);
    let text = "";
    let raw = "";
    let emitted = 0;
    try {
      const extra: Record<string, unknown> = { ...f.extra };
      if (f.url.includes("groq.com") && /qwen/i.test(f.model)) extra.reasoning_format = "hidden";
      const res = await fetch(f.url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${f.key}` },
        body: JSON.stringify({
          model: f.model,
          messages: msgs,
          temperature: o.temperature ?? 0.4,
          max_tokens: o.maxTokens ?? 1200,
          stream: true,
          ...extra,
        }),
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (!res.ok || !res.body) {
        const txt = await res.text().catch(() => "");
        const ms = cooldownFor(res.status, txt) || (res.status >= 400 ? 60_000 : 0);
        if (ms) cool(ck, ms);
        console.warn(`[ai-stream] ${f.name} -> HTTP ${res.status}`);
        continue;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      // Emit only text outside <think>…</think>; hold back a short tail in case a tag is split across chunks.
      const flush = (final: boolean) => {
        const visible = raw.replace(/<think>[\s\S]*?(<\/think>|$)/g, "");
        const safe = final ? visible.length : Math.max(emitted, visible.length - 8);
        if (safe > emitted) {
          let chunk = visible.slice(emitted, safe);
          if (!emitted) chunk = chunk.replace(/^\s+/, "");
          if (chunk) onToken(chunk);
          text += chunk;
          emitted = safe;
        }
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          const l = line.trim();
          if (!l.startsWith("data:")) continue;
          const p = l.slice(5).trim();
          if (!p || p === "[DONE]") continue;
          try {
            const d = JSON.parse(p) as { choices?: { delta?: { content?: string } }[] };
            const c = d.choices?.[0]?.delta?.content;
            if (c) {
              raw += c;
              if (firstTimer) {
                clearTimeout(firstTimer);
                firstTimer = undefined as unknown as NodeJS.Timeout;
              }
              flush(false);
            }
          } catch {
            /* partial line */
          }
        }
      }
      flush(true);
      if (text.trim()) return { text, provider: f.name, tried };
      cool(ck, 60_000);
    } catch (e) {
      if (text.trim()) return { text, provider: f.name, tried }; // already streaming: keep what the reader has
      if (o.signal?.aborted) break;
      cool(ck, 2 * 60_000);
      console.warn(`[ai-stream] ${f.name} failed: ${(e as Error).name}`);
    } finally {
      if (firstTimer) clearTimeout(firstTimer);
      clearTimeout(totalTimer);
      o.signal?.removeEventListener("abort", abort);
    }
  }
  return { text: "", provider: "", tried };
}
