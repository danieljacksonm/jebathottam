import type { Metadata } from "next";
import Link from "next/link";
import { CatalogNav } from "../components/CatalogNav";
import { ProductCard } from "../components/ProductCard";
import { getProductById, listActiveProducts, getCategory, formatINR } from "@/lib/catalog/query";
import { listBestPages, listPriceDrops } from "@/lib/catalog/autopilot";
import { COMPARE_PAGES } from "@/lib/catalog/editorial";

export const dynamic = "force-dynamic";
const SITE = "https://products.ebenezerdigital.com";

export const metadata: Metadata = {
  title: "Best products by budget in India — buying guides",
  description: "Honest 'best under ₹X' buying guides for phones, earbuds, laptops and more on Amazon.in, plus newly added products and real price drops.",
  alternates: { canonical: `${SITE}/best` },
};

export default function BestIndex() {
  const pages = listBestPages();
  const drops = listPriceDrops().map((d) => ({ ...d, p: getProductById(d.productId) })).filter((d) => d.p && d.p.status === "active");
  const fresh = listActiveProducts()
    .filter((p) => p.asin && (p as any).createdAt)
    .sort((a, b) => String((b as any).createdAt).localeCompare(String((a as any).createdAt)))
    .slice(0, 6);
  const byCat = new Map<string, typeof pages>();
  for (const p of pages) byCat.set(p.categoryId, [...(byCat.get(p.categoryId) || []), p]);
  return (
    <>
      <CatalogNav />
      <div className="c-page py-10">
        <h1 className="text-3xl font-bold">Buying guides by budget</h1>
        <p className="mt-2 max-w-2xl text-[var(--c-muted)]">Short, honest guides written from our catalog notes. We show budget bands, not live prices — always check the current price on Amazon.in. As an Amazon Associate we earn from qualifying purchases.</p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {[...byCat.entries()].map(([cat, list]) => (
            <section key={cat} className="rounded-xl border p-5">
              <h2 className="text-lg font-semibold">{getCategory(cat)?.name ?? cat}</h2>
              <ul className="mt-2 space-y-1">
                {list.map((b) => <li key={b.slug}><Link className="text-[var(--c-brand-dk)] underline" href={`/best/${b.slug}`}>{b.title}</Link></li>)}
              </ul>
            </section>
          ))}
        </div>
        <section className="mt-12">
          <h2 className="text-2xl font-bold">Head-to-head comparisons</h2>
          <ul className="mt-3 space-y-1">
            {COMPARE_PAGES.map((c) => <li key={c.slug}><Link className="text-[var(--c-brand-dk)] underline" href={`/compare/${c.slug}`}>{c.title}</Link></li>)}
          </ul>
        </section>
        {drops.length ? (
          <section className="mt-12">
            <h2 className="text-2xl font-bold">Price drops</h2>
            <p className="text-sm text-[var(--c-muted)]">Seen through Amazon&apos;s official API; prices change often.</p>
            <ul className="mt-3 space-y-2">
              {drops.map((d) => <li key={d.productId}><Link className="underline" href={`/p/${d.p!.slug}`}>{d.p!.name}</Link> — {formatINR(d.now)} (was {formatINR(d.was)}, {new Date(d.at).toLocaleDateString("en-IN")})</li>)}
            </ul>
          </section>
        ) : null}
        {fresh.length ? (
          <section className="mt-12">
            <h2 className="text-2xl font-bold">Newly added</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{fresh.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        ) : null}
      </div>
    </>
  );
}
