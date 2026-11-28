/** Re-validate stored matches with the current rules (no network): drop Amazon matches that no longer pass, clean names. */
process.env.PC_NO_MAIN = "1";
import fs from "fs";
import { PRODUCTS_FILE } from "../../lib/price-compare/paths";
import type { PcProduct } from "../../lib/price-compare/types";
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
(async () => {
  const { analyse, amazonMatches, displayName } = await import("./discover");
  const ps: PcProduct[] = JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf8"));
  let dropped = 0;
  for (const p of ps) {
    const fk = p.stores.flipkart;
    if (!fk?.title) continue;
    const s = analyse(p.category, fk.url, fk.title, p.brand, p.ramGb ? `${p.ramGb} GB RAM` : "", p.image);
    if (!s) continue;
    s.ramGb = p.ramGb; s.storageGb = p.storageGb;
    const dn = displayName(s);
    p.name = dn.name;
    const a = p.stores.amazon;
    if (a?.title && a.matchedBy === "rules" && !amazonMatches(s, { asin: "", title: a.title, sponsored: false })) {
      console.log("drop amazon:", p.name, p.variant, "<>", a.title.slice(0, 80));
      delete p.stores.amazon; dropped++;
    }
  }
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(ps, null, 1));
  console.log("rechecked", ps.length, "dropped", dropped);
})();
