/**
 * Persistent translation memory: only translations that passed checks are stored.
 * One JSON file per language pair under TRANSLATE_CACHE_DIR (default data/translate-cache).
 */
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import { join } from "path";
import type { ProviderName, TextFormat } from "./types";

type Entry = { t: string; p: ProviderName; at: number };
type Store = { data: Record<string, Entry>; dirty: boolean; timer: NodeJS.Timeout | null };

const DIR = process.env.TRANSLATE_CACHE_DIR || join(process.cwd(), "data", "translate-cache");
const stores = new Map<string, Store>();

export function cacheKey(text: string, format: TextFormat): string {
  return createHash("sha256").update(`${format}\u0000${text}`).digest("hex").slice(0, 32);
}

function fileFor(pair: string) {
  return join(DIR, `${pair}.json`);
}

function load(pair: string): Store {
  let s = stores.get(pair);
  if (s) return s;
  let data: Record<string, Entry> = {};
  try {
    if (existsSync(fileFor(pair))) data = JSON.parse(readFileSync(fileFor(pair), "utf8"));
  } catch {
    data = {};
  }
  s = { data, dirty: false, timer: null };
  stores.set(pair, s);
  return s;
}

function flush(pair: string) {
  const s = stores.get(pair);
  if (!s || !s.dirty) return;
  try {
    mkdirSync(DIR, { recursive: true });
    const tmp = `${fileFor(pair)}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(s.data));
    renameSync(tmp, fileFor(pair));
    s.dirty = false;
  } catch (e) {
    console.error("[translate] cache write failed", (e as Error).message);
  }
}

export function getCached(src: string, tgt: string, text: string, format: TextFormat): Entry | null {
  return load(`${src}-${tgt}`).data[cacheKey(text, format)] ?? null;
}

export function setCached(
  src: string,
  tgt: string,
  text: string,
  format: TextFormat,
  translated: string,
  provider: ProviderName
) {
  const pair = `${src}-${tgt}`;
  const s = load(pair);
  s.data[cacheKey(text, format)] = { t: translated, p: provider, at: Date.now() };
  s.dirty = true;
  if (!s.timer) {
    s.timer = setTimeout(() => {
      s.timer = null;
      flush(pair);
    }, 2000);
    s.timer.unref?.();
  }
}

/** Write pending entries now (batch scripts should call this before exiting). */
export function flushTranslationCache() {
  stores.forEach((s, pair) => {
    if (s.timer) clearTimeout(s.timer);
    s.timer = null;
    flush(pair);
  });
}

if (typeof process !== "undefined" && typeof process.once === "function") {
  process.once("beforeExit", () => flushTranslationCache());
}

export function cacheStats(): Record<string, number> {
  const out: Record<string, number> = {};
  stores.forEach((s, pair) => {
    out[pair] = Object.keys(s.data).length;
  });
  return out;
}
