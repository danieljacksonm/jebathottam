import Link from "next/link";
import { STORES, type PcProduct } from "@/lib/price-compare/types";
import { checkedLabel, compare, inr, usd, type Comparison, type Row } from "@/lib/price-compare/data";

export const goHref = (id: string, store: string) => `/prices/go/${encodeURIComponent(id)}/${store}`;

/** Visitor region from the browser timezone (fallback: locale). Sets <html data-geo> + a cookie the /go route reads. */
const GEO_JS = `(function(){try{var tz=(Intl.DateTimeFormat().resolvedOptions().timeZone)||"";var l=(navigator.language||"").toLowerCase();var ind=tz?/^Asia\\/(Kolkata|Calcutta)$/.test(tz):/-in$|^(hi|ta|te|ml|kn|mr|bn|gu|pa)/.test(l);var g=ind?"in":"intl";document.documentElement.setAttribute("data-geo",g);document.cookie="ed_geo="+g+";path=/;max-age=2592000;samesite=lax"}catch(e){}})();`;
export function GeoScript() {
  return <script dangerouslySetInnerHTML={{ __html: GEO_JS }} />;
}

/** Store name; Amazon reads "Amazon.in" for India and "Amazon.com" for everyone else. */
export function StoreName({ store, short }: { store: Row["store"]; short?: boolean }) {
  const s = STORES[store];
  if (store === "amazon")
    return short ? <>Amazon</> : (<><span className="geo-in">Amazon.in</span><span className="geo-intl">Amazon.com</span></>);
  return <>{short ? s.short : s.name}</>;
}

export function StoreBadge({ store }: { store: Row["store"] }) {
  const s = STORES[store];
  return (
    <span className="pz-store">
      <span className="pz-dot" style={{ background: s.color }} aria-hidden="true" />
      <StoreName store={store} />
    </span>
  );
}

export function PcThumb({ p, size = 120 }: { p: PcProduct; size?: number }) {
  return p.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.image.replace(/\/image\/\d+\/\d+\//, `/image/${size * 2}/${size * 2}/`)} alt={p.name} width={size} height={size} loading="lazy" decoding="async" className="pz-img" referrerPolicy="no-referrer" />
  ) : (
    <div className="pz-img pz-img-ph" aria-hidden="true">{p.brand.slice(0, 1)}</div>
  );
}

export function PriceCell({ row, isLowest }: { row?: Row; isLowest?: boolean }) {
  if (!row) return <span className="pz-na">—</span>;
  if (row.store === "amazon")
    return (
      <>
        <span className="geo-in"><PriceCellIn row={row} isLowest={isLowest} /></span>
        <span className="geo-intl">{row.usd ? <span className="pz-price">{usd(row.usd)}</span> : <span className="pz-check">Check price</span>}</span>
      </>
    );
  return <PriceCellIn row={row} isLowest={isLowest} />;
}

function PriceCellIn({ row, isLowest }: { row: Row; isLowest?: boolean }) {
  if ((row.state === "live" || row.state === "stale") && row.price)
    return (
      <span className={`pz-price${isLowest ? " pz-low" : ""}`}>
        {row.state === "stale" ? <small>last </small> : row.priceKind === "from" ? <small>from </small> : null}
        {inr(row.price)}
      </span>
    );
  if (row.state === "out_of_stock") return <span className="pz-oos">Out of stock</span>;
  return <span className="pz-check">Check price</span>;
}

/** Card for listing grids: lowest live price + per-store mini rows. */
export function PcCard({ p, cmp }: { p: PcProduct; cmp?: Comparison }) {
  const c = cmp || compare(p);
  return (
    <article className="pz-card">
      <Link href={`/prices/p/${p.slug}`} className="pz-card-media"><PcThumb p={p} size={110} /></Link>
      <div className="pz-card-body">
        <p className="pc-brand">{p.brand}</p>
        <h3 className="pz-card-title"><Link href={`/prices/p/${p.slug}`}>{p.name}</Link></h3>
        {p.variant ? <p className="pz-variant">{p.variant}</p> : null}
        <ul className="pz-mini">
          {c.rows.slice(0, 4).map((r) => (
            <li key={r.store} className={c.lowest?.store === r.store ? "is-low" : ""}>
              <span>{STORES[r.store].short}</span>
              <PriceCell row={r} isLowest={c.lowest?.store === r.store} />
            </li>
          ))}
        </ul>
        {c.rows.length > 4 ? <p className="pz-more-stores">+{c.rows.length - 4} more store{c.rows.length - 4 === 1 ? "" : "s"}</p> : null}
        <div className="pz-card-foot">
          {c.lowest ? (
            <a href={goHref(p.id, c.lowest.store)} className="pd-buy pd-buy-sm pz-buy" rel="sponsored nofollow noopener" target="_blank">
              Buy at {STORES[c.lowest.store].short}
            </a>
          ) : (
            <Link href={`/prices/p/${p.slug}`} className="pz-more">Check prices</Link>
          )}
          <span className="pz-ago">{checkedLabel(c.checkedAt)}</span>
        </div>
      </div>
    </article>
  );
}

export function Disclosure() {
  return (
    <p className="pz-disc">
      Prices are read from public store pages about every 6 hours and may have changed since — the store&apos;s price at checkout is final.
      <strong>Affiliate disclosure: as an Amazon Associate we earn from qualifying purchases.</strong> Tata CLiQ, Vijay Sales, Shopsy, OPPO,
      Lenovo, ASUS, realme, boAt and Noise links go through Cuelinks, an affiliate network, so we may earn a small commission if you buy —
      at no extra cost to you. It never changes which price we show as lowest. Flipkart, Croma, HP and Dell links are plain links. Visitors
      outside India are sent to Amazon.com. AliExpress, Croma, Tata CLiQ, Vijay Sales, Shopsy and brand-store links open the model on that
      store; we don&apos;t read their prices, so they show “Check price”.
    </p>
  );
}
