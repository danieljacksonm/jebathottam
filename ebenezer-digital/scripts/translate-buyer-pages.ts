/**
 * Translate /best and /compare buyer pages (plus their products' verdict/pros/cons) into Tamil.
 *   npx tsx scripts/translate-buyer-pages.ts [--force] [--only=slug,slug]
 * Writes data/i18n/buyer-ta.json. Skips entries whose English is unchanged (sourceHash).
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
loadProjectEnv();
import { aiComplete } from "../lib/ai-chain";
import { getBestPage } from "../lib/catalog/autopilot";
import { COMPARE_PAGES, BEST_EDITORIAL } from "../lib/catalog/editorial";
import { bandsAtOrBelow } from "../lib/catalog/autopilot";
import { getBestOffer, getProductById, getProductsByCategory } from "../lib/catalog/query";
import { bestSource, compareSource, hashOf, overlayFile, productSource, type BuyerOverlay } from "../lib/catalog/buyer-i18n";

const LOC = (process.argv.find((a) => a.startsWith("--locale="))?.slice(9) || "ta").toLowerCase();
const BEST = ["smartphones-under-15k", "smartphones-under-20k"];
const force = process.argv.includes("--force");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");

const SYS_TA = `You translate Indian shopping-guide text from English into Tamil for ordinary buyers in Tamil Nadu.
Write natural, simple, everyday written Tamil — the way a friendly shop assistant would explain it. Short sentences. Avoid heavy Sanskrit or literary words.
Keep brand names, model names, chip names, numbers, units and symbols exactly as given (POCO X6 5G, Dimensity 7300, 8GB, 7000mAh, 120Hz, 67W, ₹15,000, OIS, AMOLED, 5G, UPI, Full HD+).
Common tech words Tamil people say in English may be written in Tamil script (பேட்டரி, கேமரா, டிஸ்ப்ளே, சார்ஜிங், சாஃப்ட்வேர்) or kept in English.
Do not add, remove or soften any fact. Do not add opinions. Keep paragraph breaks (blank lines) where the source has them.
Return ONLY a JSON object with exactly the same keys and the same structure (arrays stay arrays), values in Tamil.`;

const SYS_HI = `You translate Indian shopping-guide text from English into Hindi (Devanagari) for ordinary buyers.
Write natural, simple, everyday Hindi — the way a friendly shop assistant would explain it. Short sentences. Avoid heavy Sanskrit-heavy literary style.
Keep brand names, model names, chip names, numbers, units and symbols exactly as given (POCO X6 5G, Dimensity 7300, 8GB, 7000mAh, 120Hz, 67W, ₹15,000, OIS, AMOLED, 5G, UPI, Full HD+).
Common tech words may stay in English or use common Hindi forms (बैटरी, कैमरा, डिस्प्ले, चार्जिंग, सॉफ़्टवेयर).
Do not add, remove or soften any fact. Do not add opinions. Keep paragraph breaks (blank lines) where the source has them.
Return ONLY a JSON object with exactly the same keys and the same structure (arrays stay arrays), values in Hindi.`;

const SYS = LOC === "hi" ? SYS_HI : SYS_TA;

async function tr<T>(obj: T): Promise<{ out: T; provider: string }> {
  let lastErr = "";
  for (let i = 0; i < 3; i++) {
    try {
      const r = await aiComplete(
        [{ role: "system", content: SYS }, { role: "user", content: JSON.stringify(obj, null, 1) }],
        { tier: "strong", json: true, maxTokens: 6000 } as never
      );
      const m = r.text.match(/\{[\s\S]*\}/);
      const out = JSON.parse(m ? m[0] : r.text) as T;
      const keysOk = Object.keys(obj as object).every((k) => (obj as Record<string, unknown>)[k] === undefined || (out as Record<string, unknown>)[k] !== undefined);
      const scriptOk = LOC === "hi" ? /[\u0900-\u097F]/.test(JSON.stringify(out)) : /[\u0B80-\u0BFF]/.test(JSON.stringify(out));
      if (keysOk && scriptOk) return { out, provider: r.provider };
      lastErr = `bad shape/script from ${r.provider}`;
    } catch (e) {
      lastErr = (e as Error).message.slice(0, 160);
    }
  }
  throw new Error(lastErr);
}

async function main() {
  const file = overlayFile(LOC);
  let ov: BuyerOverlay = { best: {}, compare: {}, products: {} };
  try { ov = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const save = () => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file + ".tmp", JSON.stringify(ov, null, 1)); fs.renameSync(file + ".tmp", file); };
  const productIds = new Set<string>();

  for (const slug of BEST) {
    const p = getBestPage(slug);
    if (!p) continue;
    const bands = bandsAtOrBelow(p.band);
    getProductsByCategory(p.categoryId).filter((x) => x.asin && x.budgetBand && bands.includes(x.budgetBand) && getBestOffer(x.id)).forEach((x) => productIds.add(x.id));
    (BEST_EDITORIAL[slug]?.verdictPicks || []).forEach((id) => productIds.add(id));
    if (only && !only.includes(slug)) continue;
    const src = bestSource(p); const h = hashOf(src);
    if (!force && ov.best[slug]?.sourceHash === h) { console.log(`best ${slug}: up to date`); continue; }
    const { out, provider } = await tr({ ...src, description: p.intro.split("\n")[0].slice(0, 200) });
    ov.best[slug] = { ...(out as object), description: String((out as { description: string }).description).slice(0, 170), sourceHash: h } as never;
    save(); console.log(`best ${slug}: ok (${provider})`);
  }
  for (const c of COMPARE_PAGES) {
    productIds.add(c.a); productIds.add(c.b);
    if (only && !only.includes(c.slug)) continue;
    const src = compareSource(c); const h = hashOf(src);
    if (!force && ov.compare[c.slug]?.sourceHash === h) { console.log(`compare ${c.slug}: up to date`); continue; }
    const { out, provider } = await tr({ ...src, short: c.title.split(":")[0] });
    ov.compare[c.slug] = { ...(out as object), sourceHash: h } as never;
    save(); console.log(`compare ${c.slug}: ok (${provider})`);
  }
  // Products in small batches.
  const todo = [...productIds].map((id) => getProductById(id)).filter(Boolean).filter((p) => force || ov.products[p!.id]?.sourceHash !== hashOf(productSource(p!)));
  for (let i = 0; i < todo.length; i += 6) {
    const batch = todo.slice(i, i + 6);
    const src = Object.fromEntries(batch.map((p) => [p!.id, productSource(p!)]));
    try {
      const { out, provider } = await tr(src);
      for (const p of batch) {
        const o = (out as Record<string, { verdict?: string; pros: string[]; cons: string[] }>)[p!.id];
        if (o && Array.isArray(o.pros) && Array.isArray(o.cons)) ov.products[p!.id] = { ...o, sourceHash: hashOf(productSource(p!)) };
      }
      save(); console.log(`products ${i + 1}-${i + batch.length}/${todo.length}: ok (${provider})`);
    } catch (e) {
      console.log(`products batch ${i}: ${(e as Error).message}`);
    }
  }
  console.log(`done: best=${Object.keys(ov.best).length} compare=${Object.keys(ov.compare).length} products=${Object.keys(ov.products).length}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
