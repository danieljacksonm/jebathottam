/**
 * Translate data/i18n/host-pages/en.json → ta.json and hi.json.
 * Chain: cache → IndicTrans2 → Ollama → Groq (if not cooling down). No MyMemory.
 */
import { readFileSync, writeFileSync } from "fs";
import { flushTranslationCache, translateTexts } from "../lib/translate";

type Json = string | { [k: string]: Json };

function flatten(node: Json, path: string[] = []): { path: string[]; text: string }[] {
  if (typeof node === "string") return [{ path, text: node }];
  return Object.entries(node).flatMap(([k, v]) => flatten(v, path.concat(k)));
}

function apply(base: Json, entries: { path: string[]; text: string }[], texts: string[]): Json {
  const out = JSON.parse(JSON.stringify(base)) as Json;
  entries.forEach((e, i) => {
    let cur: Json = out;
    for (let p = 0; p < e.path.length - 1; p++) {
      cur = (cur as { [k: string]: Json })[e.path[p]];
    }
    (cur as { [k: string]: Json })[e.path[e.path.length - 1]] = texts[i];
  });
  return out;
}

async function main() {
  const en = JSON.parse(readFileSync("data/i18n/host-pages/en.json", "utf8")) as Json;
  const entries = flatten(en);
  const locales = (process.argv.slice(2).length ? process.argv.slice(2) : ["ta", "hi"]).map((s) => s.toLowerCase());
  for (const locale of locales) {
    const result = await translateTexts({
      texts: entries.map((e) => e.text),
      src: "en",
      tgt: locale,
      format: "text",
      providers: ["cache", "indictrans2", "ollama"],
    });
    const texts = result.items.map((item, i) => (item.fallback ? entries[i].text : item.text));
    const fallback = result.items.filter((i) => i.fallback).length;
    const providers = result.items.reduce<Record<string, number>>((acc, i) => {
      acc[i.provider] = (acc[i.provider] || 0) + 1;
      return acc;
    }, {});
    writeFileSync(
      `data/i18n/host-pages/${locale}.json`,
      JSON.stringify(apply(en, entries, texts), null, 2) + "\n"
    );
    console.log(`[host-pages] ${locale} strings=${entries.length} fallback=${fallback} providers=${JSON.stringify(providers)} ms=${result.ms}`);
  }
  flushTranslationCache();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
