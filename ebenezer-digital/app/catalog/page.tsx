import Link from "next/link";
import type { Metadata } from "next";
import { CatalogNav } from "./components/CatalogNav";
import { TopPicks } from "./components/TopPicks";
import { ProductCard } from "./components/ProductCard";
import { CATALOG_CATEGORIES } from "./data";
import { listActiveProducts, listGuides, getBestOffer, getProductsByCategory } from "@/lib/catalog/query";
import { risingCatalogProducts, risingComparedProducts } from "@/lib/catalog/interest";
import { bandMax } from "@/lib/catalog/bands";
import { resolveRequestLocale } from "@/lib/i18n/request-locale";
import { catalogHomeUi } from "@/lib/catalog/buyer-i18n";
import { canonicalFor } from "@/lib/site-url";

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const locale = resolveRequestLocale();
  const h = catalogHomeUi(locale);
  const en = "https://products.ebenezerdigital.com";
  const canonical = locale === "en" ? en : canonicalFor("/catalog", locale).replace("/catalog", "") || `${en}/${locale}`;
  const locUrl = (loc: string) => (loc === "en" ? en : `${en}/${loc}`);
  return {
    title: { absolute: h.title },
    description: h.description,
    alternates: {
      canonical: locUrl(locale),
      languages: { en, ta: locUrl("ta"), hi: locUrl("hi"), "x-default": en },
    },
  };
}

const BUDGETS = [
  { band: "under-10k", label: "Under ₹10,000", note: "Calls, WhatsApp, YouTube" },
  { band: "under-15k", label: "Under ₹15,000", note: "Best value 5G" },
  { band: "under-20k", label: "Under ₹20,000", note: "AMOLED & better cameras" },
  { band: "under-30k", label: "Under ₹30,000", note: "Fast chips, big batteries" },
  { band: "under-35k", label: "Under ₹35,000", note: "Near-flagship" },
];

const CATS = ["smartphones", "headphones", "smartwatches", "laptops", "tablets", "power-banks", "chargers", "streaming", "ereaders"] as const;

export default function CatalogHomePage() {
  const locale = resolveRequestLocale();
  const h = catalogHomeUi(locale);
  const active = listActiveProducts();
  const inStock = (id: string) => (getBestOffer(id)?.availability === "in_stock" ? 0 : 1);
  const byStock = <T extends { id: string }>(a: T, b: T) => inStock(a.id) - inStock(b.id);
  const phones15 = active
    .filter((p) => p.categoryId === "smartphones" && bandMax(p.budgetBand) <= 15000)
    .sort(byStock)
    .slice(0, 8);
  const audio = active.filter((p) => ["headphones", "smartwatches"].includes(p.categoryId)).sort(byStock).slice(0, 8);
  const laptops = active.filter((p) => p.categoryId === "laptops").sort(byStock).slice(0, 4);
  const addons = active.filter((p) => ["power-banks", "chargers", "streaming", "ereaders"].includes(p.categoryId)).sort(byStock).slice(0, 4);
  const guides = listGuides().slice(0, 3);
  const rising = risingCatalogProducts(8);
  const risingCompared = risingComparedProducts(6);
  const cats = CATS.map((id) => CATALOG_CATEGORIES.find((c) => c.id === id)).filter(Boolean) as typeof CATALOG_CATEGORIES;

  return (
    <>
      <CatalogNav />
      <main lang={locale}>
        <section className="hm-hero">
          <div className="c-page">
            <p className="hm-kicker">{h.kickerPrefix} {new Date().toLocaleDateString(locale === "ta" ? "ta-IN" : locale === "hi" ? "hi-IN" : "en-IN", { month: "long", year: "numeric" })}</p>
            <h1 className="hm-h1">{h.h1}</h1>
            <p className="hm-sub">{h.sub}</p>
            <ul className="hm-stores" aria-label="Stores we compare">
              {["Amazon", "Flipkart", "Croma", "Tata CLiQ", "OPPO", "ASUS", "Lenovo", "HP", "Dell", "BigRock", "GoDaddy", "Hostinger"].map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <p className="hm-links">
              <Link href="/prices" className="hm-cta">{h.ctaCompare}</Link>
              <Link href="/prices/hosting" className="hm-cta hm-cta-2">{h.ctaHosting}</Link>
            </p>
            <TopPicks />
            <ul className="hm-budgets">
              {BUDGETS.map((b) => (
                <li key={b.band}>
                  <Link href={`/smartphones?band=${b.band}`}>
                    <span className="hm-b-l">{(h.budgets[b.band]?.label) || b.label}</span>
                    <span className="hm-b-n">{(h.budgets[b.band]?.note) || b.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {rising.length ? (
          <section className="hm-sec">
            <div className="c-page">
              <div className="hm-head">
                <div>
                  <h2 className="hm-h2">{h.rising}</h2>
                  <p className="hm-note">{h.risingNote}</p>
                </div>
              </div>
              <div className="pc-grid">
                {rising.map((item, i) => (
                  <ProductCard key={item.product.id} product={item.product} priority={i < 2} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {risingCompared.length ? (
          <section className="hm-sec hm-alt">
            <div className="c-page">
              <div className="hm-head">
                <div>
                  <h2 className="hm-h2">{h.pricesChecking}</h2>
                  <p className="hm-note">{h.risingComparedNote}</p>
                </div>
                <Link href="/prices" className="hm-all">{h.allPrices}</Link>
              </div>
              <ul className="hm-cats">
                {risingCompared.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/prices/p/${item.slug}`}>{item.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {phones15.length ? (
          <section className="hm-sec">
            <div className="c-page">
              <div className="hm-head">
                <div>
                  <h2 className="hm-h2">{h.under15}</h2>
                  <p className="hm-note">{h.phones15Note}</p>
                </div>
                <Link href="/smartphones?band=under-15k" className="hm-all">{h.seeAll}</Link>
              </div>
              <div className="pc-grid">
                {phones15.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 2} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="hm-sec hm-alt">
          <div className="c-page">
            <h2 className="hm-h2">{h.shopByCat}</h2>
            <ul className="hm-cats">
              {cats.map((c) => (
                <li key={c.id}>
                  <Link href={`/${c.slug}`}>
                    <span className="hm-c-n">{c.name}</span>
                    <span className="hm-c-k">{(h.picksCount || "{n} picks").replace("{n}", String(getProductsByCategory(c.id).length))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {audio.length ? (
          <section className="hm-sec">
            <div className="c-page">
              <div className="hm-head">
                <h2 className="hm-h2">{h.earbuds}</h2>
                <Link href="/headphones" className="hm-all">{h.seeAll}</Link>
              </div>
              <div className="pc-grid">
                {audio.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          </section>
        ) : null}

        {laptops.length ? (
          <section className="hm-sec hm-alt">
            <div className="c-page">
              <div className="hm-head">
                <h2 className="hm-h2">{h.laptops}</h2>
                <Link href="/laptops" className="hm-all">{h.seeAll}</Link>
              </div>
              <div className="pc-grid">
                {laptops.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          </section>
        ) : null}

        {addons.length ? (
          <section className="hm-sec">
            <div className="c-page">
              <div className="hm-head">
                <h2 className="hm-h2">{h.addons}</h2>
              </div>
              <div className="pc-grid">
                {addons.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            </div>
          </section>
        ) : null}

        <section className="hm-sec hm-alt">
          <div className="c-page hm-trust">
            <div>
              <h2 className="hm-h2">{h.howChoose}</h2>
              <p className="hm-note">
                We&apos;re a small digital team in Madurai. Every product here is checked against its Amazon.in listing, compared with others in the same budget, and written up with the reasons you might <em>not</em> want it. We never show a price we can&apos;t keep current — Amazon&apos;s price at checkout is the one that counts.
              </p>
            </div>
            <ul className="hm-facts">
              <li><strong>{active.length}</strong> products shortlisted</li>
              <li><strong>Exact</strong> Amazon listing links</li>
              <li><strong>No</strong> paid rankings</li>
            </ul>
          </div>
        </section>

        {guides.length ? (
          <section className="hm-sec">
            <div className="c-page">
              <div className="hm-head">
                <h2 className="hm-h2">{h.buyingGuides}</h2>
                <Link href="/guides" className="hm-all">All guides</Link>
              </div>
              <ul className="hm-guides">
                {guides.map((g) => (
                  <li key={g.id}>
                    <Link href={`/guides/${g.slug}`}>
                      <span className="hm-g-t">{g.title}</span>
                      <span className="hm-g-e">{g.excerpt}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}
      </main>
    </>
  );
}
