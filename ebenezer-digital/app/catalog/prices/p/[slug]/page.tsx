import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CatalogNav } from "../../../components/CatalogNav";
import { LINK_ONLY_NOTE, PC_CATEGORIES, STORES } from "@/lib/price-compare/types";
import { ago, compare, getPcByCategory, getPcProduct, getPcProducts, history, inr } from "@/lib/price-compare/data";
import { PcCard, PcThumb, PriceCell, Disclosure, GeoScript, StoreName, goHref } from "../../components/ui";
import { HistoryChart } from "../../components/HistoryChart";
import "../../prices.css";

export const revalidate = 900;
export const dynamicParams = true;
const SITE = "https://products.ebenezerdigital.com";
type Props = { params: { slug: string } };

export function generateStaticParams() {
  return getPcProducts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const p = getPcProduct(params.slug);
  if (!p) return {};
  const c = compare(p);
  const full = `${p.name}${p.variant ? ` (${p.variant})` : ""}`;
  return {
    title: `${full} price — compare ${c.rows.map((r) => STORES[r.store].short).slice(0, 4).join(", ")}`,
    description: c.low
      ? `${full}: lowest price ${inr(c.low)} at ${STORES[c.lowest!.store].name} (checked ${ago(c.checkedAt)}). Compare prices across stores with price history.`
      : `Compare ${full} prices and buy links across ${c.rows.length} stores — Amazon, AliExpress, Flipkart, Croma, Tata CLiQ and brand stores — with price history.`,
    alternates: { canonical: `${SITE}/prices/p/${p.slug}` },
  };
}

export default function PriceProduct({ params }: Props) {
  const p = getPcProduct(params.slug);
  if (!p) notFound();
  const cmp = compare(p);
  const cat = PC_CATEGORIES.find((c) => c.id === p.category);
  if (!cat) notFound();
  const hist = history(p.id);
  const full = `${p.name}${p.variant ? ` (${p.variant})` : ""}`;
  const url = `${SITE}/prices/p/${p.slug}`;
  const exactLive = cmp.rows.filter((r) => r.state === "live" && r.priceKind === "exact");
  const productLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: full,
    brand: { "@type": "Brand", name: p.brand },
    url,
    ...(p.image ? { image: p.image } : {}),
    category: cat.name,
  };
  // AggregateOffer only from real, fresh, exact-variant prices.
  if (cmp.low && cmp.high) {
    productLd.offers = {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: cmp.low,
      highPrice: cmp.high,
      offerCount: exactLive.length,
      offers: exactLive.map((r) => ({
        "@type": "Offer",
        price: r.price,
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: `${SITE}${goHref(p.id, r.store)}`,
        seller: { "@type": "Organization", name: STORES[r.store].name },
        priceValidUntil: new Date(Date.parse(r.checkedAt!) + 2 * 864e5).toISOString().slice(0, 10),
      })),
    };
  }
  const crumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Products", item: SITE },
      { "@type": "ListItem", position: 2, name: "Price comparison", item: `${SITE}/prices` },
      { "@type": "ListItem", position: 3, name: cat.name, item: `${SITE}/prices/${cat.id}` },
      { "@type": "ListItem", position: 4, name: full, item: url },
    ],
  };
  const similar = getPcByCategory(p.category).filter((x) => x.id !== p.id && (x.brand === p.brand || x.name === p.name)).slice(0, 4);
  const saving = cmp.low && cmp.high && cmp.high > cmp.low ? cmp.high - cmp.low : 0;

  return (
    <>
      {productLd.offers ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }} /> : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />
      <GeoScript />
      <CatalogNav />
      <div className="c-page pz-page">
        <nav aria-label="Breadcrumb" className="pd-crumbs">
          <Link href="/">Products</Link><span aria-hidden="true">›</span>
          <Link href="/prices">Price comparison</Link><span aria-hidden="true">›</span>
          <Link href={`/prices/${cat.id}`}>{cat.name}</Link><span aria-hidden="true">›</span>
          <span aria-current="page">{p.name}</span>
        </nav>
        <div className="pz-pd">
          <div className="pz-pd-media"><PcThumb p={p} size={260} /></div>
          <div className="pz-pd-main">
            <p className="pd-eyebrow">{p.brand} · {cat.name}</p>
            <h1 className="pz-h1">{p.name}</h1>
            {p.variant ? <p className="pz-variant pz-variant-lg">Variant: {p.variant}</p> : null}
            <div className="pz-summary">
              {cmp.lowest ? (
                <>
                  <p className="pz-sum-k">Lowest price right now</p>
                  <p className="pz-sum-price">{inr(cmp.low!)} <span>at <StoreName store={cmp.lowest.store} /></span></p>
                  <p className="pd-fine geo-intl">Shopping from outside India? This is the India price. Amazon buttons take you to Amazon.com for your region.</p>
                  {saving ? <p className="pz-save">Save {inr(saving)} vs the highest store price</p> : null}
                  <a href={goHref(p.id, cmp.lowest.store)} className="pd-buy pd-buy-lg pz-buy" rel="sponsored nofollow noopener" target="_blank">
                    Buy at <StoreName store={cmp.lowest.store} short /> · {inr(cmp.low!)}
                  </a>
                </>
              ) : (
                <>
                  <p className="pz-sum-k">Price</p>
                  <p className="pz-sum-price">Check price</p>
                  <p className="pd-fine">We couldn&apos;t read a fresh price from any store on the last check.</p>
                </>
              )}
              <p className="pz-ago">{cmp.checkedAt ? `Price checked ${ago(cmp.checkedAt)}` : "Price check pending"}</p>
              <p className="pz-ago">As an Amazon Associate we earn from qualifying purchases.</p>
            </div>
          </div>
        </div>

        <section className="pd-section" aria-labelledby="cmp-h">
          <h2 id="cmp-h" className="pd-h2">Compare prices</h2>
          <ul className="pz-offers">
            {cmp.rows.map((r) => {
              const low = cmp.lowest?.store === r.store;
              return (
                <li key={r.store} className={`pz-offer${low ? " is-low" : ""}`}>
                  <div className="pz-offer-store">
                    <span className="pz-dot" style={{ background: STORES[r.store].color }} aria-hidden="true" />
                    <span>
                      <span className="pz-offer-name"><StoreName store={r.store} /></span>
                      <span className="pz-ago">
                        {r.linkOnly ? "Opens this model on the store" : r.state === "stale" ? `Couldn't refresh — last read ${ago(r.lastOkAt)}` : `Checked ${ago(r.checkedAt)}`}
                        {r.priceKind === "from" ? " · starting price for the base variant" : ""}
                      </span>
                    </span>
                    {low ? <span className="pz-lowtag">Lowest</span> : null}
                  </div>
                  <div className="pz-offer-price"><PriceCell row={r} isLowest={low} /></div>
                  <a href={goHref(p.id, r.store)} className={`pz-offer-btn${low ? " pd-buy pd-buy-md" : ""}`} rel="sponsored nofollow noopener" target="_blank">
                    {r.state === "live" ? "Buy at " : "Check on "}<StoreName store={r.store} short />
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="pd-fine">
            Prices include the store&apos;s listed selling price only (bank / exchange offers excluded). {LINK_ONLY_NOTE}
          </p>
        </section>

        <section className="pd-section" aria-labelledby="hist-h">
          <h2 id="hist-h" className="pd-h2">Price history</h2>
          <HistoryChart points={hist} />
        </section>

        {similar.length ? (
          <section className="pd-section" aria-labelledby="sim-h">
            <div className="pd-row-head">
              <h2 id="sim-h" className="pd-h2">More {p.brand} {cat.name.toLowerCase()}</h2>
              <Link href={`/prices/${cat.id}`} className="pd-link">All {cat.name.toLowerCase()} →</Link>
            </div>
            <div className="pz-grid">{similar.map((x) => <PcCard key={x.id} p={x} />)}</div>
          </section>
        ) : null}
        <Disclosure />
      </div>
      {cmp.lowest ? (
        <div className="pz-sticky" role="region" aria-label="Best price">
          <span><strong>{inr(cmp.low!)}</strong> at <StoreName store={cmp.lowest.store} short /></span>
          <a href={goHref(p.id, cmp.lowest.store)} className="pd-buy pd-buy-sm pz-buy" rel="sponsored nofollow noopener" target="_blank">Buy</a>
        </div>
      ) : null}
    </>
  );
}
