/**
 * Bulk-translate the Ebenezer studio bundles:
 *   data/i18n/messages/en.json   -> data/i18n/messages/{lang}.json   (shell, home, studio, pages, services, journal)
 *   data/i18n/host-pages/en.json -> data/i18n/host-pages/{lang}.json (info / journal / news host chrome)
 * Only missing / English-copied / check-failing leaves are translated, so it is resumable.
 * Indic: IndicTrans2 draft -> LLM polish (Gemini -> Cohere -> Gemini Lite -> OpenRouter -> Groq), polished output must pass checks.
 * Others: Gemini -> Cohere Command A Translate -> Gemini Lite -> OpenRouter -> Groq. Every output validated by lib/translate/checks.ts.
 * RAM gate: pauses while any `next build` runs or MemAvailable < MIN_AVAIL_MB.
 *   npx tsx scripts/translate-site-bundles.ts ml te kn ar fr de es [--no-polish]
 */
import { buildLockHeld } from "../lib/build-lock";
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { checkTranslation, flushTranslationCache, translateTexts } from "../lib/translate";
import { INDICTRANS2_LANGS } from "../lib/translate/languages";
import { mask, unmask } from "../lib/translate/protect";
import { cohereProvider } from "../lib/translate/providers/cohere";
import { geminiLiteProvider, geminiProvider } from "../lib/translate/providers/gemini";
import { groqProvider } from "../lib/translate/providers/groq";
import { openrouterProvider } from "../lib/translate/providers/openrouter";
import type { ProviderName } from "../lib/translate/types";
import { EXTRA_LLM_NAMES } from "../lib/translate/providers/extra";

const ROOT = process.cwd();
const BUNDLES = ["data/i18n/messages", "data/i18n/host-pages"];
const BATCH = 25;
const MIN_AVAIL_MB = Number(process.env.MIN_AVAIL_MB || 1000);
const args = process.argv.slice(2);
const noPolish = args.includes("--no-polish");
const langs = args.filter((a) => !a.startsWith("--"));
const HAS_LETTER = /\p{L}/u;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function memAvail(): number {
  const m = /MemAvailable:\s+(\d+)/.exec(readFileSync("/proc/meminfo", "utf8"));
  return m ? Math.round(Number(m[1]) / 1024) : 0;
}
/** True when a real `next build` process exists (argv: node .../next build), not shell loops mentioning it. */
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
    if (!warned) console.log(`[gate] paused (build=${buildRunning()} avail=${memAvail()}MB)`);
    warned = true;
    await sleep(30_000);
  }
  if (warned) console.log(`[gate] resumed (avail=${memAvail()}MB)`);
}

type Leaf = { path: (string | number)[]; en: string };
function leaves(o: unknown, p: (string | number)[] = [], out: Leaf[] = []): Leaf[] {
  if (typeof o === "string") out.push({ path: p, en: o });
  else if (Array.isArray(o)) o.forEach((v, i) => leaves(v, [...p, i], out));
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) leaves(v, [...p, k], out);
  return out;
}
function get(o: unknown, p: (string | number)[]): unknown {
  let c: any = o;
  for (const k of p) c = c?.[k];
  return c;
}
function set(o: any, p: (string | number)[], v: string) {
  let c = o;
  for (let i = 0; i < p.length - 1; i++) {
    const k = p[i];
    if (c[k] === undefined || c[k] === null || typeof c[k] !== "object") c[k] = typeof p[i + 1] === "number" ? [] : {};
    c = c[k];
  }
  c[p[p.length - 1]] = v;
}
function saveJson(file: string, data: unknown) {
  writeFileSync(file + ".tmp", JSON.stringify(data, null, 2) + "\n");
  renameSync(file + ".tmp", file);
}

/** LLM polish of IndicTrans2 drafts; per-string fallback to draft when the polish fails checks. */
async function polish(src: string[], drafts: string[], tgt: string): Promise<{ text: string; by: string }[]> {
  const ms = src.map((s) => mask(s));
  const md = drafts.map((d, i) => {
    // re-mask the draft with the same token values so the LLM sees identical tokens
    let t = d;
    ms[i].values.forEach((v, k) => (t = t.split(v).join(`[${k}]`)));
    return t;
  });
  for (const p of [geminiProvider, cohereProvider, geminiLiteProvider, openrouterProvider, groqProvider]) {
    if (!(await p.available())) continue;
    try {
      const out = await p.polish(ms.map((m) => m.text), md, "en", tgt);
      return out.map((o, i) => {
        const r = unmask(o, ms[i].values);
        if (r && checkTranslation(src[i], r, tgt).length === 0) return { text: r.trim(), by: `${p.name}-polish` };
        return { text: drafts[i], by: "indictrans2" };
      });
    } catch (e) {
      console.log(`  polish ${p.name} failed: ${(e as Error).message.slice(0, 100)}`);
    }
  }
  return drafts.map((d) => ({ text: d, by: "indictrans2" }));
}

async function main() {
  const stats: Record<string, Record<string, number>> = {};
  for (const lang of langs) {
    const indic = INDICTRANS2_LANGS.has(lang);
    const providers: ProviderName[] = indic
      ? ["cache", "indictrans2", "gemini", "cohere", "gemini-lite", "openrouter", "groq", ...EXTRA_LLM_NAMES]
      : ["cache", "gemini", "cohere", "gemini-lite", "openrouter", "groq", ...EXTRA_LLM_NAMES];
    const st: Record<string, number> = { total: 0, kept: 0, translated: 0, failed: 0 };
    stats[lang] = st;
    for (const dir of BUNDLES) {
      const en = JSON.parse(readFileSync(path.join(ROOT, dir, "en.json"), "utf8"));
      const file = path.join(ROOT, dir, `${lang}.json`);
      let cur: any = {};
      if (existsSync(file)) {
        try {
          cur = JSON.parse(readFileSync(file, "utf8"));
        } catch {
          cur = {};
        }
      }
      // drop old placeholder stubs ({"_meta":...} etc.) that are not part of the en tree
      const out: any = {};
      const todo: Leaf[] = [];
      for (const lf of leaves(en)) {
        st.total++;
        const have = get(cur, lf.path);
        if (!HAS_LETTER.test(lf.en)) {
          set(out, lf.path, lf.en);
          continue;
        }
        if (typeof have === "string" && have.trim() && (have !== lf.en || !/\p{L}{4,}/u.test(lf.en)) && checkTranslation(lf.en, have, lang).length === 0) {
          set(out, lf.path, have);
          st.kept++;
          continue;
        }
        todo.push(lf);
      }
      console.log(`${lang} ${dir}: ${todo.length} to translate`);
      for (let i = 0; i < todo.length; i += BATCH) {
        await gate();
        const batch = todo.slice(i, i + BATCH);
        const res = await translateTexts({ texts: batch.map((b) => b.en), src: "en", tgt: lang, providers });
        let finals = res.items.map((it) => ({ text: it.text, by: it.provider as string, fallback: it.fallback, issues: it.issues }));
        if (indic && !noPolish) {
          const idx = finals.map((f, k) => (f.by === "indictrans2" ? k : -1)).filter((k) => k >= 0);
          if (idx.length) {
            const pol = await polish(idx.map((k) => batch[k].en), idx.map((k) => finals[k].text), lang);
            idx.forEach((k, j) => (finals[k] = { ...finals[k], text: pol[j].text, by: pol[j].by }));
          }
        }
        finals.forEach((f, k) => {
          if (f.fallback) {
            st.failed++;
            console.log(`  FAIL ${batch[k].path.join(".")}: ${f.issues.slice(-3).join(" ")}`);
            return;
          }
          set(out, batch[k].path, f.text);
          st.translated++;
          st[f.by] = (st[f.by] || 0) + 1;
        });
        // keep untouched keys from current file merged in, save progress
        saveJson(file, out);
        flushTranslationCache();
        console.log(`  ${lang} ${dir} ${Math.min(i + BATCH, todo.length)}/${todo.length}`);
      }
      saveJson(file, out);
    }
    console.log(`DONE ${lang} ${JSON.stringify(st)}`);
  }
  flushTranslationCache();
  writeFileSync("/tmp/site-bundle-stats.json", JSON.stringify(stats, null, 2));
  console.log(JSON.stringify(stats));
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
