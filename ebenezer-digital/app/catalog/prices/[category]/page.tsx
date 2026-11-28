import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CatalogNav } from "../../components/CatalogNav";
import { PC_CATEGORIES, PRICED_STORES, STORES, type PcCategory } from "@/lib/price-compare/types";
import { checkedLabel, compare, getPcByCategory, inr } from "@/lib/price-compare/data";
import { PcThumb, PriceCell, Disclosure, GeoScript, goHref } from "../components/ui";
import "../prices.css";

export const revalidate = 900;
export const dynamicParams = false;
const SITE = "https://products.ebenezerdigital.com";
type Props = { params: { category: string } };

export function generateStaticParams() {
  return PC_CATEGORIES.map((c) => ({ category: c.id }));
}
export function generateMetadata({ params }: Props): Metadata {
  const c = PC_CATEGORIES.find((x) => x.id === params.category);
  if (!c) return {};
  return {
    title: `${c.name} price comparison — Amazon, Flipkart, Croma & more`,
    description: `Compare ${c.name.toLowerCase()} prices across Amazon, Flipkart, Croma, Tata CLiQ and brand stores. ${c.blurb} Updated every 6 hours.`,
    alternates: { canonical: `${SITE}/prices/${c.id}` },
  };
}

export default function PriceCategory({ params }: Props) {
  const c = PC_CATEGORIES.find((x) => x.id === params.category);
  if (!c) notFound();
  const items = getPcByCategory(c.id as PcCategory).map((p) => ({ p, c: compare(p) }));
  items.sort((a, b) => b.c.liveCount - a.c.liveCount || (a.c.low ?? 1e12) - (b.c.low ?? 1e12));
  const cols = PRICED_STORES.filter((s) => items.some((i) => i.p.stores[s]));
  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.slice(0, 50).map((i, n) => ({ "@type": "ListItem", position: n + 1, url: `${SITE}/prices/p/${i.p.slug}`, name: i.p.name })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <GeoScript />
      <CatalogNav />
      <div className="c-page pz-page">
        <nav aria-label="Breadcrumb" className="pd-crumbs">
          <Link href="/">Products</Link><span aria-hidden="true">›</span>
          <Link href="/prices">Price comparison</Link><span aria-hidden="true">›</span>
          <span aria-current="page">{c.name}</span>
        </nav>
        <header className="pz-hero pz-hero-sm">
          <div>
            <h1 className="pz-h1">{c.name} price comparison</h1>
            <p className="pz-lede">{c.blurb} Lowest live price is highlighted in green. Open any product to see every store that sells it.</p>
          </div>
        </header>
        <nav className="pz-tabs" aria-label="Categories">
          {PC_CATEGORIES.map((x) => (
            <Link key={x.id} href={`/prices/${x.id}`} aria-current={x.id === c.id ? "page" : undefined}>{x.name}</Link>
          ))}
        </nav>
        <div className="pz-table-wrap">
          <table className="pz-table">
            <thead>
              <tr>
                <th scope="col">Product</th>
                {cols.map((s) => <th key={s} scope="col">{STORES[s].short}</th>)}
                <th scope="col">Other stores</th>
                <th scope="col" className="pz-col-best">Best price</th>
              </tr>
            </thead>
            <tbody>
              {items.map(({ p, c: cmp }) => (
                <tr key={p.id}>
                  <th scope="row">
                    <Link href={`/prices/p/${p.slug}`} className="pz-rowprod">
                      <PcThumb p={p} size={56} />
                      <span>
                        <span className="pz-rowname">{p.name}</span>
                        {p.variant ? <span className="pz-variant">{p.variant}</span> : null}
                        <span className="pz-ago">{checkedLabel(cmp.checkedAt)}</span>
                      </span>
                    </Link>
                  </th>
                  {cols.map((s) => {
                    const row = cmp.rows.find((r) => r.store === s);
                    return (
                      <td key={s} data-label={STORES[s].short} className={cmp.lowest?.store === s ? "is-low" : ""}>
                        {row ? (
                          <a href={goHref(p.id, s)} rel="sponsored nofollow noopener" target="_blank"><PriceCell row={row} isLowest={cmp.lowest?.store === s} /></a>
                        ) : <span className="pz-na">—</span>}
                      </td>
                    );
                  })}
                  <td data-label="Other stores">
                    {(() => {
                      const other = cmp.rows.filter((r) => !cols.includes(r.store));
                      return other.length ? (
                        <Link href={`/prices/p/${p.slug}`} className="pz-more" title={other.map((r) => STORES[r.store].name).join(", ")}>
                          {other.map((r) => STORES[r.store].short).slice(0, 3).join(" · ")}{other.length > 3 ? ` +${other.length - 3}` : ""}
                        </Link>
                      ) : <span className="pz-na">—</span>;
                    })()}
                  </td>
                  <td className="pz-col-best">
                    {cmp.lowest ? (
                      <a href={goHref(p.id, cmp.lowest.store)} className="pd-buy pd-buy-sm pz-buy" rel="sponsored nofollow noopener" target="_blank">
                        {inr(cmp.lowest.price!)} · {STORES[cmp.lowest.store].short}
                      </a>
                    ) : (
                      <Link href={`/prices/p/${p.slug}`} className="pz-more">Check price</Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Disclosure />
      </div>
    </>
  );
}
