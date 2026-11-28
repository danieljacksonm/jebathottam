/**
 * Translate catalog product detail copy into Tamil for /ta/p/... pages.
 * Free AI chain only (lib/ai-chain). Keeps brand/model names as-is.
 *   npx tsx scripts/translate-product-pages-ta.ts [--force] [--limit=N]
 */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "./load-project-env";
loadProjectEnv();
import { aiComplete } from "../lib/ai-chain";
import { listActiveProducts } from "../lib/catalog/query";
import { hashOf, overlayFile, productSource, type BuyerOverlay } from "../lib/catalog/buyer-i18n";

const force = process.argv.includes("--force");
const limitArg = process.argv.find((a) => a.startsWith("--limit="));
const limit = limitArg ? Number(limitArg.slice(8)) : 0;

const SYS = `You translate Indian product shopping text from English into Tamil for ordinary buyers in Tamil Nadu.
Write natural, simple, everyday written Tamil — like a friendly shop assistant. Short sentences. Avoid heavy literary words.
Keep brand names, model names, chip names, numbers, units and symbols exactly as given (POCO X6 5G, Dimensity 7300, 8GB, 7000mAh, 120Hz, 67W, ₹15,000, OIS, AMOLED, 5G, UPI, Full HD+, Snapdragon, Exynos, RAM, SSD).
Common tech words may stay in Tamil script (பேட்டரி, கேமரா, டிஸ்ப்ளே, சார்ஜிங், சாஃப்ட்வேர்) or English.
Do not add, remove or soften any fact. Do not invent specs. Keep array lengths the same.
Return ONLY a JSON object: keys are product ids, each value is { shortDescription, verdict, pros, cons, bestFor, notIdealFor }.`;

async function trBatch(obj: Record<string, unknown>): Promise<{ out: Record<string, any>; provider: string }> {
  let lastErr = "";
  for (let i = 0; i < 3; i++) {
    try {
      const r = await aiComplete(
        [
          { role: "system", content: SYS },
          { role: "user", content: JSON.stringify(obj, null, 1) },
        ],
        { tier: "strong", json: true, maxTokens: 8000 } as never
      );
      const m = r.text.match(/\{[\s\S]*\}/);
      const out = JSON.parse(m ? m[0] : r.text) as Record<string, any>;
      const ids = Object.keys(obj);
      const ok = ids.every((id) => {
        const o = out[id];
        return o && typeof o.shortDescription === "string" && Array.isArray(o.pros) && Array.isArray(o.cons);
      });
      const tamil = /[\u0B80-\u0BFF]/.test(JSON.stringify(out));
      if (ok && tamil) return { out, provider: r.provider };
      lastErr = `bad shape/tamil from ${r.provider}`;
    } catch (e) {
      lastErr = (e as Error).message.slice(0, 160);
    }
  }
  throw new Error(lastErr);
}

async function main() {
  const file = overlayFile("ta");
  let ov: BuyerOverlay = { best: {}, compare: {}, products: {} };
  try {
    ov = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {}
  const save = () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + ".tmp", JSON.stringify(ov, null, 1));
    fs.renameSync(file + ".tmp", file);
  };

  let products = listActiveProducts().filter((p) => p.verdict || (p.pros && p.pros.length) || p.shortDescription);
  products = products.filter((p) => force || ov.products[p.id]?.sourceHash !== hashOf(productSource(p)));
  if (limit > 0) products = products.slice(0, limit);
  console.log(`to translate: ${products.length}`);

  for (let i = 0; i < products.length; i += 4) {
    const batch = products.slice(i, i + 4);
    const src = Object.fromEntries(batch.map((p) => [p.id, productSource(p)]));
    try {
      const { out, provider } = await trBatch(src);
      for (const p of batch) {
        const o = out[p.id];
        if (!o) continue;
        ov.products[p.id] = {
          shortDescription: String(o.shortDescription || "").slice(0, 280),
          verdict: o.verdict ? String(o.verdict) : undefined,
          pros: (o.pros || []).map(String).slice(0, 4),
          cons: (o.cons || []).map(String).slice(0, 3),
          bestFor: (o.bestFor || []).map(String).slice(0, 4),
          notIdealFor: (o.notIdealFor || []).map(String).slice(0, 3),
          sourceHash: hashOf(productSource(p)),
        };
      }
      save();
      console.log(`ok ${i + 1}-${i + batch.length}/${products.length} (${provider})`);
    } catch (e) {
      console.log(`fail ${i}: ${(e as Error).message}`);
    }
  }
  console.log(`done products=${Object.keys(ov.products).length}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
