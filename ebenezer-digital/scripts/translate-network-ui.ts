/**
 * Translate data/i18n/network-ui/en.json (the .net UI strings) → data/i18n/network-ui/{locale}.json.
 * Flat map { "English": "translation" }. Only missing keys are translated; existing ones are kept,
 * so the job is resumable and cheap to re-run after UI changes.
 *
 * Chain: cache → IndicTrans2 (Indic) → NLLB / Mozhi → Ollama, each result validated by
 * lib/translate/checks.ts. A string that fails every provider is NOT written (English fallback at runtime).
 *
 * Usage (always under the shared AI locks — see scripts/run-network-ui-translate.sh):
 *   npx tsx scripts/translate-network-ui.ts --budget-min=20 ta hi
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { flushTranslationCache, translateTexts } from "../lib/translate";
import type { ProviderName } from "../lib/translate/types";

const DIR = path.join(process.cwd(), "data/i18n/network-ui");
const ALL = ["hi", "ta", "te", "ml", "kn", "bn", "mr", "gu", "pa", "ur", "es", "fr", "ar", "de", "pt", "ru", "ja", "ko", "zh", "tr", "id"];
const PROVIDERS: ProviderName[] = ["cache", "indictrans2", "nllb", "mozhi", "ollama"];
const BATCH = 24;

const args = process.argv.slice(2);
const budgetMin = Number((args.find((a) => a.startsWith("--budget-min=")) || "--budget-min=20").split("=")[1]) || 20;
const locales = args.filter((a) => !a.startsWith("--")).map((s) => s.toLowerCase());
const targets = locales.length ? locales.filter((l) => ALL.includes(l)) : ALL;
const deadline = Date.now() + budgetMin * 60_000;

/**
 * Short nav words are ambiguous for MT ("Home" → "house"). Reuse the curated chrome strings the
 * other hosts already ship (messages/{ta,hi}.json, page-ui.json for the rest) for these keys.
 */
const GLOSSARY: Record<string, string[]> = {
  Home: ["shell.home", "chrome.home"],
  Search: ["shell.search", "chrome.search"],
  About: ["studio.about", "chrome.about", "shell.about"],
  Guides: ["chrome.guides"],
  Journal: ["shell.journal", "chrome.journal"],
  Store: ["shell.store"],
  Services: ["shell.services", "sections.services"],
  Tools: ["shell.tools"],
  Contact: ["shell.contact"],
  Privacy: ["pages.common.privacy", "common.privacy"],
  Terms: ["pages.common.terms", "common.terms"],
  Menu: ["pages.common.menu", "chrome.menu"],
  Close: ["pages.common.close", "chrome.close"],
};
function glossaryFor(locale: string): Record<string, string> {
  const sources: unknown[] = [];
  try {
    sources.push(JSON.parse(readFileSync(path.join(process.cwd(), `data/i18n/messages/${locale}.json`), "utf8")));
  } catch {
    /* only ta/hi have message packs */
  }
  try {
    const pageUi = JSON.parse(readFileSync(path.join(process.cwd(), "data/i18n/page-ui.json"), "utf8")) as Record<string, unknown>;
    if (pageUi[locale]) sources.push(pageUi[locale]);
  } catch {
    /* optional */
  }
  const get = (obj: unknown, dotted: string): string | undefined => {
    let cur: unknown = obj;
    for (const part of dotted.split(".")) {
      if (!cur || typeof cur !== "object") return undefined;
      cur = (cur as Record<string, unknown>)[part];
    }
    return typeof cur === "string" && cur.trim() ? cur.trim() : undefined;
  };
  const out: Record<string, string> = {};
  for (const [en, paths] of Object.entries(GLOSSARY)) {
    for (const src of sources) {
      const hit = paths.map((p) => get(src, p)).find(Boolean);
      if (hit) {
        out[en] = hit;
        break;
      }
    }
  }
  return out;
}

function load(file: string): Record<string, string> {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Record<string, string>;
  } catch {
    return {};
  }
}
function save(file: string, data: Record<string, string>) {
  const sorted = Object.fromEntries(Object.keys(data).sort().map((k) => [k, data[k]]));
  writeFileSync(`${file}.tmp`, JSON.stringify(sorted, null, 1) + "\n");
  renameSync(`${file}.tmp`, file); // atomic: the site re-reads on mtime change
}

async function main() {
  const en = JSON.parse(readFileSync(path.join(DIR, "en.json"), "utf8")) as { client: string[]; server: string[] };
  // Client strings first: they are the visible chrome on every page.
  const keys = Array.from(new Set([...en.client, ...en.server]));
  const failLog: Record<string, number> = {};
  for (const locale of targets) {
    const file = path.join(DIR, `${locale}.json`);
    const dict = existsSync(file) ? load(file) : {};
    const gloss = glossaryFor(locale);
    for (const [en, tr] of Object.entries(gloss)) if (keys.includes(en)) dict[en] = tr;
    // Hand-reviewed fixes for the indexable locales win over MT and the glossary.
    const overrides = (load(path.join(DIR, "overrides.json")) as unknown as Record<string, Record<string, string>>)[locale] || {};
    for (const [en, tr] of Object.entries(overrides)) if (keys.includes(en)) dict[en] = tr;
    if (Object.keys(gloss).length || Object.keys(overrides).length) save(file, dict);
    const missing = keys.filter((k) => !dict[k]);
    let done = 0;
    let fallback = 0;
    const providers: Record<string, number> = {};
    const t0 = Date.now();
    for (let i = 0; i < missing.length; i += BATCH) {
      if (Date.now() > deadline) {
        console.log(`[network-ui] budget reached during ${locale}; resume later`);
        save(file, dict);
        flushTranslationCache();
        printSummary(locale, keys.length, dict, done, fallback, providers, t0);
        return;
      }
      const chunk = missing.slice(i, i + BATCH);
      const res = await translateTexts({ texts: chunk, src: "en", tgt: locale, format: "text", providers: PROVIDERS });
      res.items.forEach((it, j) => {
        providers[it.provider] = (providers[it.provider] || 0) + 1;
        if (it.fallback) {
          fallback++;
          failLog[it.issues.slice(-1)[0] || "unknown"] = (failLog[it.issues.slice(-1)[0] || "unknown"] || 0) + 1;
          return;
        }
        if (it.provider === "passthrough") {
          dict[chunk[j]] = chunk[j];
          return;
        }
        dict[chunk[j]] = it.text;
        done++;
      });
      save(file, dict);
      flushTranslationCache();
    }
    printSummary(locale, keys.length, dict, done, fallback, providers, t0);
  }
  if (Object.keys(failLog).length) console.log(`[network-ui] last issues: ${JSON.stringify(failLog)}`);
}

function printSummary(
  locale: string,
  total: number,
  dict: Record<string, string>,
  done: number,
  fallback: number,
  providers: Record<string, number>,
  t0: number
) {
  const have = Object.keys(dict).length;
  console.log(
    `[network-ui] ${new Date().toISOString()} ${locale} total=${total} have=${have} missing=${total - have} new=${done} fallback=${fallback} providers=${JSON.stringify(providers)} s=${Math.round((Date.now() - t0) / 1000)}`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
