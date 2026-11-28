import Link from "next/link";
import { comparePagesFor } from "@/lib/catalog/editorial";
import { listBestPages as listBuyingGuides } from "@/lib/catalog/autopilot";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CatalogNav } from "../components/CatalogNav";
import { TopPicks } from "../components/TopPicks";
import { ProductCard } from "../components/ProductCard";
import {
  applyProductFilters,
  getBestOffer,
  getCategory,
  getProductsByCategory,
  paginate,
} from "@/lib/catalog/query";
import { discloseAffiliate } from "@/lib/catalog/affiliate";
import { canonicalFor } from "@/lib/site-url";
import { PHONE_BAND_FILTERS, bandLabel } from "@/lib/catalog/bands";

const SEO_TITLES: Record<string, string> = {
  smartphones: "Best 5G Mobiles on Amazon.in by Budget — Under ₹10k, ₹15k, ₹20k, ₹30k",
  headphones: "Best Budget Wireless Earbuds on Amazon.in",
  "power-banks": "Best Power Banks on Amazon.in — 10000 & 20000mAh",
  chargers: "Best Fast Phone Chargers on Amazon.in",
  streaming: "Fire TV Stick & Streaming Devices on Amazon.in",
  ereaders: "Best Kindle E-readers on Amazon.in",
};

type Props = {
  params: { category: string };
  searchParams: Record<string, string | undefined>;
};

const RESERVED = new Set(["compare", "recommend", "p", "go", "guides"]);

export function generateMetadata({ params, searchParams }: Props): Metadata {
  if (RESERVED.has(params.category)) return { title: "Catalog" };
  const cat = getCategory(params.category);
  if (!cat) return { title: "Category" };
  const base = canonicalFor(`/catalog/${cat.slug}`);
  const bandKey =
    cat.id === "smartphones" && searchParams?.band && (PHONE_BAND_FILTERS as readonly string[]).includes(searchParams.band)
      ? searchParams.band
      : null;
  const extra = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams || {})) if (v && k !== "band") extra.set(k, v);
  const filtered = extra.has("brand") || extra.has("q") || (extra.has("page") && extra.get("page") !== "1");
  const band = bandKey ? bandLabel(bandKey) : null;
  const canonical = filtered
    ? `${base}?${new URLSearchParams(
        Object.entries(searchParams || {}).filter((pair): pair is [string, string] => Boolean(pair[1]))
      ).toString()}`
    : bandKey
      ? `${base}?band=${bandKey}`
      : base;
  const t = band ? `Best 5G Mobiles ${band} on Amazon.in` : SEO_TITLES[cat.id] || cat.name;
  return {
    title: t,
    description: cat.description,
    alternates: { canonical, languages: { en: canonical, "x-default": canonical } },
    robots: filtered ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { title: cat.name, description: cat.description, url: canonical, siteName: "Ebenezer Products", type: "website" },
  };
}

export default function CategoryPage({ params, searchParams }: Props) {
  if (RESERVED.has(params.category)) notFound();
  const cat = getCategory(params.category);
  if (!cat) notFound();

  let products = getProductsByCategory(cat.id);
  const brands = Array.from(new Set(products.map((p) => p.brand))).sort();
  products = applyProductFilters(products, searchParams, getBestOffer);
  const stockRank = (id: string) => (getBestOffer(id)?.availability === "in_stock" ? 0 : 1);
  products = products
    .map((p, i) => ({ p, i }))
    .sort((a, b) => stockRank(a.p.id) - stockRank(b.p.id) || a.i - b.i)
    .map((x) => x.p);
  const page = Number(searchParams.page || 1);
  const pageData = paginate(products, page, 60);

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: cat.name,
    itemListElement: pageData.items.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `https://products.ebenezerdigital.com/p/${p.slug}`,
      name: p.name,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <CatalogNav />
      <main className="c-page cat-page">
        <nav aria-label="Breadcrumb" className="pd-crumbs">
          <Link href="/">Products</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{cat.name}</span>
        </nav>
        <h1 className="cat-h1">
          {cat.id === "smartphones"
            ? `Best 5G mobiles${bandLabel(searchParams.band) ? ` ${bandLabel(searchParams.band)!.toLowerCase()}` : " by budget"}`
            : cat.name}
        </h1>
        <p className="cat-sub">{cat.description}</p>
        <TopPicks categoryId={cat.id} />
        {cat.id === "smartphones" ? (
          <nav className="pd-band-nav mt-5" aria-label="Budget">
            <Link href="/smartphones" aria-current={!searchParams.band ? "true" : undefined}>All budgets</Link>
            {PHONE_BAND_FILTERS.map((b) => (
              <Link key={b} href={`/smartphones?band=${b}`} aria-current={searchParams.band === b ? "true" : undefined}>
                {bandLabel(b)}
              </Link>
            ))}
          </nav>
        ) : null}
        <p className="aff-disclosure mt-3">Prices change daily — every “Buy on Amazon” button opens the exact listing with today&apos;s price. As an Amazon Associate, Ebenezer Digital earns from qualifying purchases.</p>
        {comparePagesFor(cat.id).length || listBuyingGuides().some((g) => g.categoryId === cat.id) ? (
          <nav className="pd-band-nav mt-3" aria-label="Buying guides and comparisons">
            {listBuyingGuides().filter((g) => g.categoryId === cat.id).slice(0, 4).map((g) => (
              <Link key={g.slug} href={`/best/${g.slug}`}>{g.title.replace(/ in India$/, "")}</Link>
            ))}
            {comparePagesFor(cat.id).map((c) => (
              <Link key={c.slug} href={`/compare/${c.slug}`}>{c.title.split(":")[0]}</Link>
            ))}
          </nav>
        ) : null}

        {brands.length > 1 ? (
          <nav className="pd-band-nav mt-3" aria-label="Brand">
            {brands.map((b) => {
              const sp = new URLSearchParams();
              if (searchParams.band) sp.set("band", searchParams.band);
              if (searchParams.brand?.toLowerCase() !== b.toLowerCase()) sp.set("brand", b);
              return (
                <Link key={b} href={`/${cat.slug}${sp.toString() ? `?${sp}` : ""}`} aria-current={searchParams.brand?.toLowerCase() === b.toLowerCase() ? "true" : undefined}>
                  {b}
                </Link>
              );
            })}
          </nav>
        ) : null}
        <div className="mt-6">
          <div>
            <p className="text-sm text-[var(--c-muted)] mb-4">
              {pageData.total} product{pageData.total === 1 ? "" : "s"}
              {pageData.totalPages > 1 ? ` · Page ${pageData.page} of ${pageData.totalPages}` : ""}
            </p>
            {pageData.items.length === 0 ? (
              <p className="text-[var(--c-muted)]">No products match these filters.</p>
            ) : (
              <div className="pc-grid">
                {pageData.items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
            {pageData.totalPages > 1 ? (
              <div className="mt-6 flex gap-2">
                {Array.from({ length: pageData.totalPages }, (_, i) => i + 1).map((n) => {
                  const sp = new URLSearchParams();
                  Object.entries(searchParams).forEach(([k, v]) => {
                    if (v && k !== "page") sp.set(k, v);
                  });
                  if (n > 1) sp.set("page", String(n));
                  const href = sp.toString() ? `/${cat.slug}?${sp}` : `/${cat.slug}`;
                  return (
                    <Link
                      key={n}
                      href={href}
                      className={`rounded-lg border px-3 py-1.5 text-sm ${
                        n === pageData.page
                          ? "border-teal-700 bg-teal-700 text-white"
                          : "border-[var(--c-line)]"
                      }`}
                    >
                      {n}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>

        <p className="c-disclosure mt-10">{discloseAffiliate()}</p>
      </main>
    </>
  );
}
