import Link from "next/link";
import type { Metadata } from "next";
import { CatalogNav } from "../../components/CatalogNav";
import { DOMAIN_OFFERS, HOSTING_CHECKED, HOSTING_PLANS, PROVIDERS } from "@/lib/price-compare/hosting";
import { inr } from "@/lib/price-compare/data";
import { GeoScript } from "../components/ui";
import "../prices.css";

export const revalidate = 3600;
const SITE = "https://products.ebenezerdigital.com";

export const metadata: Metadata = {
  title: "Domains & web hosting — BigRock, GoDaddy, Hostinger, Bluehost and Domain.com",
  description: "Compare web hosting plans and domain search from BigRock, GoDaddy, Hostinger, Bluehost and Domain.com. Where we show a price, it was copied from the provider's own page; Bluehost and Domain.com are listed as check-price only.",
  alternates: { canonical: `${SITE}/prices/hosting` },
};

const checked = new Date(HOSTING_CHECKED).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const go = (id: string) => `/prices/hosting/go/${id}`;

export default function HostingPage() {
  const providers = Object.keys(PROVIDERS) as (keyof typeof PROVIDERS)[];
  return (
    <>
      <GeoScript />
      <CatalogNav />
      <div className="c-page pz-page">
        <nav aria-label="Breadcrumb" className="pd-crumbs">
          <Link href="/">Products</Link><span aria-hidden="true">›</span>
          <Link href="/prices">Price comparison</Link><span aria-hidden="true">›</span>
          <span aria-current="page">Domains &amp; hosting</span>
        </nav>
        <header className="pz-hero">
          <div>
            <p className="pd-eyebrow">Domains &amp; hosting</p>
            <h1 className="pz-h1">Get your website online without overpaying.</h1>
            <p className="pz-lede">
              Hosting is sold on intro prices that only apply if you pay for several years up front, and the renewal is what you pay after
              that. So for every plan we show both, along with how many sites and how much storage you get. Figures are from each
              provider&apos;s own page, checked {checked}.
            </p>
          </div>
          <dl className="pz-stats">
            <div><dt>Providers</dt><dd>{providers.length}</dd></div>
            <div><dt>Plans</dt><dd>{HOSTING_PLANS.length}</dd></div>
            <div><dt>Checked</dt><dd>{checked}</dd></div>
          </dl>
        </header>

        <section className="pd-section" aria-labelledby="dom-h">
          <h2 id="dom-h" className="pd-h2">Find a domain name</h2>
          <p className="pd-fine">Domain prices depend on the extension and change daily, so we send you to each registrar&apos;s search instead of listing a number.</p>
          <div className="hz-providers">
            {DOMAIN_OFFERS.map((d) => (
              <div key={d.id} className="hz-prov">
                <p className="hz-host">{PROVIDERS[d.provider].name}</p>
                <p>{d.note}</p>
                <a href={go(d.id)} className="pd-buy pd-buy-sm pz-buy" rel="sponsored nofollow noopener" target="_blank">Check price</a>
              </div>
            ))}
          </div>
        </section>

        {providers.map((pv) => (
          <section key={pv} className="pd-section" aria-labelledby={`h-${pv}`}>
            <div className="pd-row-head">
              <h2 id={`h-${pv}`} className="pd-h2">{PROVIDERS[pv].name} hosting</h2>
            </div>
            <p className="pd-fine" style={{ marginBottom: ".75rem" }}>{PROVIDERS[pv].blurb}</p>
            <div className="hz-grid">
              {HOSTING_PLANS.filter((p) => p.provider === pv).map((p) => (
                <article key={p.id} className="hz-card">
                  <h3>{p.name}</h3>
                  {p.monthly ? (
                    <p className="hz-price">
                      {p.provider === "bigrock" ? <small>from </small> : null}
                      {inr(p.monthly)}<small>/mo</small>
                      {p.regular ? <small style={{ textDecoration: "line-through", marginLeft: ".4rem" }}>{inr(p.regular)}</small> : null}
                    </p>
                  ) : (
                    <p className="hz-price"><small>Check price</small></p>
                  )}
                  <p className="hz-terms">{p.terms}</p>
                  <ul className="hz-feat">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                  <a href={go(p.id)} className="pd-buy pd-buy-sm pz-buy" rel="sponsored nofollow noopener" target="_blank">
                    {p.monthly ? `See ${p.name} at ${PROVIDERS[pv].name}` : "Check price"}
                  </a>
                </article>
              ))}
            </div>
          </section>
        ))}

        <p className="pz-disc">
          Prices are the rupee prices shown on each provider&apos;s Indian site on {checked}; they change often, and the price in your
          cart is final. <span className="geo-intl">Outside India, the provider will show prices in your currency. </span>
          BigRock, Bluehost and Domain.com links are affiliate links (Cuelinks): if you buy, we may earn a commission at no extra cost to you. GoDaddy and Hostinger links are plain links — we earn nothing from them. Bluehost and Domain.com show “Check price” only; we have not listed a price for them.
        </p>
      </div>
    </>
  );
}
