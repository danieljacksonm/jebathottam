/**
 * Canaan Travel Hub (~/agntix-template) translation into overlay locales.
 *   1. messages/en.json -> messages/{lang}.json (next-intl UI), resumable
 *   2. DB content export (/tmp/canaan-src.json: destinations + places) -> /tmp/canaan-tr/{lang}.json
 *      (imported into ContentTranslation by scripts/import-canaan-translations.py)
 * Same RAM gate / provider chain / checks as translate-site-bundles.ts.
 *   npx tsx scripts/translate-canaan.ts [--ui-only|--db-only] ml te kn ar fr de es
 */
import { buildLockHeld } from "../lib/build-lock";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import { checkTranslation, flushTranslationCache, translateTexts } from "../lib/translate";
import { EXTRA_LLM_NAMES } from "../lib/translate/providers/extra";
import { INDICTRANS2_LANGS } from "../lib/translate/languages";
import type { ProviderName } from "../lib/translate/types";

const CANAAN = "/home/dani/agntix-template";
const BATCH = 25;
const MIN_AVAIL_MB = Number(process.env.MIN_AVAIL_MB || 1000);
const args = process.argv.slice(2);
const uiOnly = args.includes("--ui-only");
const dbOnly = args.includes("--db-only");
const langs = args.filter((a) => !a.startsWith("--"));
const HAS_LETTER = /\p{L}/u;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function memAvail(): number {
  const m = /MemAvailable:\s+(\d+)/.exec(readFileSync("/proc/meminfo", "utf8"));
  return m ? Math.round(Number(m[1]) / 1024) : 0;
}
function buildRunning(): boolean {
  if (buildLockHeld()) return true;
  for (const pid of readdirSync("/proc")) {
    if (!/^\d+$/.test(pid)) continue;
    let argv: string[];
    try {
      argv = readFileSync(`/proc/${pid}/cmdline`, "utf8").split("\0").filter(Boolean);
    } catch {
      continue;
    }
    if (!argv.length || !/(^|\/)node$/.test(argv[0])) continue;
    const i = argv.findIndex((a) => /(^|\/)next$/.test(a));
    if (i >= 0 && argv[i + 1] === "build") return true;
  }
  return false;
}
async function gate() {
  let warned = false;
  while (buildRunning() || memAvail() < MIN_AVAIL_MB) {
    if (!warned) console.log(`[gate] paused (build=${buildRunning()} avail=${memAvail()}MB) ${new Date().toISOString()}`);
    warned = true;
    await sleep(30_000);
  }
  if (warned) console.log(`[gate] resumed (avail=${memAvail()}MB) ${new Date().toISOString()}`);
}
function saveJson(file: string, data: unknown) {
  writeFileSync(file + ".tmp", JSON.stringify(data, null, 2) + "\n");
  renameSync(file + ".tmp", file);
}
type Leaf = { path: (string | number)[]; en: string };
function leaves(o: unknown, p: (string | number)[] = [], out: Leaf[] = []): Leaf[] {
  if (typeof o === "string") out.push({ path: p, en: o });
  else if (Array.isArray(o)) o.forEach((v, i) => leaves(v, [...p, i], out));
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) leaves(v, [...p, k], out);
  return out;
}
const get = (o: any, p: (string | number)[]) => p.reduce((c, k) => c?.[k], o);
function set(o: any, p: (string | number)[], v: string) {
  let c = o;
  for (let i = 0; i < p.length - 1; i++) {
    if (c[p[i]] == null || typeof c[p[i]] !== "object") c[p[i]] = typeof p[i + 1] === "number" ? [] : {};
    c = c[p[i]];
  }
  c[p[p.length - 1]] = v;
}

async function translateMany(texts: string[], lang: string, bulk: boolean, onBatch: (i: number, out: (string | null)[], by: string[]) => void) {
  // UI copy: best models first. Bulk DB place/destination text: Gemini 3.1 Flash-Lite first, then Groq (
  // limits), saving the small Gemini/Cohere free quotas for UI copy.
  const providers: ProviderName[] = INDICTRANS2_LANGS.has(lang)
    ? ["cache", "indictrans2", ...(bulk ? (["gemini-lite", "groq", "cohere", ...EXTRA_LLM_NAMES] as ProviderName[]) : (["gemini", "cohere", "gemini-lite", "groq", ...EXTRA_LLM_NAMES] as ProviderName[]))]
    : ["cache", ...(bulk ? (["gemini-lite", "groq", "cohere", ...EXTRA_LLM_NAMES, "openrouter"] as ProviderName[]) : (["gemini", "cohere", "gemini-lite", "openrouter", "groq", ...EXTRA_LLM_NAMES] as ProviderName[]))];
  for (let i = 0; i < texts.length; i += BATCH) {
    await gate();
    const res = await translateTexts({ texts: texts.slice(i, i + BATCH), src: "en", tgt: lang, providers });
    onBatch(i, res.items.map((it) => (it.fallback ? null : it.text)), res.items.map((it) => it.provider));
    flushTranslationCache();
  }
}

async function main() {
  const stats: Record<string, any> = {};
  for (const lang of langs) {
    const st: Record<string, number> = { uiTotal: 0, uiTranslated: 0, uiFailed: 0, dbTotal: 0, dbTranslated: 0, dbFailed: 0 };
    stats[lang] = st;
    if (!dbOnly) {
      const en = JSON.parse(readFileSync(`${CANAAN}/messages/en.json`, "utf8"));
      const file = `${CANAAN}/messages/${lang}.json`;
      const cur = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
      // Start from a full English copy so next-intl never misses a key; replace with translations.
      const out = JSON.parse(JSON.stringify(en));
      const todo: Leaf[] = [];
      for (const lf of leaves(en)) {
        st.uiTotal++;
        const have = get(cur, lf.path);
        if (!HAS_LETTER.test(lf.en)) continue;
        if (typeof have === "string" && have.trim() && have !== lf.en && checkTranslation(lf.en, have, lang).length === 0) {
          set(out, lf.path, have);
          st.uiTranslated++;
          continue;
        }
        todo.push(lf);
      }
      console.log(`${lang} ui: ${todo.length} to translate`);
      await translateMany(todo.map((t) => t.en), lang, false, (i, res, by) => {
        res.forEach((t, k) => {
          const lf = todo[i + k];
          if (t === null) {
            st.uiFailed++;
            console.log(`  FAIL ui ${lf.path.join(".")}`);
          } else {
            set(out, lf.path, t);
            st.uiTranslated++;
            st[by[k]] = (st[by[k]] || 0) + 1;
          }
        });
        saveJson(file, out);
        console.log(`  ${lang} ui ${Math.min(i + BATCH, todo.length)}/${todo.length}`);
      });
      saveJson(file, out);
    }
    if (!uiOnly) {
      const src = JSON.parse(readFileSync("/tmp/canaan-src.json", "utf8")) as { entity: string; id: string; field: string; en: string }[];
      mkdirSync("/tmp/canaan-tr", { recursive: true });
      const file = `/tmp/canaan-tr/${lang}.json`;
      const done: Record<string, { en: string; t: string; by: string }> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
      const todo = src.filter((r) => HAS_LETTER.test(r.en) && done[`${r.entity}:${r.id}:${r.field}`]?.en !== r.en);
      st.dbTotal = src.length;
      console.log(`${lang} db: ${todo.length} to translate`);
      await translateMany(todo.map((t) => t.en), lang, true, (i, res, by) => {
        res.forEach((t, k) => {
          const r = todo[i + k];
          if (t === null) st.dbFailed++;
          else done[`${r.entity}:${r.id}:${r.field}`] = { en: r.en, t, by: by[k] };
        });
        saveJson(file, done);
        console.log(`  ${lang} db ${Math.min(i + BATCH, todo.length)}/${todo.length}`);
      });
      st.dbTranslated = Object.keys(done).length;
    }
    console.log(`DONE ${lang} ${JSON.stringify(st)}`);
    writeFileSync("/tmp/canaan-stats.json", JSON.stringify(stats, null, 2));
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
