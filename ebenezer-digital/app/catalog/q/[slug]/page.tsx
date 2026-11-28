import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogNav } from "../../components/CatalogNav";
import { Disclosure, GeoScript, goHref } from "../../prices/components/ui";
import { compare, inr } from "@/lib/price-compare/data";
import { STORES } from "@/lib/price-compare/types";
import {
  findPriceModels,
  findShopProducts,
  recentSearches,
  rememberSearch,
  searchLabel,
} from "@/lib/catalog/world-search";
import "../../prices/prices.css";

export const dynamic = "force-dynamic";

const SITE = "https://products.ebenezerdigital.com";
const STORES_OUT = [
  { id: "amazon", name: "Amazon" },
  { id: "flipkart", name: "Flipkart" },
  { id: "croma", name: "Croma" },
  { id: "tatacliq", name: "Tata CLiQ" },
  { id: "vijaysales", name: "Vijay Sales" },
  { id: "shopsy", name: "Shopsy" },
] as const;

type Props = { params: { slug: string } };

function cleanSlug(slug: string): string | null {
  const s = slug.toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+){0,12}$/.test(s) || s.length < 2 || s.length > 80) return null;
  return s;
}

export function generateMetadata({ params }: Props): Metadata {
  const slug = cleanSlug(params.slug);
  if (!slug) return {};
  const label = searchLabel(slug);
  return {
    title: `${label} price in India — Amazon, Flipkart, Croma, Tata CLiQ, Vijay Sales`,
    description: `Search ${label} and open today's price on Amazon, Flipkart, Croma, Tata CLiQ, Vijay Sales and Shopsy. We do not store every product. Matched models show the last fresh store price. Some of these links are affiliate links.`,
    alternates: { canonical: `${SITE}/q/${slug}` },
    robots: { index: slug.length >= 3, follow: true },
  };
}

export default function WorldSearchPage({ params }: Props) {
  const slug = cleanSlug(params.slug);
  if (!slug) notFound();
  const label = searchLabel(slug);
  rememberSearch(slug);
  const models = findPriceModels(slug);
  const shop = findShopProducts(slug);
  const recent = recentSearches(12).filter((s) => s !== slug);
  const url = `${SITE}/q/${slug}`;
  const crumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Products", item: SITE },
      { "@type": "ListItem", position: 2, name: label, item: url },
    ],
  };
  const listLd = models.length
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `${label} models we compare`,
        itemListElement: models.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${p.name}${p.variant ? ` ${p.variant}` : ""}`,
          url: `${SITE}/prices/p/${p.slug}`,
        })),
      }
    : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />
      {listLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listLd) }} /> : null}
      <GeoScript />
      <CatalogNav />
      <div className="c-page pz-page">
        <nav aria-label="Breadcrumb" className="pd-crumbs">
          <Link href="/">Products</Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{label}</span>
        </nav>
        <p className="pd-eyebrow">Any product · live store search</p>
        <h1 className="pz-h1">{label} price in India</h1>
        <p className="pd-fine" style={{ maxWidth: "42rem", lineHeight: 1.55 }}>
          We do not keep every product in the world on this site. This page is the {label} desk.
          When you open a store, we send you through an Ebenezer affiliate link. The price at checkout on that store is the price you pay.
          If we already compare an exact model, its last fresh price is shown below.
        </p>
        <h2 className="hm-h2" style={{ marginTop: "1.5rem" }}>Check today&apos;s price</h2>
        <p className="pd-fine">Same search on each store. Amazon uses our India or US tag. Other stores go through our affiliate network.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", margin: "0.8rem 0 1.4rem" }}>
          {STORES_OUT.map((s) => (
            <a key={s.id} className="pd-buy" href={`/q/go/${s.id}?q=${slug}`} rel="sponsored nofollow noopener">
              {s.name}
            </a>
          ))}
        </div>
        <h2 className="hm-h2">Models we already compare</h2>
        {models.length ? (
          <ul style={{ listStyle: "none", padding: 0, margin: "0.6rem 0 1.4rem" }}>
            {models.map((p) => {
              const cmp = compare(p);
              const full = `${p.name}${p.variant ? ` (${p.variant})` : ""}`;
              return (
                <li key={p.id} style={{ padding: "0.7rem 0", borderBottom: "1px solid rgba(0,0,0,.08)" }}>
                  <Link href={`/prices/p/${p.slug}`}><strong>{full}</strong></Link>
                  <p className="pd-fine" style={{ margin: "0.2rem 0 0.4rem" }}>
                    {cmp.low && cmp.lowest ? `${inr(cmp.low)} at ${STORES[cmp.lowest.store].name}` : "No fresh price on the last check"}
                  </p>
                  {cmp.lowest ? (
                    <a className="pd-buy" href={goHref(p.id, cmp.lowest.store)} rel="sponsored nofollow noopener">
                      Buy at {STORES[cmp.lowest.store].short}
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="pd-fine">No saved model matches {label} yet. Use the store buttons above. The store will show the models and the live price.</p>
        )}
        {shop.length ? (
          <>
            <h2 className="hm-h2">From our shop notes</h2>
            <ul style={{ paddingLeft: "1.1rem" }}>
              {shop.map((p) => (
                <li key={p.id}><Link href={`/p/${p.slug}`}>{p.name}</Link></li>
              ))}
            </ul>
          </>
        ) : null}
        {recent.length ? (
          <>
            <h2 className="hm-h2">Other searches</h2>
            <p className="pd-fine">
              {recent.map((s, i) => (
                <span key={s}>
                  {i ? " · " : ""}
                  <Link href={`/q/${s}`}>{searchLabel(s)}</Link>
                </span>
              ))}
            </p>
          </>
        ) : null}
        <Disclosure />
      </div>
    </>
  );
}
