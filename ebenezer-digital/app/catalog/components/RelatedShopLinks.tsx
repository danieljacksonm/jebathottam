import { listBestPages } from "@/lib/catalog/autopilot";

/**
 * Server component: contextual internal links from journal / news articles to the products host.
 * Renders nothing unless the article text clearly matches a shopping category.
 */
const MATCH: Record<string, { re: RegExp; label: string; path: string }> = {
  smartphones: { re: /\b(smartphones?|5g phones?|mobile phones?|android phones?|iphone)\b/i, label: "Smartphones on Amazon.in", path: "/smartphones" },
  laptops: { re: /\b(laptops?|notebooks?|chromebooks?)\b/i, label: "Laptops on Amazon.in", path: "/laptops" },
  headphones: { re: /\b(earbuds|headphones?|tws)\b/i, label: "Earbuds & headphones", path: "/headphones" },
  smartwatches: { re: /\b(smart ?watch(es)?|fitness bands?|wearables?)\b/i, label: "Smartwatches", path: "/smartwatches" },
  "power-banks": { re: /\bpower ?banks?\b/i, label: "Power banks", path: "/power-banks" },
  tablets: { re: /\b(tablets?|ipad)\b/i, label: "Tablets", path: "/tablets" },
  chargers: { re: /\b(fast charg(er|ing)|usb-c charger)\b/i, label: "Fast chargers", path: "/chargers" },
};
const SITE = "https://products.ebenezerdigital.com";

export function RelatedShopLinks({ text, className = "" }: { text: string; className?: string }) {
  const cats = Object.entries(MATCH).filter(([, m]) => m.re.test(text)).slice(0, 2);
  if (!cats.length) return null;
  const best = listBestPages();
  const links = cats.flatMap(([id, m]) => [
    { href: `${SITE}${m.path}`, label: m.label },
    ...best.filter((b) => b.categoryId === id).slice(0, 2).map((b) => ({ href: `${SITE}/best/${b.slug}`, label: b.title })),
  ]);
  return (
    <aside className={className} style={{ maxWidth: 760, margin: "2rem auto", padding: "1rem 1.25rem", border: "1px solid rgba(127,127,127,.3)", borderRadius: 12 }}>
      <p style={{ fontWeight: 600, marginBottom: 6 }}>Shopping for one? Honest picks on Ebenezer Products</p>
      <ul style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem", listStyle: "none", padding: 0, margin: 0 }}>
        {links.map((l) => (
          <li key={l.href}><a href={l.href} style={{ textDecoration: "underline" }}>{l.label} →</a></li>
        ))}
      </ul>
    </aside>
  );
}
