/**
 * Second pass for leaves the strict checks rejected (mostly tech/brand-heavy strings such as
 * "Laravel development", "SSL/TLS", "RSS"). Asks Gemini (then Groq) once more and accepts the
 * result when placeholders/HTML are intact and it is not an error/LLM-chatter reply; script ratio
 * may be low because product names stay Latin. Anything still failing keeps the English source.
 *   npx tsx scripts/fill-bundle-gaps.ts ar fr ...
 */
import { readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { checkTranslation } from "../lib/translate";
import { mask, unmask } from "../lib/translate/protect";
import { geminiProvider } from "../lib/translate/providers/gemini";
import { groqProvider } from "../lib/translate/providers/groq";

const ROOT = process.cwd();
const BUNDLES = ["data/i18n/messages", "data/i18n/host-pages"];
const RELAXABLE = /^(wrong-script|untranslated|length-ratio)/;
const HAS_LETTER = /\p{L}/u;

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

async function main() {
  for (const lang of process.argv.slice(2)) {
    for (const dir of BUNDLES) {
      const en = JSON.parse(readFileSync(path.join(ROOT, dir, "en.json"), "utf8"));
      const file = path.join(ROOT, dir, `${lang}.json`);
      const cur = JSON.parse(readFileSync(file, "utf8"));
      const gaps = leaves(en).filter((l) => typeof get(cur, l.path) !== "string");
      let filled = 0, english = 0;
      for (let i = 0; i < gaps.length; i += 20) {
        const batch = gaps.slice(i, i + 20);
        const masked = batch.map((b) => mask(b.en));
        let out: string[] | null = null;
        for (const p of [geminiProvider, groqProvider]) {
          try {
            out = await p.translate(masked.map((m) => m.text), "en", lang);
            break;
          } catch (e) {
            console.log(`  ${p.name}: ${(e as Error).message.slice(0, 80)}`);
          }
        }
        batch.forEach((b, k) => {
          const r = out ? unmask(out[k] ?? "", masked[k].values) : null;
          const issues = r ? checkTranslation(b.en, r, lang) : ["none"];
          if (r && r.trim() && issues.every((x) => RELAXABLE.test(x)) && !/repetition|error|empty/.test(issues.join())) {
            set(cur, b.path, r.trim());
            filled++;
            console.log(`  ${lang} ${b.path.join(".")}: ${JSON.stringify(b.en)} -> ${JSON.stringify(r.trim())}`);
          } else if (!HAS_LETTER.test(b.en) || true) {
            set(cur, b.path, b.en); // keep key present with English (brand/tech term)
            english++;
            console.log(`  ${lang} ${b.path.join(".")}: kept English ${JSON.stringify(b.en)} (${issues.join(" ")})`);
          }
        });
      }
      writeFileSync(file + ".tmp", JSON.stringify(cur, null, 2) + "\n");
      renameSync(file + ".tmp", file);
      console.log(`GAPS ${lang} ${dir}: ${gaps.length} gaps, ${filled} relaxed-accepted, ${english} English`);
    }
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
