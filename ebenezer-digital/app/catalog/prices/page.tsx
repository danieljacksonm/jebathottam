import Link from "next/link";
import type { Metadata } from "next";
import { CatalogNav } from "../components/CatalogNav";
import { PC_CATEGORIES } from "@/lib/price-compare/types";
import { ago, compare, getLatest, getPcProducts } from "@/lib/price-compare/data";
import { PcCard, Disclosure, GeoScript } from "./components/ui";
import "./prices.css";

export const revalidate = 900;
const SITE = "https://products.ebenezerdigital.com";

export const metadata: Metadata = {
  title: "Price comparison — Amazon, Flipkart, Croma, Tata CLiQ & brand stores",
  description: "Compare phones, laptops, SSDs, RAM, monitors and earbuds across Amazon, Flipkart, Croma, Tata CLiQ and brand stores like OPPO, ASUS, Lenovo, HP and Dell. Real prices checked every 6 hours, lowest highlighted.",
  alternates: { canonical: `${SITE}/prices` },
};

export default function PricesHub() {
  const all = getPcProducts();
  const latest = getLatest();
  const cmps = new Map(all.map((p) => [p.id, compare(p)]));
  const live = all.reduce((n, p) => n + cmps.get(p.id)!.rows.filter((r) => r.state === "live").length, 0);
  const offers = all.reduce((n, p) => n + cmps.get(p.id)!.rows.length, 0);
  const lastRun = latest.runs?.[latest.runs.length - 1]?.finishedAt || latest.updatedAt;
  return (
    <>
      <GeoScript />
      <CatalogNav />
      <div className="c-page pz-page">
        <nav aria-label="Breadcrumb" className="pd-crumbs">
          <Link href="/">Products</Link><span aria-hidden="true">›</span><span aria-current="page">Price comparison</span>
        </nav>
        <header className="pz-hero">
          <div>
            <p className="pd-eyebrow">Price comparison</p>
            <h1 className="pz-h1">Same product. Every store. Lowest price first.</h1>
            <p className="pz-lede">
              Amazon, Flipkart, Croma, Tata CLiQ and the brand stores — OPPO, ASUS, Lenovo, HP, Dell — side by side for the exact
              variant you want. Prices from Amazon, Flipkart and OnePlus are read from their public pages every six hours. Stores we
              can&apos;t read automatically still get a direct link, marked “Check price”. We never guess a number.
            </p>
          </div>
          <dl className="pz-stats">
            <div><dt>Products</dt><dd>{all.length}</dd></div>
            <div><dt>Store offers</dt><dd>{offers}</dd></div>
            <div><dt>Live store prices</dt><dd>{live}</dd></div>
            <div><dt>Last refresh</dt><dd>{ago(lastRun)}</dd></div>
          </dl>
        </header>
        <nav className="pz-tabs" aria-label="Categories">
          {PC_CATEGORIES.map((c) => (
            <Link key={c.id} href={`/prices/${c.id}`}>{c.name} <span>{all.filter((p) => p.category === c.id).length}</span></Link>
          ))}
          <Link href="/prices/hosting">Domains &amp; hosting</Link>
        </nav>
        {PC_CATEGORIES.map((c) => {
          const items = all
            .filter((p) => p.category === c.id)
            .sort((a, b) => cmps.get(b.id)!.liveCount - cmps.get(a.id)!.liveCount)
            .slice(0, 8);
          if (!items.length) return null;
          return (
            <section key={c.id} className="pd-section" aria-labelledby={`h-${c.id}`}>
              <div className="pd-row-head">
                <h2 id={`h-${c.id}`} className="pd-h2">{c.name}</h2>
                <Link href={`/prices/${c.id}`} className="pd-link">All {c.name.toLowerCase()} →</Link>
              </div>
              <div className="pz-grid">
                {items.map((p) => <PcCard key={p.id} p={p} cmp={cmps.get(p.id)} />)}
              </div>
            </section>
          );
        })}
        <Disclosure />
      </div>
    </>
  );
}
