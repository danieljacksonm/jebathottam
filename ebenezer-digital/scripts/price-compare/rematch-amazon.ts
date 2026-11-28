/** Try Amazon.in matching again for price-compare products without an Amazon link (same strict rules / AI pick). */
process.env.PC_NO_MAIN = "1";
import fs from "fs";
import { PRODUCTS_FILE } from "../../lib/price-compare/paths";
import type { PcProduct } from "../../lib/price-compare/types";
(async () => {
  const { analyse, matchAmazon } = await import("./discover");
  const max = Number(process.argv.find((a) => a.startsWith("--max="))?.split("=")[1] || 80);
  const ps: PcProduct[] = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  let tried = 0, found = 0;
  for (const p of ps) {
    if (p.stores.amazon || !p.stores.flipkart?.title || tried >= max) continue;
    const s = analyse(p.category, p.stores.flipkart.url, p.stores.flipkart.title, p.brand, p.ramGb ? `${p.ramGb} GB RAM` : "", p.image);
    if (!s) continue;
    s.ramGb = p.ramGb; s.storageGb = p.storageGb;
    tried++;
    const m = await matchAmazon(s);
    if (m) {
      found++;
      const cur: PcProduct[] = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
      const x = cur.find((c) => c.id === p.id);
      if (x) { x.stores.amazon = { url: m.url, title: m.title, priceKind: "exact", matchedBy: m.by }; fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(cur, null, 1)); }
      console.log("+", p.name, p.variant || "", "→", m.title.slice(0, 80));
    }
  }
  console.log(`rematch: tried ${tried}, matched ${found}`);
})();
