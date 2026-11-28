/** Create/refresh the buyer-intent "best X" pages (data/catalog-best-pages.json); intros by the free AI chain from listed products only. */
import fs from "fs";
import path from "path";
import { loadProjectEnv } from "../load-project-env";
loadProjectEnv();
import { aiComplete } from "../../lib/ai-chain";
import { bandsAtOrBelow, type BestPage } from "../../lib/catalog/autopilot";

const PAGES = [
  { slug: "best-earbuds-under-2000", categoryId: "headphones", band: "under-2000", title: "Best earbuds under ₹2,000 in India" },
  { slug: "best-power-bank", categoryId: "power-banks", band: "under-5000", title: "Best power banks in India (10000mAh & 20000mAh)" },
  { slug: "best-smartwatch-under-3000", categoryId: "smartwatches", band: "under-3000", title: "Best smartwatches under ₹3,000 in India" },
  { slug: "best-phone-under-10000", categoryId: "smartphones", band: "under-10k", title: "Best phones under ₹10,000 in India" },
];
const FILE = path.join(process.cwd(), "data", "catalog-best-pages.json");

(async () => {
  const cat = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "catalog.json"), "utf8"));
  const pages: BestPage[] = JSON.parse(fs.readFileSync(FILE, "utf8"));
  for (const d of PAGES) {
    const items = cat.products.filter((p: any) => p.status === "active" && p.asin && p.categoryId === d.categoryId && bandsAtOrBelow(d.band).includes(p.budgetBand));
    console.log(d.slug, items.length, "products");
    if (items.length < 3) continue;
    const facts = items.map((p: any) => `- ${p.name}: ${p.pros.join("; ")}`).join("\n");
    const { text } = await aiComplete(
      [
        { role: "system", content: "You write honest buying-guide intros for Indian shoppers. Use ONLY the facts given. No prices, no ratings, no superlatives you can't back. JSON only." },
        { role: "user", content: `Guide: ${d.title}\nProducts we list:\n${facts}\nReturn JSON {"intro": two short paragraphs (who should buy what, what to compare), "checklist": [5 things to check on the Amazon listing before buying]}` },
      ],
      { tier: "strong", json: true, maxTokens: 700, temperature: 0.3 },
    );
    const w = JSON.parse(text.replace(/^```(json)?|```$/g, "").trim());
    const page: BestPage = { slug: d.slug, categoryId: d.categoryId, band: d.band, title: d.title, intro: String(w.intro).slice(0, 2500), checklist: (w.checklist || []).slice(0, 6), updatedAt: new Date().toISOString() };
    const i = pages.findIndex((p) => p.slug === d.slug);
    if (i >= 0) pages[i] = page; else pages.push(page);
  }
  fs.writeFileSync(FILE, JSON.stringify(pages, null, 1));
  console.log("best pages:", pages.map((p) => p.slug).join(", "));
})();
